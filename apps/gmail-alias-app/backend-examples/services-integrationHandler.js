// services/integrationHandler.js
// Handles monday.com integration webhook events for Gmail Alias app

const recipeService = require('./recipeService');
const emailService = require('./emailService');
const templateProcessor = require('../utils/templateProcessor');

/**
 * Process status change webhook event from monday.com
 * This is called when a status column value changes on a board
 */
async function handleStatusChange(event, mondayApi) {
  try {
    const { userId, boardId, itemId, columnId, value, mondayToken = null } = event;
    
    // Get all recipes for this board
    const recipes = await recipeService.getRecipesByBoard(userId, boardId, mondayToken);
    
    // Filter recipes that match this status change
    const matchingRecipes = recipes.filter(recipe => {
      // Match by column ID and status value
      // value can be an object with text/id or just a string
      const statusValue = typeof value === 'string' ? value : (value?.text || value?.id || '');
      return recipe.statusColumnId === columnId && 
             recipe.statusValue === statusValue;
    });
    
    if (matchingRecipes.length === 0) {
      console.log(`No matching recipes for board ${boardId}, column ${columnId}, value ${JSON.stringify(value)}`);
      return { processed: false, message: 'No matching recipes' };
    }
    
    // Get item details from monday.com
    const item = await mondayApi.getItem(userId, boardId, itemId);
    if (!item) {
      throw new Error(`Item ${itemId} not found`);
    }
    
    // Extract column values for template processing
    const columnValues = templateProcessor.extractColumnValues(item);
    
    // Get board name
    const board = await mondayApi.getBoard(userId, boardId);
    if (!board) {
      throw new Error(`Board ${boardId} not found`);
    }
    
    // Process each matching recipe
    const results = [];
    for (const recipe of matchingRecipes) {
      try {
        // Get recipient email from the specified column
        const recipientEmail = columnValues[recipe.emailColumnId];
        
        if (!recipientEmail || !recipientEmail.includes('@')) {
          console.warn(`Invalid recipient email for recipe ${recipe.id}: ${recipientEmail}`);
          results.push({
            recipeId: recipe.id,
            success: false,
            error: 'Invalid recipient email'
          });
          continue;
        }
        
        // Prepare template data
        const statusText = typeof value === 'string' ? value : (value?.text || value?.id || '');
        const templateData = {
          itemName: item.name,
          item_name: item.name, // Support both formats
          status: statusText,
          boardName: board.name,
          board_name: board.name,
          userName: event.userName || 'User',
          user_name: event.userName || 'User',
          columns: columnValues
        };
        
        // Send email
        const emailResult = await emailService.sendEmailWithAlias(
          userId,
          recipe.aliasId,
          recipientEmail,
          recipe.subject,
          recipe.body,
          templateData,
          mondayToken
        );
        
        // Optionally post update to monday item
        try {
          await mondayApi.postUpdate(
            userId,
            boardId,
            itemId,
            `Email sent to ${recipientEmail} from ${recipe.aliasId} at ${new Date().toISOString()}`
          );
        } catch (updateError) {
          console.warn('Failed to post update to monday item:', updateError);
          // Don't fail the whole operation if update posting fails
        }
        
        console.log(`Email sent successfully for recipe ${recipe.id} to ${recipientEmail}`);
        results.push({
          recipeId: recipe.id,
          success: true,
          messageId: emailResult.id,
          recipientEmail
        });
      } catch (error) {
        console.error(`Error processing recipe ${recipe.id}:`, error);
        results.push({
          recipeId: recipe.id,
          success: false,
          error: error.message
        });
        // Continue with other recipes even if one fails
      }
    }
    
    return {
      processed: true,
      recipesProcessed: results.length,
      results
    };
  } catch (error) {
    console.error('Error handling status change:', error);
    throw error;
  }
}

/**
 * Verify webhook authenticity using HMAC signature
 * This should match your existing webhook verification pattern
 */
function verifyWebhookSignature(req, signingSecret) {
  // Implement based on your existing webhook verification
  // Example using crypto:
  const crypto = require('crypto');
  const signature = req.headers['x-monday-signature'] || req.headers['x-signature'];
  const payload = JSON.stringify(req.body);
  const expectedSignature = crypto
    .createHmac('sha256', signingSecret)
    .update(payload)
    .digest('hex');
  
  return signature === expectedSignature;
}

module.exports = {
  handleStatusChange,
  verifyWebhookSignature
};

