import React, { useState, useEffect } from 'react';
import mondaySdk from 'monday-sdk-js';
import { getRecipes, deleteRecipe, getBoards, getAliases } from '../services/api';
import './RecipeList.css';

const RecipeList = ({ userId, fontCol, bgCol, onRecipeUpdate }) => {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [boards, setBoards] = useState([]);
  const [aliases, setAliases] = useState([]);
  const monday = mondaySdk();

  useEffect(() => {
    loadData();
  }, [userId]);
  
  // Expose refresh function for parent component
  useEffect(() => {
    // This will trigger reload when component remounts (via key change)
    loadData();
  }, []);

  const loadData = async () => {
    await Promise.all([
      loadRecipes(),
      loadBoards(),
      loadAliases()
    ]);
  };

  const loadRecipes = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Loading recipes for userId:', userId);
      
      // Try backend first
      try {
        const result = await getRecipes(userId, monday);
        console.log('Recipes from backend:', result);
        
        if (result && result.recipes && Array.isArray(result.recipes)) {
          setRecipes(result.recipes);
          console.log('Loaded', result.recipes.length, 'recipes from backend');
          setLoading(false);
          return;
        } else if (result && Array.isArray(result)) {
          // Sometimes the API returns array directly
          setRecipes(result);
          console.log('Loaded', result.length, 'recipes from backend (array format)');
          setLoading(false);
          return;
        }
      } catch (backendErr) {
        console.log('Backend fetch failed, trying storage:', backendErr);
      }
      
      // Fallback to monday storage
      try {
        if (monday && monday.storage) {
          const storedRecipes = await monday.storage.instance.getItem(`gmail_recipes_${userId}`);
          console.log('Storage recipes:', storedRecipes);
          
          if (storedRecipes && storedRecipes.data && storedRecipes.data.value) {
            const recipeData = JSON.parse(storedRecipes.data.value);
            // Handle both array format and object with recipes array
            const recipesArray = Array.isArray(recipeData) ? recipeData : (recipeData.recipes || []);
            setRecipes(recipesArray);
            console.log('Loaded', recipesArray.length, 'recipes from storage');
            setLoading(false);
            return;
          }
        }
      } catch (storageErr) {
        console.error('Error loading from storage:', storageErr);
      }
      
      // If still no recipes, try direct backend fetch
      try {
        const response = await fetch(`http://localhost:3000/gmail-alias/recipes/${userId}`, {
          headers: {
            'Content-Type': 'application/json'
          }
        });
        if (response.ok) {
          const data = await response.json();
          if (data.recipes && Array.isArray(data.recipes)) {
            setRecipes(data.recipes);
            console.log('Loaded', data.recipes.length, 'recipes via direct fetch');
            setLoading(false);
            return;
          }
        }
      } catch (fetchErr) {
        console.error('Direct fetch failed:', fetchErr);
      }
      
      // If we get here, no recipes found
      setRecipes([]);
      console.log('No recipes found');
    } catch (err) {
      console.error('Error loading recipes:', err);
      setError(err.message || 'Failed to load recipes');
      setRecipes([]);
    } finally {
      setLoading(false);
    }
  };

  const loadBoards = async () => {
    try {
      const boardsList = await getBoards(monday);
      setBoards(boardsList || []);
    } catch (err) {
      console.error('Error loading boards:', err);
    }
  };

  const loadAliases = async () => {
    try {
      const result = await getAliases(userId, monday);
      if (result.aliases) {
        setAliases(result.aliases);
      } else {
        const storedAliases = await monday.storage.instance.getItem(`gmail_aliases_${userId}`);
        if (storedAliases.data?.value) {
          const aliasData = JSON.parse(storedAliases.data.value);
          setAliases(aliasData);
        }
      }
    } catch (err) {
      console.error('Error loading aliases:', err);
      try {
        const storedAliases = await monday.storage.instance.getItem(`gmail_aliases_${userId}`);
        if (storedAliases.data?.value) {
          const aliasData = JSON.parse(storedAliases.data.value);
          setAliases(aliasData);
        }
      } catch (storageErr) {
        console.error('Error loading from storage:', storageErr);
      }
    }
  };

  const handleDelete = async (recipeId) => {
    if (!window.confirm('Are you sure you want to delete this recipe? This action cannot be undone.')) {
      return;
    }

    try {
      setError(null);
      await deleteRecipe(userId, recipeId, monday);
      
      // Update monday storage
      const updatedRecipes = recipes.filter(recipe => recipe.id !== recipeId);
      await monday.storage.instance.setItem(
        `gmail_recipes_${userId}`,
        JSON.stringify(updatedRecipes)
      );

      setRecipes(updatedRecipes);
      
      if (onRecipeUpdate) {
        onRecipeUpdate();
      }
    } catch (err) {
      console.error('Error deleting recipe:', err);
      setError(err.message || 'Failed to delete recipe.');
    }
  };

  const getBoardName = (boardId) => {
    const board = boards.find(b => b.id === boardId);
    return board ? board.name : `Board ${boardId}`;
  };

  const getAliasEmail = (aliasId) => {
    const alias = aliases.find(a => a.id === aliasId);
    return alias ? alias.email : 'Unknown';
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '40px', 
        textAlign: 'center',
        color: fontCol 
      }}>
        <i className="fas fa-spinner fa-spin fa-2x" />
        <div style={{ marginTop: '16px' }}>Loading recipes...</div>
      </div>
    );
  }

  return (
    <div className="recipe-list" style={{ color: fontCol }}>
      <div className="card" style={{ 
        backgroundColor: bgCol,
        border: `1px solid ${fontCol}22`
      }}>
        <div className="card-header" style={{ 
          backgroundColor: bgCol,
          color: fontCol,
          borderBottom: `1px solid ${fontCol}22`
        }}>
          <i className="fas fa-list" style={{ marginRight: '8px' }} />
          Integration Recipes ({recipes.length})
        </div>
        <div className="card-body">
          {error && (
            <div className="alert alert-danger" role="alert" style={{
              backgroundColor: 'rgba(226, 68, 92, 0.1)',
              borderColor: '#e2445c',
              color: fontCol,
              marginBottom: '16px'
            }}>
              <i className="fas fa-exclamation-circle" style={{ marginRight: '8px' }} />
              {error}
            </div>
          )}

          {recipes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', opacity: 0.7 }}>
              <i className="fas fa-inbox" style={{ fontSize: '48px', marginBottom: '16px' }} />
              <div>No integration recipes configured yet.</div>
              <div style={{ fontSize: '14px', marginTop: '8px' }}>
                Create your first recipe below.
              </div>
            </div>
          ) : (
            <div className="recipes-list">
              {recipes.map((recipe) => (
                <div
                  key={recipe.id}
                  className="recipe-item"
                  style={{
                    padding: '20px',
                    border: `1px solid ${fontCol}22`,
                    borderRadius: '8px',
                    marginBottom: '16px',
                    backgroundColor: bgCol
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                        <h5 style={{ margin: 0, fontSize: '18px' }}>
                          {getBoardName(recipe.boardId)}
                        </h5>
                        <span className="badge badge-success" style={{
                          backgroundColor: '#00c875',
                          color: 'white',
                          padding: '4px 8px',
                          borderRadius: '4px',
                          fontSize: '12px'
                        }}>
                          Active
                        </span>
                      </div>

                      <div style={{ 
                        display: 'grid', 
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '16px',
                        marginBottom: '16px'
                      }}>
                        <div>
                          <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
                            Trigger
                          </div>
                          <div style={{ fontWeight: '600' }}>
                            Status → {recipe.statusValue || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
                            Send From
                          </div>
                          <div style={{ fontWeight: '600' }}>
                            {getAliasEmail(recipe.aliasId)}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
                            Recipient Column
                          </div>
                          <div style={{ fontWeight: '600' }}>
                            {recipe.emailColumnId || 'N/A'}
                          </div>
                        </div>
                      </div>

                      <div style={{ 
                        padding: '12px',
                        backgroundColor: 'rgba(0, 115, 234, 0.05)',
                        borderRadius: '6px',
                        marginBottom: '12px'
                      }}>
                        <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
                          Subject
                        </div>
                        <div style={{ fontWeight: '500' }}>
                          {recipe.subject || 'N/A'}
                        </div>
                      </div>

                      <div style={{ 
                        padding: '12px',
                        backgroundColor: 'rgba(0, 115, 234, 0.05)',
                        borderRadius: '6px'
                      }}>
                        <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>
                          Body Preview
                        </div>
                        <div style={{ 
                          fontSize: '14px',
                          maxHeight: '60px',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {recipe.body || 'N/A'}
                        </div>
                      </div>
                    </div>

                    <div style={{ marginLeft: '16px' }}>
                      <button
                        onClick={() => handleDelete(recipe.id)}
                        className="btn btn-sm btn-outline-danger"
                        style={{
                          padding: '8px 16px',
                          fontSize: '12px',
                          borderRadius: '4px',
                          border: '1px solid #e2445c',
                          backgroundColor: 'transparent',
                          color: '#e2445c',
                          cursor: 'pointer'
                        }}
                      >
                        <i className="fas fa-trash" style={{ marginRight: '4px' }} />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecipeList;

