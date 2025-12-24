// controllers/gmailAliasController.js
// Add this file to your backend repository

const gmailService = require('../services/gmailService');
const aliasService = require('../services/aliasService');
const emailService = require('../services/emailService');
const recipeService = require('../services/recipeService');

/**
 * Helper to extract monday session token from request
 * In production, extract from headers or request context
 */
function getMondayToken(req) {
  // Extract from header, query, or body
  return req.headers['x-monday-token'] || 
         req.query.mondayToken || 
         req.body.mondayToken || 
         req.mondayToken || 
         null;
}

// Gmail OAuth
exports.initiateAuth = async (req, res) => {
  try {
    const { userId } = req.query;
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }
    const authUrl = await gmailService.getAuthUrl(userId);
    res.json({ authUrl });
  } catch (error) {
    console.error('Error initiating auth:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.handleCallback = async (req, res) => {
  try {
    const { code, state } = req.query;
    const userId = state;
    const mondayToken = getMondayToken(req);
    
    const tokens = await gmailService.exchangeCodeForTokens(code);
    await gmailService.storeTokens(userId, tokens, mondayToken);
    
    // Send success message to popup
    res.send(`
      <html>
        <body>
          <script>
            window.opener.postMessage({
              type: 'GMAIL_AUTH_SUCCESS',
              userId: '${userId}'
            }, '*');
            window.close();
          </script>
          <p>Authentication successful! You can close this window.</p>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('Error handling callback:', error);
    res.send(`
      <html>
        <body>
          <script>
            window.opener.postMessage({
              type: 'GMAIL_AUTH_ERROR',
              error: '${error.message}'
            }, '*');
            window.close();
          </script>
          <p>Authentication failed. Please try again.</p>
        </body>
      </html>
    `);
  }
};

exports.getAuthStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const mondayToken = getMondayToken(req);
    const status = await gmailService.getAuthStatus(userId, mondayToken);
    res.json(status);
  } catch (error) {
    console.error('Error getting auth status:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.revokeAuth = async (req, res) => {
  try {
    const { userId } = req.params;
    const mondayToken = getMondayToken(req);
    await gmailService.revokeTokens(userId, mondayToken);
    res.json({ success: true, message: 'Gmail connection revoked' });
  } catch (error) {
    console.error('Error revoking auth:', error);
    res.status(500).json({ error: error.message });
  }
};

// Alias management
exports.addAlias = async (req, res) => {
  try {
    const { userId, email, displayName } = req.body;
    const mondayToken = getMondayToken(req);
    const alias = await aliasService.createAlias(userId, email, displayName, mondayToken);
    res.json({ success: true, alias });
  } catch (error) {
    console.error('Error adding alias:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.getAliases = async (req, res) => {
  try {
    const { userId } = req.params;
    const mondayToken = getMondayToken(req);
    const aliases = await aliasService.getAliases(userId, mondayToken);
    res.json({ success: true, aliases });
  } catch (error) {
    console.error('Error getting aliases:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.verifyAlias = async (req, res) => {
  try {
    const { aliasId } = req.params;
    const { userId, code } = req.body;
    const mondayToken = getMondayToken(req);
    
    if (!userId) {
      return res.status(400).json({ error: 'userId is required' });
    }
    if (!code) {
      return res.status(400).json({ error: 'Verification code is required' });
    }
    
    const result = await aliasService.verifyAlias(userId, aliasId, code, mondayToken);
    res.json(result);
  } catch (error) {
    console.error('Error verifying alias:', error);
    res.status(400).json({ error: error.message });
  }
};

exports.deleteAlias = async (req, res) => {
  try {
    const { aliasId } = req.params;
    const { userId } = req.body;
    const mondayToken = getMondayToken(req);
    await aliasService.deleteAlias(userId, aliasId, mondayToken);
    res.json({ success: true, message: 'Alias deleted' });
  } catch (error) {
    console.error('Error deleting alias:', error);
    res.status(500).json({ error: error.message });
  }
};

// Recipe management
exports.createRecipe = async (req, res) => {
  try {
    const { userId, ...recipeData } = req.body;
    const mondayToken = getMondayToken(req);
    const recipe = await recipeService.createRecipe(userId, recipeData, mondayToken);
    res.json({ success: true, recipe });
  } catch (error) {
    console.error('Error creating recipe:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.getRecipes = async (req, res) => {
  try {
    const { userId } = req.params;
    const mondayToken = getMondayToken(req);
    const recipes = await recipeService.getRecipes(userId, mondayToken);
    res.json({ success: true, recipes });
  } catch (error) {
    console.error('Error getting recipes:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.updateRecipe = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const { userId, ...recipeData } = req.body;
    const mondayToken = getMondayToken(req);
    const recipe = await recipeService.updateRecipe(userId, recipeId, recipeData, mondayToken);
    res.json({ success: true, recipe });
  } catch (error) {
    console.error('Error updating recipe:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.deleteRecipe = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const { userId } = req.body;
    const mondayToken = getMondayToken(req);
    await recipeService.deleteRecipe(userId, recipeId, mondayToken);
    res.json({ success: true, message: 'Recipe deleted' });
  } catch (error) {
    console.error('Error deleting recipe:', error);
    res.status(500).json({ error: error.message });
  }
};

// Test email sending
exports.sendTestEmail = async (req, res) => {
  try {
    const { userId, aliasId, to, subject, body } = req.body;
    const mondayToken = getMondayToken(req);
    
    if (!userId || !aliasId || !to || !subject || !body) {
      return res.status(400).json({ error: 'Missing required fields: userId, aliasId, to, subject, body' });
    }
    
    const result = await emailService.sendEmail(userId, aliasId, to, subject, body, {}, mondayToken);
    res.json({ success: true, messageId: result.id });
  } catch (error) {
    console.error('Error sending test email:', error);
    res.status(500).json({ error: error.message });
  }
};

// Integration webhook handler
exports.handleIntegration = async (req, res) => {
  try {
    // Verify webhook signature if MONDAY_SIGNING_SECRET is set
    if (process.env.MONDAY_SIGNING_SECRET) {
      const integrationHandler = require('../services/integrationHandler');
      const isValid = integrationHandler.verifyWebhookSignature(req, process.env.MONDAY_SIGNING_SECRET);
      if (!isValid) {
        return res.status(401).json({ error: 'Invalid webhook signature' });
      }
    }
    
    const event = req.body;
    
    // Extract event data based on monday.com webhook format
    // Adjust based on your actual webhook payload structure
    const eventType = event.event?.type || event.type;
    
    if (eventType !== 'change_column_value') {
      return res.json({ success: true, message: 'Event type not handled' });
    }
    
    const columnValue = event.event?.columnValue || event.columnValue;
    if (!columnValue || columnValue.column_type !== 'status') {
      return res.json({ success: true, message: 'Not a status column change' });
    }
    
    // Extract data from webhook payload
    const userId = event.userId || event.user?.id;
    const boardId = event.event?.boardId || event.boardId;
    const itemId = event.event?.pulseId || event.itemId;
    const columnId = columnValue.column_id;
    const value = columnValue.value;
    const userName = event.userName || event.user?.name || 'User';
    
    if (!userId || !boardId || !itemId) {
      return res.status(400).json({ error: 'Missing required event data: userId, boardId, itemId' });
    }
    
    // Get monday session token from webhook payload or headers
    const mondayToken = getMondayToken(req) || event.mondayToken || null;
    
    // Get monday API helper (you'll need to implement this based on your backend)
    // For now, we'll use a placeholder
    const mondayApi = {
      getItem: async (userId, boardId, itemId) => {
        // Implement using monday.com GraphQL API
        // This is a placeholder - implement based on your backend setup
        throw new Error('mondayApi.getItem needs to be implemented');
      },
      getBoard: async (userId, boardId) => {
        // Implement using monday.com GraphQL API
        throw new Error('mondayApi.getBoard needs to be implemented');
      },
      postUpdate: async (userId, boardId, itemId, text) => {
        // Implement using monday.com GraphQL API
        // Optional - can be skipped if not needed
        return { success: true };
      }
    };
    
    const integrationHandler = require('../services/integrationHandler');
    const result = await integrationHandler.handleStatusChange({
      userId,
      boardId,
      itemId,
      columnId,
      value,
      userName,
      mondayToken
    }, mondayApi);
    
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error handling integration webhook:', error);
    res.status(500).json({ error: error.message });
  }
};

