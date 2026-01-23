// API Service for Gmail Alias Email Automation
// Use environment variable for backend URL, fallback to Heroku production URL
// For local development, create .env file with: REACT_APP_BACKEND_URL=http://localhost:3000
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'https://gmail-alias-automation-ac51ee01aa0f.herokuapp.com';

// Helper function to get monday token
const getMondayToken = async (monday) => {
  try {
    if (!monday) return null;
    
    // monday.com SDK automatically includes the token in API calls
    // We need to extract it from the SDK's internal state or context
    // The SDK stores the token internally when initialized in a monday.com app context
    
    // Try to get from context (monday.com apps provide token via context)
    try {
      const context = await monday.get('context');
      if (context?.data?.token) {
        return context.data.token;
      }
    } catch (e) {
      // Context might not have token directly
    }
    
    // Alternative: The SDK might store it in a private property
    // This is a fallback - the SDK should handle authentication automatically
    // when making API calls, but we need the token for backend calls
    
    // Check if SDK has token method (some versions do)
    if (typeof monday.getToken === 'function') {
      return monday.getToken();
    }
    
    // Last resort: Try to get from storage (if app stores it)
    const token = sessionStorage.getItem('monday_token') || 
                  localStorage.getItem('monday_token') ||
                  null;
    
    return token;
  } catch (error) {
    console.warn('Could not get monday token:', error);
    return null;
  }
};

// Helper function to create headers with monday token
const createHeaders = async (monday, additionalHeaders = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...additionalHeaders
  };
  
  if (monday) {
    const token = await getMondayToken(monday);
    if (token) {
      headers['x-monday-token'] = token;
    }
  }
  
  return headers;
};

// Helper function to handle API responses
const handleResponse = async (response) => {
  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch (e) {
      // If response is not JSON, create a generic error
      errorData = { error: `HTTP error! status: ${response.status}` };
    }
    throw new Error(errorData.error || errorData.message || `HTTP error! status: ${response.status}`);
  }
  return response.json();
};

// Gmail OAuth APIs
export const checkGmailAuth = async (userId, monday = null) => {
  try {
    if (!userId) {
      return { connected: false, error: 'User ID not available' };
    }
    
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/auth/status/${userId}`, {
      headers,
      method: 'GET'
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error checking Gmail auth:', error);
    // Return a friendly response instead of throwing
    // "No tokens found" is a normal state before first connection
    if (error.message && error.message.includes('No tokens found')) {
      return { connected: false, error: 'No tokens found' };
    }
    // For network errors, return a connected: false state
    if (error.message && (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))) {
      console.warn('Network error checking auth status - this is normal if backend is unreachable');
      return { connected: false, error: 'Unable to check connection status' };
    }
    throw error;
  }
};

export const initiateGmailAuth = async (userId, monday = null) => {
  try {
    // Get auth URL from backend
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/auth/google/start?userId=${encodeURIComponent(userId)}`, {
      headers
    });
    const data = await handleResponse(response);
    
    // Open OAuth popup
    const popup = window.open(data.authUrl, 'Gmail OAuth', 'width=600,height=700');
    
    if (!popup) {
      throw new Error('Popup blocked. Please allow popups for this site.');
    }
    
    return new Promise((resolve, reject) => {
      let resolved = false;
      
      const messageHandler = (event) => {
        // Accept messages from any origin for OAuth callback
        if (event.data && event.data.type === 'GMAIL_AUTH_SUCCESS') {
          resolved = true;
          window.removeEventListener('message', messageHandler);
          clearInterval(checkClosed);
          clearInterval(pollInterval);
          console.log('OAuth success message received');
          resolve(event.data);
        } else if (event.data && event.data.type === 'GMAIL_AUTH_ERROR') {
          resolved = true;
          window.removeEventListener('message', messageHandler);
          clearInterval(checkClosed);
          clearInterval(pollInterval);
          console.error('OAuth error message received:', event.data.error);
          reject(new Error(event.data.error || 'Authentication failed'));
        }
      };
      
      window.addEventListener('message', messageHandler);
      
      // Poll for auth status as fallback (in case message doesn't work)
      let pollCount = 0;
      const maxPolls = 30; // 30 seconds
      const pollInterval = setInterval(async () => {
        if (resolved) {
          clearInterval(pollInterval);
          return;
        }
        
        pollCount++;
        if (pollCount >= maxPolls) {
          clearInterval(pollInterval);
          window.removeEventListener('message', messageHandler);
          if (!resolved) {
            reject(new Error('Authentication timeout. Please try again.'));
          }
          return;
        }
        
        // Check if popup is closed and auth might be complete
        if (popup.closed && pollCount > 5) {
          try {
            const status = await checkGmailAuth(userId, monday);
            if (status.connected) {
              resolved = true;
              clearInterval(pollInterval);
              window.removeEventListener('message', messageHandler);
              console.log('Auth verified via polling');
              resolve({ userId, connected: true });
            }
          } catch (e) {
            // Not connected yet, continue polling
          }
        }
      }, 1000);
      
      // Check if popup was closed manually
      const checkClosed = setInterval(() => {
        if (popup.closed && !resolved) {
          clearInterval(checkClosed);
          clearInterval(pollInterval);
          window.removeEventListener('message', messageHandler);
          // Give it a moment, then check auth status
          setTimeout(async () => {
            if (!resolved) {
              try {
                const status = await checkGmailAuth(userId, monday);
                if (status.connected) {
                  resolved = true;
                  resolve({ userId, connected: true });
                } else {
                  reject(new Error('Authentication popup was closed before completion'));
                }
              } catch (e) {
                reject(new Error('Authentication popup was closed before completion'));
              }
            }
          }, 2000);
        }
      }, 500);
    });
  } catch (error) {
    console.error('Error initiating Gmail auth:', error);
    throw error;
  }
};

export const revokeGmailAuth = async (userId, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/auth/revoke/${userId}`, {
      method: 'POST',
      headers
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error revoking Gmail auth:', error);
    throw error;
  }
};

// Alias Management APIs
export const getAliases = async (userId, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/aliases/${userId}`, {
      headers
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error fetching aliases:', error);
    throw error;
  }
};

export const addAlias = async (userId, aliasData, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/aliases`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId, ...aliasData }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error adding alias:', error);
    throw error;
  }
};

export const verifyAlias = async (userId, aliasId, code, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/aliases/${aliasId}/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId, code }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error verifying alias:', error);
    throw error;
  }
};

export const resendVerification = async (userId, aliasId, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/aliases/${aliasId}/resend-verification`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error resending verification:', error);
    throw error;
  }
};

// Test email API
export const sendTestEmail = async (userId, aliasId, to, subject, body, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/send-email`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId, aliasId, to, subject, body }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error sending test email:', error);
    throw error;
  }
};

export const deleteAlias = async (userId, aliasId, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/aliases/${aliasId}`, {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ userId }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error deleting alias:', error);
    throw error;
  }
};

// Recipe Management APIs
export const getRecipes = async (userId, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/recipes/${userId}`, {
      headers
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error fetching recipes:', error);
    throw error;
  }
};

export const createRecipe = async (userId, recipeData, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/recipes`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ userId, ...recipeData }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error creating recipe:', error);
    throw error;
  }
};

export const updateRecipe = async (userId, recipeId, recipeData, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/recipes/${recipeId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ userId, ...recipeData }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error updating recipe:', error);
    throw error;
  }
};

export const deleteRecipe = async (userId, recipeId, monday = null) => {
  try {
    const headers = await createHeaders(monday);
    const response = await fetch(`${BACKEND_URL}/gmail-alias/recipes/${recipeId}`, {
      method: 'DELETE',
      headers,
      body: JSON.stringify({ userId }),
    });
    return await handleResponse(response);
  } catch (error) {
    console.error('Error deleting recipe:', error);
    throw error;
  }
};

// Monday.com API helpers (using monday SDK)
export const getBoards = async (monday) => {
  try {
    const query = `query {
      boards {
        id
        name
        columns {
          id
          title
          type
        }
      }
    }`;
    
    const response = await monday.api(query);
    return response.data.boards;
  } catch (error) {
    console.error('Error fetching boards:', error);
    throw error;
  }
};

export const getBoardDetails = async (monday, boardId) => {
  try {
    const query = `query {
      boards(ids: [${boardId}]) {
        id
        name
        columns {
          id
          title
          type
          settings_str
        }
      }
    }`;
    
    const response = await monday.api(query);
    return response.data.boards[0];
  } catch (error) {
    console.error('Error fetching board details:', error);
    throw error;
  }
};

