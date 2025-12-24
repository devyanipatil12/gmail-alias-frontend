// services/emailService.js
// Add this file to your backend repository

const gmailService = require('./gmailService');
const templateProcessor = require('../utils/templateProcessor');

/**
 * Send verification email with 6-digit code to alias address
 */
exports.sendVerificationEmail = async (userId, aliasEmail, verificationCode, mondayToken = null) => {
  try {
    const gmail = await gmailService.getGmailClient(userId, mondayToken);
    
    // Get primary email address for From field
    const profile = await gmail.users.getProfile({ userId: 'me' });
    const fromEmail = profile.data.emailAddress;
    
    const subject = 'Verify alias for monday Gmail app';
    const body = `Hello,

You've requested to add ${aliasEmail} as a Gmail alias for the monday.com Gmail Alias app.

Your verification code is: ${verificationCode}

This code will expire in 15 minutes.

If you didn't request this, please ignore this email.

Best regards,
monday.com Gmail Alias App`;

    // Create email message
    const email = [
      `To: ${aliasEmail}`,
      `From: ${fromEmail}`,
      `Subject: ${subject}`,
      'Content-Type: text/plain; charset=utf-8',
      '',
      body
    ].join('\n');
    
    // Encode to base64url format
    const raw = Buffer.from(email)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    
    // Send email
    await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: raw
      }
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error sending verification email:', error);
    throw new Error(`Failed to send verification email: ${error.message}`);
  }
};

exports.sendEmail = async (userId, aliasId, to, subject, body, templateData = {}, mondayToken = null) => {
  try {
    // Get alias details to verify it's verified
    const aliasService = require('./aliasService');
    const aliases = await aliasService.getAliases(userId, mondayToken);
    const alias = aliases.find(a => a.id === aliasId);
    
    if (!alias) {
      throw new Error('Alias not found');
    }
    
    if (alias.status !== 'verified') {
      throw new Error('Alias is not verified. Please verify the alias before sending emails.');
    }
    
    const gmail = await gmailService.getGmailClient(userId, mondayToken);
    
    // Process template variables
    const processedSubject = templateProcessor.process(subject, templateData);
    const processedBody = templateProcessor.process(body, templateData);
    
    // Create email message with alias in From header
    const fromEmail = `${alias.displayName || alias.email} <${alias.email}>`;
    const message = createEmailMessage(to, processedSubject, processedBody, fromEmail);
    
    // Send email
    const response = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: message
      }
    });
    
    return {
      id: response.data.id,
      threadId: response.data.threadId
    };
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

function createEmailMessage(to, subject, body, fromEmail = null) {
  const emailLines = [
    `To: ${to}`,
    fromEmail ? `From: ${fromEmail}` : null,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    body
  ].filter(line => line !== null);
  
  const email = emailLines.join('\n');
  
  // Encode to base64url format
  return Buffer.from(email)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

// Helper to send email with alias in From header (used by integration webhook)
exports.sendEmailWithAlias = async (userId, aliasId, to, subject, body, templateData = {}, mondayToken = null) => {
  try {
    // Get alias details to verify it's verified
    const aliasService = require('./aliasService');
    const aliases = await aliasService.getAliases(userId, mondayToken);
    const alias = aliases.find(a => a.id === aliasId);
    
    if (!alias) {
      throw new Error('Alias not found');
    }
    
    if (alias.status !== 'verified') {
      throw new Error('Alias is not verified. Please verify the alias before sending emails.');
    }
    
    const gmail = await gmailService.getGmailClient(userId, mondayToken);
    
    // Process template variables
    const processedSubject = templateProcessor.process(subject, templateData);
    const processedBody = templateProcessor.process(body, templateData);
    
    // Create email message with alias in From header (plain text for MVP)
    const fromEmail = `${alias.displayName || alias.email} <${alias.email}>`;
    const email = [
      `To: ${to}`,
      `From: ${fromEmail}`,
      `Subject: ${processedSubject}`,
      'Content-Type: text/plain; charset=utf-8',
      '',
      processedBody
    ].join('\n');
    
    // Encode to base64url format
    const raw = Buffer.from(email)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    
    // Send email
    const response = await gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw: raw
      }
    });
    
    return {
      id: response.data.id,
      threadId: response.data.threadId
    };
  } catch (error) {
    console.error('Error sending email with alias:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

