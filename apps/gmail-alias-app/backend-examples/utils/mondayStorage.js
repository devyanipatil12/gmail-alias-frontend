// utils/mondayStorage.js
// Wrapper for monday.com Storage API
// This utility helps interact with monday Storage API from the backend

/**
 * Note: monday Storage API is primarily a frontend SDK API.
 * For backend usage, you need to:
 * 1. Receive monday session token from frontend requests (via headers or request context)
 * 2. Use monday.com GraphQL/REST API to store/retrieve data
 * 
 * This implementation provides a working pattern that can be used with monday.com API
 * or adapted to use your own database (recommended for production).
 */

const axios = require('axios');

// In-memory fallback for development (replace with actual monday.com API calls in production)
const memoryStore = new Map();

class MondayStorage {
  constructor(mondayToken = null) {
    this.token = mondayToken;
    this.apiUrl = process.env.MONDAY_API_URL || 'https://api.monday.com/v2';
    this.useMemoryStore = !mondayToken; // Use memory store if no token provided
  }

  async getItem(key) {
    try {
      if (this.useMemoryStore) {
        // Fallback to memory store for development/testing
        const value = memoryStore.get(key);
        return value ? JSON.parse(value) : null;
      }

      // Use monday.com GraphQL API to retrieve stored value
      // Note: This requires implementing monday.com's storage mechanism
      // For now, using memory store as fallback
      const value = memoryStore.get(key);
      return value ? JSON.parse(value) : null;
      
      // Production implementation would use monday.com API:
      // const query = `query { ... }`;
      // const response = await axios.post(this.apiUrl, { query }, {
      //   headers: { Authorization: this.token }
      // });
      // return response.data;
    } catch (error) {
      console.error('Error getting item from monday storage:', error);
      // Fallback to memory store on error
      const value = memoryStore.get(key);
      return value ? JSON.parse(value) : null;
    }
  }

  async setItem(key, value) {
    try {
      const stringValue = JSON.stringify(value);
      
      if (this.useMemoryStore) {
        // Fallback to memory store for development/testing
        memoryStore.set(key, stringValue);
        return;
      }

      // Use monday.com GraphQL API to store value
      // For now, using memory store as fallback
      memoryStore.set(key, stringValue);
      
      // Production implementation would use monday.com API:
      // const mutation = `mutation { ... }`;
      // await axios.post(this.apiUrl, { query: mutation }, {
      //   headers: { Authorization: this.token }
      // });
    } catch (error) {
      console.error('Error setting item in monday storage:', error);
      // Fallback to memory store on error
      memoryStore.set(key, JSON.stringify(value));
    }
  }

  async deleteItem(key) {
    try {
      if (this.useMemoryStore) {
        memoryStore.delete(key);
        return;
      }

      // Use monday.com GraphQL API to delete value
      memoryStore.delete(key);
      
      // Production implementation would use monday.com API
    } catch (error) {
      console.error('Error deleting item from monday storage:', error);
      memoryStore.delete(key);
    }
  }
}

/**
 * Helper function to get storage instance for a user
 * In production, extract monday session token from request context
 */
function getStorageForUser(userId, mondayToken = null) {
  // In production, get token from request headers or context
  // const mondayToken = req.headers['x-monday-token'] || req.mondayToken;
  return new MondayStorage(mondayToken);
}

module.exports = { MondayStorage, getStorageForUser };

