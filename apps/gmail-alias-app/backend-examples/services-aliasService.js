// services/aliasService.js
// Add this file to your backend repository

const gmailService = require('./gmailService');
const emailService = require('./emailService');
const crypto = require('crypto');
const { getStorageForUser } = require('../utils/mondayStorage');

/**
 * Generate a random 6-digit verification code
 */
function generateVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * Create a new alias entry and send verification email
 * Assumes alias already exists in Gmail "Send mail as" settings
 */
exports.createAlias = async (userId, email, displayName, mondayToken = null) => {
  try {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      throw new Error('Invalid email address format');
    }

    // Generate 6-digit verification code
    const verificationCode = generateVerificationCode();
    const codeExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

    // Create alias object
    const alias = {
      id: `alias_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      email: email.trim().toLowerCase(),
      displayName: (displayName || email).trim(),
      status: 'pending',
      verificationCode: verificationCode,
      verificationCodeExpiry: codeExpiry.toISOString(),
      created_at: new Date().toISOString(),
      verified_at: null
    };

    // Store alias in monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_aliases_${userId}`;
    const existingAliases = await storage.getItem(storageKey) || { aliases: [] };
    const userAliases = existingAliases.aliases || [];
    userAliases.push(alias);
    await storage.setItem(storageKey, { aliases: userAliases });

    // Immediately send verification email
    try {
      await emailService.sendVerificationEmail(userId, email, verificationCode);
    } catch (emailError) {
      console.error('Error sending verification email:', emailError);
      // Remove alias if email sending fails
      const updatedAliases = userAliases.filter(a => a.id !== alias.id);
      await storage.setItem(storageKey, { aliases: updatedAliases });
      throw new Error(`Failed to send verification email: ${emailError.message}`);
    }

    // Return alias without sensitive code (for security)
    const { verificationCode: _, verificationCodeExpiry: __, ...aliasResponse } = alias;
    return aliasResponse;
  } catch (error) {
    console.error('Error creating alias:', error);
    throw new Error(`Failed to create alias: ${error.message}`);
  }
};

exports.getAliases = async (userId, mondayToken = null) => {
  try {
    // Get aliases from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_aliases_${userId}`;
    const stored = await storage.getItem(storageKey);
    let aliases = stored?.aliases || [];
    
    // Remove sensitive data (verification codes) before returning
    aliases = aliases.map(alias => {
      const { verificationCode, verificationCodeExpiry, ...safeAlias } = alias;
      
      // Check if verification code has expired
      if (alias.status === 'pending' && verificationCodeExpiry) {
        const expiryDate = new Date(verificationCodeExpiry);
        if (new Date() > expiryDate) {
          // Code expired, but keep alias in pending state
          // User can request a new code by re-adding the alias
        }
      }
      
      return safeAlias;
    });
    
    return aliases;
  } catch (error) {
    console.error('Error getting aliases:', error);
    throw new Error(`Failed to get aliases: ${error.message}`);
  }
};

exports.verifyAlias = async (userId, aliasId, code, mondayToken = null) => {
  try {
    if (!code || code.length !== 6 || !/^\d+$/.test(code)) {
      throw new Error('Invalid verification code. Please enter a 6-digit number.');
    }

    // Get aliases from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_aliases_${userId}`;
    const stored = await storage.getItem(storageKey);
    const userAliases = stored?.aliases || [];
    const aliasIndex = userAliases.findIndex(a => a.id === aliasId);
    
    if (aliasIndex === -1) {
      throw new Error('Alias not found');
    }

    const alias = userAliases[aliasIndex];

    // Check if alias is already verified
    if (alias.status === 'verified') {
      return {
        verified: true,
        message: 'Alias is already verified'
      };
    }

    // Check if verification code exists
    if (!alias.verificationCode) {
      throw new Error('No verification code found. Please add the alias again to receive a new code.');
    }

    // Check if code has expired
    if (alias.verificationCodeExpiry) {
      const expiryDate = new Date(alias.verificationCodeExpiry);
      if (new Date() > expiryDate) {
        throw new Error('Verification code has expired. Please add the alias again to receive a new code.');
      }
    }

    // Verify the code matches
    if (alias.verificationCode !== code) {
      throw new Error('Incorrect verification code. Please check your email and try again.');
    }

    // Code is valid - mark alias as verified
    userAliases[aliasIndex] = {
      ...alias,
      status: 'verified',
      verified_at: new Date().toISOString(),
      verificationCode: undefined, // Remove code after verification
      verificationCodeExpiry: undefined
    };

    // Update in monday Storage API
    await storage.setItem(storageKey, { aliases: userAliases });

    return {
      verified: true,
      message: 'Alias verified successfully'
    };
  } catch (error) {
    console.error('Error verifying alias:', error);
    throw error; // Re-throw to preserve error message
  }
};

exports.deleteAlias = async (userId, aliasId, mondayToken = null) => {
  try {
    // Get aliases from monday Storage API
    const storage = getStorageForUser(userId, mondayToken);
    const storageKey = `gmail_aliases_${userId}`;
    const stored = await storage.getItem(storageKey);
    const userAliases = stored?.aliases || [];
    const filtered = userAliases.filter(a => a.id !== aliasId);
    
    if (filtered.length === userAliases.length) {
      throw new Error('Alias not found');
    }
    
    // Update in monday Storage API
    await storage.setItem(storageKey, { aliases: filtered });
    
    // Note: We don't delete from Gmail "Send mail as" settings
    // The user manages that in their Gmail settings
    // We only remove our tracking of the alias
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting alias:', error);
    throw new Error(`Failed to delete alias: ${error.message}`);
  }
};

