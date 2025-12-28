// routes/gmailAliasRoutes.js
// Add this file to your backend repository

const express = require('express');
const router = express.Router();
const gmailAliasController = require('../controllers/gmailAliasController');

// Gmail OAuth routes
router.get('/auth/google/start', gmailAliasController.initiateAuth);
router.get('/auth/google/callback', gmailAliasController.handleCallback);
router.get('/auth/status/:userId', gmailAliasController.getAuthStatus);
router.post('/auth/revoke/:userId', gmailAliasController.revokeAuth);

// Alias management routes
router.post('/aliases', gmailAliasController.addAlias);
router.get('/aliases/:userId', gmailAliasController.getAliases);
router.post('/aliases/:aliasId/verify', gmailAliasController.verifyAlias);
router.delete('/aliases/:aliasId', gmailAliasController.deleteAlias);

// Recipe management routes
router.post('/recipes', gmailAliasController.createRecipe);
router.get('/recipes/:userId', gmailAliasController.getRecipes);
router.put('/recipes/:recipeId', gmailAliasController.updateRecipe);
router.delete('/recipes/:recipeId', gmailAliasController.deleteRecipe);

// Email sending route (for testing)
router.post('/send-email', gmailAliasController.sendTestEmail);

// Integration webhook handler
router.post('/integration/handler', gmailAliasController.handleIntegration);

module.exports = router;

