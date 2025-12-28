import React, { useState, useEffect } from 'react';
import mondaySdk from 'monday-sdk-js';
import { createRecipe, getBoards, getBoardDetails, getAliases } from '../services/api';
import './RecipeConfigurator.css';

const BACKEND_URL = 'http://localhost:3000';

const RecipeConfigurator = ({ userId, fontCol, bgCol, onRecipeCreated }) => {
  const [boards, setBoards] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [boardColumns, setBoardColumns] = useState([]);
  const [statusColumns, setStatusColumns] = useState([]);
  const [statusValues, setStatusValues] = useState([]);
  const [aliases, setAliases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  
  const [recipe, setRecipe] = useState({
    boardId: '',
    statusColumnId: '',
    statusValue: '',
    aliasId: '',
    emailColumnId: '',
    subject: '',
    body: ''
  });

  const monday = mondaySdk();

  useEffect(() => {
    loadBoards();
    loadAliases();
  }, [userId]);

  useEffect(() => {
    if (selectedBoardId) {
      loadBoardDetails(selectedBoardId);
    }
  }, [selectedBoardId]);

  useEffect(() => {
    if (recipe.statusColumnId) {
      loadStatusValues(recipe.statusColumnId);
    }
  }, [recipe.statusColumnId, selectedBoardId]);

  const loadBoards = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try to get boards from monday.com SDK
      try {
        const boardsList = await getBoards(monday);
        if (boardsList && boardsList.length > 0) {
          setBoards(boardsList);
          return;
        }
      } catch (sdkError) {
        console.log('monday.com SDK not available (running standalone):', sdkError);
      }
      
      // Fallback: Allow manual board ID entry
      // Set boards to empty array so user can enter board ID manually
      setBoards([]);
      console.log('Running in standalone mode. You can enter board ID manually.');
    } catch (err) {
      console.error('Error loading boards:', err);
      // Don't show error - allow manual entry instead
      setBoards([]);
    } finally {
      setLoading(false);
    }
  };

  const loadBoardDetails = async (boardId) => {
    if (!boardId) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Try to get board details from monday.com SDK
      try {
        const board = await getBoardDetails(monday, boardId);
        
        if (board && board.columns) {
          setBoardColumns(board.columns);
          
          // Filter status columns
          const statusCols = board.columns.filter(col => col.type === 'status');
          setStatusColumns(statusCols);
          
          // Reset status-related fields when board changes
          setRecipe(prev => ({
            ...prev,
            statusColumnId: '',
            statusValue: '',
            emailColumnId: ''
          }));
          return;
        }
      } catch (sdkError) {
        console.log('monday.com SDK not available (running standalone):', sdkError);
      }
      
      // Fallback: Allow manual column ID entry in standalone mode
      setBoardColumns([]);
      setStatusColumns([]);
      console.log('Running in standalone mode. You can enter column IDs manually.');
      
    } catch (err) {
      console.error('Error loading board details:', err);
      // Don't show error - allow manual entry instead
      setBoardColumns([]);
      setStatusColumns([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStatusValues = async (statusColumnId) => {
    try {
      const column = boardColumns.find(col => col.id === statusColumnId);
      if (column && column.settings_str) {
        const settings = JSON.parse(column.settings_str);
        if (settings.labels) {
          const values = Object.entries(settings.labels).map(([id, label]) => ({
            id,
            label: label.label || id
          }));
          setStatusValues(values);
        }
      }
    } catch (err) {
      console.error('Error loading status values:', err);
    }
  };

  const loadAliases = async () => {
    try {
      console.log('Loading aliases for userId:', userId);
      
      // Try backend first
      try {
        const result = await getAliases(userId, monday);
        console.log('Backend aliases result:', result);
        
        if (result && result.aliases && Array.isArray(result.aliases)) {
          const verifiedAliases = result.aliases.filter(alias => alias.status === 'verified' || alias.verified);
          console.log('Verified aliases from backend:', verifiedAliases);
          if (verifiedAliases.length > 0) {
            setAliases(verifiedAliases);
            return;
          }
        }
      } catch (backendErr) {
        console.log('Backend alias fetch failed, trying storage:', backendErr);
      }
      
      // Fallback to monday storage
      try {
        if (monday && monday.storage) {
          const storedAliases = await monday.storage.instance.getItem(`gmail_aliases_${userId}`);
          console.log('Storage aliases result:', storedAliases);
          
          if (storedAliases && storedAliases.data && storedAliases.data.value) {
            const aliasData = JSON.parse(storedAliases.data.value);
            // Handle both array format and object with aliases array
            const aliasesArray = Array.isArray(aliasData) ? aliasData : (aliasData.aliases || []);
            const verifiedAliases = aliasesArray.filter(alias => alias.status === 'verified' || alias.verified);
            console.log('Verified aliases from storage:', verifiedAliases);
            if (verifiedAliases.length > 0) {
              setAliases(verifiedAliases);
              return;
            }
          }
        }
      } catch (storageErr) {
        console.error('Error loading from storage:', storageErr);
      }
      
      // If still no aliases, check backend directly via API
      try {
        const response = await fetch(`${BACKEND_URL || 'http://localhost:3000'}/gmail-alias/aliases/${userId}`, {
          headers: {
            'Content-Type': 'application/json'
          }
        });
        if (response.ok) {
          const data = await response.json();
          if (data.aliases && Array.isArray(data.aliases)) {
            const verifiedAliases = data.aliases.filter(alias => alias.status === 'verified' || alias.verified);
            if (verifiedAliases.length > 0) {
              setAliases(verifiedAliases);
              return;
            }
          }
        }
      } catch (fetchErr) {
        console.error('Direct fetch failed:', fetchErr);
      }
      
      console.warn('No aliases found. User needs to create and verify an alias first.');
      setAliases([]);
    } catch (err) {
      console.error('Error loading aliases:', err);
      setAliases([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setError(null);
    setSuccess(null);

    console.log('Form submitted with recipe:', recipe);
    console.log('Aliases available:', aliases.length);

    // Validation
    if (!recipe.boardId || !recipe.statusColumnId || !recipe.statusValue || 
        !recipe.aliasId || !recipe.emailColumnId || !recipe.subject || !recipe.body) {
      setError('Please fill in all required fields.');
      console.log('Validation failed. Missing fields:', {
        boardId: !recipe.boardId,
        statusColumnId: !recipe.statusColumnId,
        statusValue: !recipe.statusValue,
        aliasId: !recipe.aliasId,
        emailColumnId: !recipe.emailColumnId,
        subject: !recipe.subject,
        body: !recipe.body
      });
      return;
    }
    
    if (aliases.length === 0 && !recipe.aliasId) {
      setError('No verified aliases available. Please add and verify an alias first, or select an alias from the dropdown.');
      return;
    }
    
    // If aliasId is provided but not in aliases list, that's okay (might be manually entered)
    if (!recipe.aliasId) {
      setError('Please select an alias.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      
      console.log('Creating recipe with data:', recipe);
      
      const result = await createRecipe(userId, recipe, monday);
      
      console.log('Recipe creation result:', result);
      
      // Save to monday storage (if available)
      try {
        if (monday && monday.storage) {
          const storedRecipes = await monday.storage.instance.getItem(`gmail_recipes_${userId}`);
          const existingRecipes = storedRecipes.data?.value 
            ? JSON.parse(storedRecipes.data.value) 
            : [];
          const updatedRecipes = [...existingRecipes, result.recipe || result];
          await monday.storage.instance.setItem(
            `gmail_recipes_${userId}`,
            JSON.stringify(updatedRecipes)
          );
          console.log('Recipe saved to monday storage');
        }
      } catch (storageErr) {
        console.warn('Could not save to monday storage (running standalone):', storageErr);
        // Continue anyway - recipe is saved in backend
      }

      setSuccess('✅ Integration recipe created successfully!');
      console.log('Success message set');
      
      // Reset form after a short delay to show success message
      setTimeout(() => {
        setRecipe({
          boardId: '',
          statusColumnId: '',
          statusValue: '',
          aliasId: '',
          emailColumnId: '',
          subject: '',
          body: ''
        });
        setSelectedBoardId('');
        setBoardColumns([]);
        setStatusColumns([]);
        setStatusValues([]);
        setError(null);
        console.log('Form reset');
      }, 2000);

      if (onRecipeCreated) {
        onRecipeCreated();
      }

      // Clear success message after 5 seconds
      setTimeout(() => setSuccess(null), 5000);
    } catch (err) {
      console.error('Error creating recipe:', err);
      console.error('Error details:', {
        message: err.message,
        stack: err.stack,
        response: err.response
      });
      setError(err.message || 'Failed to create recipe. Please check the console for details and try again.');
      setSuccess(null);
    } finally {
      setSaving(false);
    }
  };

  const handleBoardChange = (boardId) => {
    console.log('Board changed to:', boardId);
    setSelectedBoardId(boardId);
    setRecipe(prev => {
      const updated = { ...prev, boardId };
      console.log('Updated recipe with boardId:', updated);
      return updated;
    });
    // Load board details when board ID changes
    if (boardId) {
      loadBoardDetails(boardId);
    }
  };

  const emailColumns = boardColumns.filter(col => 
    col.type === 'email' || col.type === 'text' || col.type === 'name'
  );

  return (
    <div className="recipe-configurator" style={{ color: fontCol }}>
      <div className="card" style={{ 
        backgroundColor: bgCol,
        border: `1px solid ${fontCol}22`
      }}>
        <div className="card-header" style={{ 
          backgroundColor: bgCol,
          color: fontCol,
          borderBottom: `1px solid ${fontCol}22`
        }}>
          <i className="fas fa-plus-circle" style={{ marginRight: '8px' }} />
          Create Integration Recipe
        </div>
        <div className="card-body">
          {error && error !== 'Failed to load boards. Please refresh the page.' && (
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
          
          {boards.length === 0 && !loading && (
            <div className="alert alert-info" role="alert" style={{
              backgroundColor: 'rgba(0, 115, 234, 0.1)',
              borderColor: '#0073ea',
              color: fontCol,
              marginBottom: '16px'
            }}>
              <i className="fas fa-info-circle" style={{ marginRight: '8px' }} />
              Running in standalone mode. Enter your monday.com board ID manually below.
            </div>
          )}

          {success && (
            <div className="alert alert-success" role="alert" style={{
              backgroundColor: 'rgba(0, 200, 117, 0.1)',
              borderColor: '#00c875',
              color: fontCol,
              marginBottom: '16px'
            }}>
              <i className="fas fa-check-circle" style={{ marginRight: '8px' }} />
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="boardSelect" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                Board <span style={{ color: '#e2445c' }}>*</span>
              </label>
              {boards.length > 0 ? (
                <select
                  className="form-select"
                  id="boardSelect"
                  value={selectedBoardId}
                  onChange={(e) => handleBoardChange(e.target.value)}
                  required
                  style={{
                    backgroundColor: bgCol,
                    color: fontCol,
                    border: `1px solid ${fontCol}33`
                  }}
                >
                  <option value="">Select a board...</option>
                  {boards.map(board => (
                    <option key={board.id} value={board.id}>
                      {board.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div>
                  <input
                    type="text"
                    className="form-control"
                    id="boardInput"
                    placeholder="Enter board ID (e.g., 1234567890)"
                    value={selectedBoardId}
                    onChange={(e) => handleBoardChange(e.target.value)}
                    required
                    style={{
                      backgroundColor: bgCol,
                      color: fontCol,
                      border: `1px solid ${fontCol}33`,
                      marginBottom: '8px'
                    }}
                  />
                  <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', display: 'block' }}>
                    <i className="fas fa-info-circle" style={{ marginRight: '4px' }} />
                    Running in standalone mode. Enter your monday.com board ID manually.
                    <br />
                    To find it: Open your board in monday.com → Check the URL (e.g., <code>/boards/1234567890</code>)
                  </small>
                </div>
              )}
            </div>

            {selectedBoardId && (
              <>
                <div className="mb-3">
                  <label htmlFor="statusColumnSelect" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                    Status Column <span style={{ color: '#e2445c' }}>*</span>
                  </label>
                  {statusColumns.length > 0 ? (
                    <select
                      className="form-select"
                      id="statusColumnSelect"
                      value={recipe.statusColumnId}
                      onChange={(e) => setRecipe({ ...recipe, statusColumnId: e.target.value, statusValue: '' })}
                      required
                      style={{
                        backgroundColor: bgCol,
                        color: fontCol,
                        border: `1px solid ${fontCol}33`
                      }}
                    >
                      <option value="">Select status column...</option>
                      {statusColumns.map(col => (
                        <option key={col.id} value={col.id}>
                          {col.title}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div>
                      <input
                        type="text"
                        className="form-control"
                        id="statusColumnInput"
                        placeholder="Enter status column ID (e.g., status)"
                        value={recipe.statusColumnId}
                        onChange={(e) => setRecipe({ ...recipe, statusColumnId: e.target.value, statusValue: '' })}
                        required
                        style={{
                          backgroundColor: bgCol,
                          color: fontCol,
                          border: `1px solid ${fontCol}33`,
                          marginBottom: '8px'
                        }}
                      />
                      <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', display: 'block' }}>
                        <i className="fas fa-info-circle" style={{ marginRight: '4px' }} />
                        Enter the status column ID (e.g., "status", "status4", etc.)
                      </small>
                    </div>
                  )}
                </div>

                {recipe.statusColumnId && (
                  <div className="mb-3">
                    <label htmlFor="statusValueSelect" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                      When Status Changes To <span style={{ color: '#e2445c' }}>*</span>
                    </label>
                    {statusValues.length > 0 ? (
                      <select
                        className="form-select"
                        id="statusValueSelect"
                        value={recipe.statusValue}
                        onChange={(e) => setRecipe({ ...recipe, statusValue: e.target.value })}
                        required
                        style={{
                          backgroundColor: bgCol,
                          color: fontCol,
                          border: `1px solid ${fontCol}33`
                        }}
                      >
                        <option value="">Select status value...</option>
                        {statusValues.map(val => (
                          <option key={val.id} value={val.id}>
                            {val.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div>
                        <input
                          type="text"
                          className="form-control"
                          id="statusValueInput"
                          placeholder="Enter status value (e.g., Done, In Progress)"
                          value={recipe.statusValue}
                          onChange={(e) => setRecipe({ ...recipe, statusValue: e.target.value })}
                          required
                          style={{
                            backgroundColor: bgCol,
                            color: fontCol,
                            border: `1px solid ${fontCol}33`,
                            marginBottom: '8px'
                          }}
                        />
                        <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', display: 'block' }}>
                          <i className="fas fa-info-circle" style={{ marginRight: '4px' }} />
                          Enter the status value that triggers the email (e.g., "Done", "In Progress", etc.)
                        </small>
                      </div>
                    )}
                  </div>
                )}

                <div className="mb-3">
                  <label htmlFor="aliasSelect" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                    Send Email From (Alias) <span style={{ color: '#e2445c' }}>*</span>
                  </label>
                  {aliases.length > 0 ? (
                    <select
                      className="form-select"
                      id="aliasSelect"
                      value={recipe.aliasId}
                      onChange={(e) => {
                        console.log('Alias selected:', e.target.value);
                        setRecipe({ ...recipe, aliasId: e.target.value });
                      }}
                      required
                      style={{
                        backgroundColor: bgCol,
                        color: fontCol,
                        border: `1px solid ${fontCol}33`
                      }}
                    >
                      <option value="">Select alias...</option>
                      {aliases.map(alias => (
                        <option key={alias.id} value={alias.id}>
                          {alias.email} {alias.displayName ? `(${alias.displayName})` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div>
                      <input
                        type="text"
                        className="form-control"
                        id="aliasInput"
                        placeholder="Enter alias ID: alias_1766914990105_d1c7e3bf"
                        value={recipe.aliasId}
                        onChange={(e) => {
                          console.log('Alias ID entered:', e.target.value);
                          setRecipe({ ...recipe, aliasId: e.target.value });
                        }}
                        required
                        style={{
                          backgroundColor: bgCol,
                          color: fontCol,
                          border: `1px solid ${fontCol}33`,
                          marginBottom: '8px'
                        }}
                      />
                      <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', display: 'block' }}>
                        <i className="fas fa-info-circle" style={{ marginRight: '4px' }} />
                        Aliases not loaded. Your alias ID is: <code>alias_1766914990105_d1c7e3bf</code> (copy and paste above)
                      </small>
                    </div>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="emailColumnSelect" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                    Recipient Email Column <span style={{ color: '#e2445c' }}>*</span>
                  </label>
                  {emailColumns.length > 0 ? (
                    <select
                      className="form-select"
                      id="emailColumnSelect"
                      value={recipe.emailColumnId}
                      onChange={(e) => setRecipe({ ...recipe, emailColumnId: e.target.value })}
                      required
                      style={{
                        backgroundColor: bgCol,
                        color: fontCol,
                        border: `1px solid ${fontCol}33`
                      }}
                    >
                      <option value="">Select email column...</option>
                      {emailColumns.map(col => (
                        <option key={col.id} value={col.id}>
                          {col.title} ({col.type})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div>
                      <input
                        type="text"
                        className="form-control"
                        id="emailColumnInput"
                        placeholder="Enter email column ID (e.g., email, text8)"
                        value={recipe.emailColumnId}
                        onChange={(e) => setRecipe({ ...recipe, emailColumnId: e.target.value })}
                        required
                        style={{
                          backgroundColor: bgCol,
                          color: fontCol,
                          border: `1px solid ${fontCol}33`,
                          marginBottom: '8px'
                        }}
                      />
                      <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', display: 'block' }}>
                        <i className="fas fa-info-circle" style={{ marginRight: '4px' }} />
                        Enter the column ID containing recipient email addresses (e.g., "email", "text8", etc.)
                      </small>
                    </div>
                  )}
                  <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', marginTop: '4px' }}>
                    Column containing recipient email addresses
                  </small>
                </div>

                <div className="mb-3">
                  <label htmlFor="subjectInput" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                    Email Subject <span style={{ color: '#e2445c' }}>*</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    id="subjectInput"
                    placeholder="Task Completed: {{item_name}}"
                    value={recipe.subject}
                    onChange={(e) => setRecipe({ ...recipe, subject: e.target.value })}
                    required
                    style={{
                      backgroundColor: bgCol,
                      color: fontCol,
                      border: `1px solid ${fontCol}33`
                    }}
                  />
                  <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', marginTop: '4px' }}>
                    Use variables: {'{{item_name}}'}, {'{{status}}'}, {'{{board_name}}'}, {'{{user_name}}'}
                  </small>
                </div>

                <div className="mb-3">
                  <label htmlFor="bodyInput" className="form-label" style={{ fontWeight: '600', marginBottom: '8px' }}>
                    Email Body <span style={{ color: '#e2445c' }}>*</span>
                  </label>
                  <textarea
                    className="form-control"
                    id="bodyInput"
                    rows="6"
                    placeholder="Your task {{item_name}} has been completed."
                    value={recipe.body}
                    onChange={(e) => {
                      const bodyValue = e.target.value;
                      console.log('Body changed:', bodyValue, 'Length:', bodyValue.length, 'Trimmed length:', bodyValue.trim().length);
                      setRecipe({ ...recipe, body: bodyValue });
                    }}
                    required
                    style={{
                      backgroundColor: bgCol,
                      color: fontCol,
                      border: `1px solid ${fontCol}33`,
                      fontFamily: 'inherit'
                    }}
                  />
                  <small className="form-text" style={{ opacity: 0.7, fontSize: '12px', marginTop: '4px' }}>
                    Use variables: {'{{item_name}}'}, {'{{status}}'}, {'{{board_name}}'}, {'{{user_name}}'}, {'{{column_id}}'}
                  </small>
                </div>
              </>
            )}

            <div style={{ marginTop: '24px' }}>
              {/* Debug info showing missing fields */}
              {(saving || !recipe.boardId || !recipe.statusColumnId || !recipe.statusValue || !recipe.aliasId || !recipe.emailColumnId || !recipe.subject || !recipe.body || (recipe.body && !recipe.body.trim())) && (
                <div style={{ 
                  fontSize: '12px', 
                  color: '#e2445c', 
                  marginBottom: '12px',
                  padding: '10px',
                  backgroundColor: 'rgba(226, 68, 92, 0.1)',
                  borderRadius: '6px',
                  border: '1px solid rgba(226, 68, 92, 0.3)'
                }}>
                  <strong><i className="fas fa-exclamation-triangle" style={{ marginRight: '6px' }} />Missing required fields:</strong>
                  <ul style={{ margin: '8px 0 0 0', paddingLeft: '24px' }}>
                    {!recipe.boardId && <li>Board ID</li>}
                    {!recipe.statusColumnId && <li>Status Column ID</li>}
                    {!recipe.statusValue && <li>Status Value</li>}
                    {!recipe.aliasId && <li>Alias</li>}
                    {!recipe.emailColumnId && <li>Email Column ID</li>}
                    {!recipe.subject && <li>Subject</li>}
                    {(!recipe.body || (recipe.body && !recipe.body.trim())) && <li>Body (must have content, not just spaces)</li>}
                  </ul>
                </div>
              )}
              <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving || !recipe.boardId || !recipe.statusColumnId || !recipe.statusValue || !recipe.aliasId || !recipe.emailColumnId || !recipe.subject || !recipe.body || (recipe.body && !recipe.body.trim())}
                onClick={(e) => {
                  console.log('=== CREATE RECIPE BUTTON CLICKED ===');
                  console.log('Recipe data:', recipe);
                  console.log('Missing fields check:', {
                    boardId: !recipe.boardId ? 'MISSING' : 'OK',
                    statusColumnId: !recipe.statusColumnId ? 'MISSING' : 'OK',
                    statusValue: !recipe.statusValue ? 'MISSING' : 'OK',
                    aliasId: !recipe.aliasId ? 'MISSING' : 'OK',
                    emailColumnId: !recipe.emailColumnId ? 'MISSING' : 'OK',
                    subject: !recipe.subject ? 'MISSING' : 'OK',
                    body: !recipe.body ? 'MISSING' : 'OK',
                    saving: saving ? 'YES' : 'NO'
                  });
                  // Let the form submit handler take over
                }}
                onMouseEnter={() => {
                  const missing = [];
                  if (!recipe.boardId) missing.push('Board ID');
                  if (!recipe.statusColumnId) missing.push('Status Column ID');
                  if (!recipe.statusValue) missing.push('Status Value');
                  if (!recipe.aliasId) missing.push('Alias ID');
                  if (!recipe.emailColumnId) missing.push('Email Column ID');
                  if (!recipe.subject) missing.push('Subject');
                  if (!recipe.body) missing.push('Body');
                  if (missing.length > 0) {
                    console.log('Button disabled. Missing fields:', missing.join(', '));
                  } else {
                    console.log('All fields filled! Button should be enabled.');
                  }
                }}
                style={{
                  padding: '12px 24px',
                  borderRadius: '6px',
                  backgroundColor: (saving || !recipe.boardId || !recipe.statusColumnId || !recipe.statusValue || !recipe.aliasId || !recipe.emailColumnId || !recipe.subject || !recipe.body || (recipe.body && !recipe.body.trim())) ? '#ccc' : '#0073ea',
                  color: 'white',
                  border: 'none',
                  cursor: (saving || !recipe.boardId || !recipe.statusColumnId || !recipe.statusValue || !recipe.aliasId || !recipe.emailColumnId || !recipe.subject || !recipe.body || (recipe.body && !recipe.body.trim())) ? 'not-allowed' : 'pointer',
                  opacity: (saving || !recipe.boardId || !recipe.statusColumnId || !recipe.statusValue || !recipe.aliasId || !recipe.emailColumnId || !recipe.subject || !recipe.body || (recipe.body && !recipe.body.trim())) ? 0.6 : 1,
                  pointerEvents: 'auto' // Always allow clicks to see debug messages
                }}
              >
                {saving ? (
                  <>
                    <i className="fas fa-spinner fa-spin" style={{ marginRight: '8px' }} />
                    Creating...
                  </>
                ) : (
                  <>
                    <i className="fas fa-save" style={{ marginRight: '8px' }} />
                    Create Recipe
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  console.log('Clear button clicked');
                  setRecipe({
                    boardId: '',
                    statusColumnId: '',
                    statusValue: '',
                    aliasId: '',
                    emailColumnId: '',
                    subject: '',
                    body: ''
                  });
                  setSelectedBoardId('');
                  setBoardColumns([]);
                  setStatusColumns([]);
                  setStatusValues([]);
                  setError(null);
                  setSuccess(null);
                }}
                style={{
                  padding: '12px 24px',
                  borderRadius: '6px',
                  border: `1px solid ${fontCol}33`,
                  backgroundColor: 'transparent',
                  color: fontCol,
                  cursor: 'pointer',
                  pointerEvents: 'auto'
                }}
              >
                Clear
              </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RecipeConfigurator;

