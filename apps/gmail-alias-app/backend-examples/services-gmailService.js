// services/gmailService.js
// Add this file to your backend repository

const { google } = require('googleapis');
const crypto = require('crypto');
const { getStorageForUser } = require('../utils/mondayStorage');

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

const SCOPES = ['https://www.googleapis.com/auth/gmail.send'];

exports.getAuthUrl = (userId) => {
  const state = userId; // Use userId as state for callback
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    state: state,
    prompt: 'consent'
  });
};

exports.exchangeCodeForTokens = async (code) => {
  const { tokens } = await oauth2Client.getToken(code);
  return tokens;
};

exports.storeTokens = async (userId, tokens, mondayToken = null) => {
  // Encrypt tokens before storing
  const encrypted = encrypt(JSON.stringify(tokens));
  
  // Store in monday Storage API
  const storage = getStorageForUser(userId, mondayToken);
  const storageKey = `gmail_tokens_${userId}`;
  await storage.setItem(storageKey, {
    tokens: encrypted,
    email: tokens.email || null,
    updated_at: new Date().toISOString()
  });
};

exports.getTokens = async (userId, mondayToken = null) => {
  // Get from monday Storage API
  const storage = getStorageForUser(userId, mondayToken);
  const storageKey = `gmail_tokens_${userId}`;
  const stored = await storage.getItem(storageKey);
  
  if (!stored || !stored.tokens) {
    throw new Error('No tokens found for user');
  }
  
  // Decrypt tokens
  const decrypted = decrypt(stored.tokens);
  return JSON.parse(decrypted);
};

exports.getAuthStatus = async (userId, mondayToken = null) => {
  try {
    const tokens = await this.getTokens(userId, mondayToken);
    oauth2Client.setCredentials(tokens);
    
    // Test if tokens are valid by getting user info
    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
    const profile = await gmail.users.getProfile({ userId: 'me' });
    
    return {
      connected: true,
      email: profile.data.emailAddress
    };
  } catch (error) {
    return {
      connected: false,
      error: error.message
    };
  }
};

exports.revokeTokens = async (userId, mondayToken = null) => {
  try {
    const tokens = await this.getTokens(userId, mondayToken);
    oauth2Client.setCredentials(tokens);
    await oauth2Client.revokeCredentials();
    
    // Delete from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_tokens_${userId}`;
    await storage.deleteItem(storageKey);
  } catch (error) {
    console.error('Error revoking tokens:', error);
    throw error;
  }
};

exports.getGmailClient = async (userId, mondayToken = null) => {
  const tokens = await this.getTokens(userId, mondayToken);
  oauth2Client.setCredentials(tokens);
  
  // Refresh token if needed
  if (oauth2Client.isTokenExpiring()) {
    const { credentials } = await oauth2Client.refreshAccessToken();
    await this.storeTokens(userId, credentials, mondayToken);
    oauth2Client.setCredentials(credentials);
  }
  
  return google.gmail({ version: 'v1', auth: oauth2Client });
};

// Simple encryption (use proper encryption in production)
function encrypt(text) {
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.ENCRYPTION_KEY || 'default-key-32-characters-long!!', 'utf8');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decrypt(encrypted) {
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.ENCRYPTION_KEY || 'default-key-32-characters-long!!', 'utf8');
  const parts = encrypted.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const encryptedText = parts[1];
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

