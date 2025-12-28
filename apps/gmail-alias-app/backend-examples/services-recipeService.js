// services/recipeService.js
// Add this file to your backend repository

const { getStorageForUser } = require('../utils/mondayStorage');

exports.createRecipe = async (userId, recipeData, mondayToken = null) => {
  try {
    const recipe = {
      id: `recipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      boardId: recipeData.boardId,
      statusColumnId: recipeData.statusColumnId,
      statusValue: recipeData.statusValue,
      aliasId: recipeData.aliasId,
      emailColumnId: recipeData.emailColumnId,
      subject: recipeData.subject,
      body: recipeData.body,
      enabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    // Store recipe in monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_recipes_${userId}`;
    const stored = await storage.getItem(storageKey);
    const userRecipes = stored?.recipes || [];
    userRecipes.push(recipe);
    await storage.setItem(storageKey, { recipes: userRecipes });
    
    return recipe;
  } catch (error) {
    console.error('Error creating recipe:', error);
    throw new Error(`Failed to create recipe: ${error.message}`);
  }
};

exports.getRecipes = async (userId, mondayToken = null) => {
  try {
    // Get recipes from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_recipes_${userId}`;
    const stored = await storage.getItem(storageKey);
    const recipes = stored?.recipes || [];
    
    return recipes;
  } catch (error) {
    console.error('Error getting recipes:', error);
    throw new Error(`Failed to get recipes: ${error.message}`);
  }
};

exports.getRecipe = async (userId, recipeId, mondayToken = null) => {
  try {
    // Get recipes from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_recipes_${userId}`;
    const stored = await storage.getItem(storageKey);
    const recipes = stored?.recipes || [];
    const recipe = recipes.find(r => r.id === recipeId);
    
    if (!recipe) {
      throw new Error('Recipe not found');
    }
    
    return recipe;
  } catch (error) {
    console.error('Error getting recipe:', error);
    throw new Error(`Failed to get recipe: ${error.message}`);
  }
};

exports.updateRecipe = async (userId, recipeId, recipeData, mondayToken = null) => {
  try {
    // Get recipes from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_recipes_${userId}`;
    const stored = await storage.getItem(storageKey);
    const recipes = stored?.recipes || [];
    const recipeIndex = recipes.findIndex(r => r.id === recipeId);
    
    if (recipeIndex === -1) {
      throw new Error('Recipe not found');
    }
    
    // Update recipe
    recipes[recipeIndex] = {
      ...recipes[recipeIndex],
      ...recipeData,
      updatedAt: new Date().toISOString()
    };
    
    // Update in monday Storage API
    await storage.setItem(storageKey, { recipes });
    
    return recipes[recipeIndex];
  } catch (error) {
    console.error('Error updating recipe:', error);
    throw new Error(`Failed to update recipe: ${error.message}`);
  }
};

exports.deleteRecipe = async (userId, recipeId, mondayToken = null) => {
  try {
    // Get recipes from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_recipes_${userId}`;
    const stored = await storage.getItem(storageKey);
    const recipes = stored?.recipes || [];
    const filtered = recipes.filter(r => r.id !== recipeId);
    
    if (filtered.length === recipes.length) {
      throw new Error('Recipe not found');
    }
    
    // Update in monday Storage API
    await storage.setItem(storageKey, { recipes: filtered });
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting recipe:', error);
    throw new Error(`Failed to delete recipe: ${error.message}`);
  }
};

exports.getRecipesByBoard = async (userId, boardId, mondayToken = null) => {
  try {
    // Get recipes from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_recipes_${userId}`;
    const stored = await storage.getItem(storageKey);
    const recipes = stored?.recipes || [];
    return recipes.filter(r => r.boardId === boardId && r.enabled);
  } catch (error) {
    console.error('Error getting recipes by board:', error);
    throw new Error(`Failed to get recipes: ${error.message}`);
  }
};

