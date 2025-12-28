// Example webhook handler extension
// Add this logic to your existing webhook handler

const recipeService = require('./services/recipeService');
const emailService = require('./services/emailService');
const templateProcessor = require('./utils/templateProcessor');
const mondayApi = require('./utils/mondayApi'); // Your monday.com API helper

/**
 * Process status change webhook event
 * Add this to your existing webhook handler
 */
async function handleStatusChange(event) {
  try {
    const { userId, boardId, itemId, columnId, value } = event;
    
    // Get all recipes for this board
    const recipes = await recipeService.getRecipesByBoard(userId, boardId);
    
    // Filter recipes that match this status change
    const matchingRecipes = recipes.filter(recipe => 
      recipe.statusColumnId === columnId && 
      recipe.statusValue === value.text // or value.id depending on your data structure
    );
    
    if (matchingRecipes.length === 0) {
      return; // No matching recipes
    }
    
    // Get item details from monday.com
    const item = await mondayApi.getItem(userId, boardId, itemId);
    
    // Extract column values for template processing
    const columnValues = templateProcessor.extractColumnValues(item);
    
    // Get board name
    const board = await mondayApi.getBoard(userId, boardId);
    
    // Process each matching recipe
    for (const recipe of matchingRecipes) {
      try {
        // Get recipient email from the specified column
        const recipientEmail = columnValues[recipe.emailColumnId];
        
        if (!recipientEmail || !recipientEmail.includes('@')) {
          console.warn(`Invalid recipient email for recipe ${recipe.id}`);
          continue;
        }
        
        // Prepare template data
        const templateData = {
          itemName: item.name,
          status: value.text,
          boardName: board.name,
          userName: event.userName || 'User',
          columns: columnValues
        };
        
        // Send email
        await emailService.sendEmailWithAlias(
          userId,
          recipe.aliasId,
          recipientEmail,
          recipe.subject,
          recipe.body,
          templateData
        );
        
        console.log(`Email sent successfully for recipe ${recipe.id}`);
      } catch (error) {
        console.error(`Error processing recipe ${recipe.id}:`, error);
        // Continue with other recipes even if one fails
      }
    }
  } catch (error) {
    console.error('Error handling status change:', error);
    throw error;
  }
}

// Example integration in your existing webhook handler:
/*
app.post('/monday/app-events', async (req, res) => {
  try {
    const event = req.body;
    
    // Handle different event types
    if (event.event.type === 'change_column_value') {
      const columnValue = event.event.columnValue;
      
      // Check if it's a status column change
      if (columnValue.column_type === 'status') {
        await handleStatusChange({
          userId: event.userId,
          boardId: event.event.boardId,
          itemId: event.event.pulseId,
          columnId: columnValue.column_id,
          value: columnValue.value,
          userName: event.userName
        });
      }
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).json({ error: error.message });
  }
});
*/

module.exports = { handleStatusChange };

