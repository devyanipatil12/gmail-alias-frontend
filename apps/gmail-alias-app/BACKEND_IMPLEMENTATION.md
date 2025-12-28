# Backend Implementation Guide

This document provides the backend implementation code that needs to be added to the existing Node.js/Express backend repository (https://github.com/seizedeveloper/monday-apps-backend).

## Overview

The backend needs to be extended with new routes, controllers, and services for:
1. Gmail OAuth authentication
2. Alias management with 6-digit verification codes
3. Email sending with alias support
4. Recipe management
5. Integration webhook handler for status changes

## File Structure

Add these files to your backend repository:

```
backend/
├── routes/
│   └── gmailAliasRoutes.js          # New route file
├── controllers/
│   └── gmailAliasController.js       # New controller
├── services/
│   ├── gmailService.js              # Gmail API wrapper
│   ├── aliasService.js              # Alias management with verification
│   ├── emailService.js              # Email sending
│   ├── recipeService.js             # Recipe management
│   └── integrationHandler.js      # Integration webhook handler
└── utils/
    ├── templateProcessor.js         # Template variable replacement
    └── mondayStorage.js             # monday Storage API wrapper (optional)
```

## Dependencies

Add to `package.json`:

```json
{
  "dependencies": {
    "googleapis": "^126.0.0",
    "crypto": "^1.0.1"
  }
}
```

## Environment Variables

Add to `.env`:

```
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=https://your-backend-url.herokuapp.com/gmail-alias/auth/google/callback
MONDAY_SIGNING_SECRET=your-monday-signing-secret
ENCRYPTION_KEY=your-32-character-encryption-key
```

## Implementation Files

See the example files in the `backend-examples/` directory for complete implementation code.

## Integration Steps

1. Install dependencies: `npm install googleapis`
2. Add environment variables
3. Copy the route, controller, and service files
4. Register routes in your main server file:
   ```javascript
   const gmailAliasRoutes = require('./routes/gmailAliasRoutes');
   app.use('/gmail-alias', gmailAliasRoutes);
   ```
5. Update webhook handler to process status changes
6. Deploy to Heroku

## Testing

Test each endpoint:
- OAuth flow: `/gmail-alias/auth/google/start?userId=123`
- Alias management: `/gmail-alias/aliases`
- Alias verification: `POST /gmail-alias/aliases/{aliasId}/verify` with `{ userId, code }`
- Recipe CRUD: `/gmail-alias/recipes`
- Test email: `POST /gmail-alias/send-email`
- Integration webhook: `POST /gmail-alias/integration/handler`

## Key Implementation Notes

### Alias Verification Flow
1. When `POST /aliases` is called, a 6-digit code is generated and sent via email
2. User enters code in frontend verification modal
3. `POST /aliases/{aliasId}/verify` validates code and marks alias as verified
4. Codes expire after 15 minutes

### Integration Webhook Handler
- Endpoint: `POST /gmail-alias/integration/handler`
- Verifies webhook signature using `MONDAY_SIGNING_SECRET`
- Processes `change_column_value` events for status columns
- Matches recipes by board, column, and status value
- Sends emails using verified aliases
- Supports template variable replacement

