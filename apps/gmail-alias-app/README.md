# Gmail Alias Email Automation - Complete Documentation

A monday.com app that enables users to send automated emails from their Gmail aliases when board statuses change.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Setup Instructions](#setup-instructions)
- [Development Guide](#development-guide)
- [API Documentation](#api-documentation)
- [User Guide](#user-guide)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Limitations (MVP)](#limitations-mvp)

## 🎯 Overview

This app solves the problem of sending automated emails from Gmail aliases (instead of only the primary Gmail address) when monday.com board statuses change. Users can:

1. Connect their Gmail account via OAuth (gmail.send scope only)
2. Register and verify Gmail aliases with 6-digit verification codes
3. Configure integration recipes: "When status changes to X → send email via Gmail alias Y"
4. Automatically send emails when status changes occur

**Important**: The backend is implemented by extending the existing Node.js/Express webhook project for monday.com apps, not as a new service.

## ✨ Features

### Core Features
- 🔐 **Gmail OAuth Integration**: Secure OAuth flow with gmail.send scope only
- 📧 **Alias Management**: 
  - Create aliases with automatic verification email
  - Verify aliases with 6-digit codes
  - Delete aliases
- ⚙️ **Integration Recipes**: Configure automation rules
- 💾 **monday Storage**: All configuration stored securely using monday Storage API
- 🎨 **Theme Support**: Automatically adapts to monday.com dark/light themes
- 🧪 **Test/Debug UI**: Send test emails to verify configuration

### Security Features
- Token encryption using environment variable key
- Webhook signature verification (HMAC)
- Secure token storage via monday Storage API
- OAuth state validation

## 🏗️ Architecture

```
┌─────────────────┐
│  Frontend       │
│  (React)        │
│  - Gmail Auth   │
│  - Alias Mgmt   │
│  - Recipes      │
└────────┬────────┘
         │
         │ HTTP/REST API
         │
┌────────▼────────┐
│  Backend        │
│  (Node/Express) │
│  - OAuth        │
│  - Alias API    │
│  - Webhook      │
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
┌───▼───┐ ┌──▼──────┐
│ Gmail │ │ monday  │
│ API   │ │ GraphQL │
└───────┘ └─────────┘
```

### Data Flow

1. **OAuth Flow**: Frontend → Backend → Google OAuth → Backend → Frontend
2. **Alias Creation**: Frontend → Backend → Gmail API (send verification) → monday Storage
3. **Recipe Execution**: monday.com → Webhook → Backend → Gmail API → Email sent

## 🛠️ Tech Stack

### Frontend
- **React 18**: UI framework
- **monday-sdk-js**: monday.com SDK for context and storage
- **Custom CSS**: Styling (can be refactored to vibe-ui if needed)

### Backend
- **Node.js**: Runtime
- **Express**: Web framework
- **googleapis**: Gmail API client
- **monday.com GraphQL API**: For fetching board/item data
- **monday Storage API**: For persistent storage

### APIs
- **Gmail API**: Email sending (gmail.send scope)
- **monday.com GraphQL API**: Board/item data
- **monday.com Storage API**: Configuration storage

## 📦 Setup Instructions

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- A monday.com account with board admin access
- A Gmail account
- Google Cloud Console project with OAuth credentials
- Backend deployed (see backend setup)

### Frontend Setup

1. **Navigate to app directory**:
   ```bash
   cd apps/gmail-alias-app
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Create `.env` file:
   ```env
   REACT_APP_BACKEND_URL=http://localhost:3000
   ```
   For production, use your deployed backend URL.

4. **Start development server**:
   ```bash
   npm start
   ```
   App opens at `http://localhost:3002`

### Backend Setup

See `monday-apps-backend/README.md` and `monday-apps-backend/SETUP_INSTRUCTIONS.md` for complete backend setup.

**Required Environment Variables**:
```env
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/gmail-alias/auth/google/callback
MONDAY_SIGNING_SECRET=your_monday_signing_secret
MONDAY_API_URL=https://api.monday.com/v2
ENCRYPTION_KEY=your_32_character_encryption_key
```

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Gmail API
4. Create OAuth 2.0 credentials:
   - Application type: Web application
   - Authorized redirect URIs: `http://localhost:3000/gmail-alias/auth/google/callback` (dev) and your production URL
5. Copy Client ID and Client Secret to backend `.env`

### monday.com App Setup

1. Create a new app in monday.com
2. Get the Signing Secret from app settings
3. Add to backend `.env` as `MONDAY_SIGNING_SECRET`
4. Configure webhook URL: `https://your-backend-url/gmail-alias/integration/handler`

## 💻 Development Guide

### Project Structure

```
gmail-alias-app/
├── src/
│   ├── components/
│   │   ├── GmailAuthSection.js    # Gmail connection UI
│   │   ├── AliasManager.js        # Alias management UI
│   │   ├── RecipeList.js          # Recipe list display
│   │   ├── RecipeConfigurator.js  # Recipe creation form
│   │   └── TestEmailSection.js   # Test email UI
│   ├── services/
│   │   └── api.js                 # API service layer
│   ├── App.js                     # Main app component
│   └── index.js                   # Entry point
├── package.json
└── README.md
```

### Key Components

#### GmailAuthSection
- Handles Gmail OAuth connection
- Shows connection status
- Manages token refresh

#### AliasManager
- Lists all aliases
- Create new aliases
- Verify aliases with 6-digit codes
- Delete aliases

#### RecipeConfigurator
- Form for creating integration recipes
- Validates required fields
- Supports template variables

#### TestEmailSection
- Send test emails
- Verify alias configuration

### Adding New Features

1. **New Component**: Create in `src/components/`
2. **New API Endpoint**: Add to `src/services/api.js`
3. **Backend Route**: Add to `monday-apps-backend/routes/gmailAliasRoutes.js`
4. **Backend Controller**: Add to `monday-apps-backend/controllers/gmailAliasController.js`

### Testing

```bash
# Run tests
npm test

# Test email sending
# Use the "Tests / Debug" tab in the app
```

## 📡 API Documentation

### Frontend API Service

All API calls are in `src/services/api.js`:

- `checkGmailAuth(userId, monday)` - Check connection status
- `initiateGmailAuth(userId, monday)` - Start OAuth flow
- `revokeGmailAuth(userId, monday)` - Disconnect Gmail
- `getAliases(userId, monday)` - Get all aliases
- `addAlias(userId, aliasData, monday)` - Create alias
- `verifyAlias(userId, aliasId, code, monday)` - Verify alias
- `deleteAlias(userId, aliasId, monday)` - Delete alias
- `getRecipes(userId, monday)` - Get all recipes
- `createRecipe(userId, recipeData, monday)` - Create recipe
- `sendTestEmail(userId, aliasId, to, subject, body, monday)` - Send test email

### Backend API Endpoints

Base URL: `/gmail-alias`

#### Authentication
- `GET /auth/google/start?userId=xxx` - Get OAuth URL
- `GET /auth/google/callback?code=xxx&state=xxx` - OAuth callback
- `GET /auth/status/:userId` - Check connection status
- `POST /auth/revoke/:userId` - Revoke tokens

#### Aliases
- `GET /aliases/:userId` - List aliases
- `POST /aliases` - Create alias (auto-sends verification email)
- `POST /aliases/:aliasId/verify` - Verify alias with code
- `DELETE /aliases/:aliasId` - Delete alias

#### Recipes
- `GET /recipes/:userId` - List recipes
- `POST /recipes` - Create recipe
- `PUT /recipes/:recipeId` - Update recipe
- `DELETE /recipes/:recipeId` - Delete recipe

#### Testing
- `POST /send-email` - Send test email

#### Integration
- `POST /integration/handler` - Webhook handler for monday.com

## 👤 User Guide

### First-Time Setup

1. **Connect Gmail**:
   - Go to "Gmail Connection" tab
   - Click "Connect Gmail Account"
   - Sign in with Google and authorize
   - Wait for "Connected to Gmail" confirmation

2. **Add Aliases**:
   - Go to "Aliases" tab
   - Click "Add New Alias"
   - Enter alias email (must exist in Gmail "Send mail as")
   - Click "Create"
   - Check your email for 6-digit verification code
   - Enter code in verification modal
   - Alias status changes to "Verified"

3. **Create Recipes**:
   - Go to "Integration Recipes" tab
   - Fill in recipe form:
     - Board ID (or select from dropdown)
     - Status Column ID
     - Status Value (e.g., "Done")
     - Select verified alias
     - Email Column ID
     - Subject (use `{{item_name}}`, `{{status}}`, etc.)
     - Body (use template variables)
   - Click "Create Recipe"

4. **Test Configuration**:
   - Go to "Tests / Debug" tab
   - Select alias
   - Enter recipient email
   - Enter subject and body
   - Click "Send Test Email"
   - Verify email received

### Template Variables

Use these in email subject and body:

- `{{item_name}}` - Item name
- `{{status}}` - New status value
- `{{board_name}}` - Board name
- `{{user_name}}` - User who changed status
- `{{column_id}}` - Value from any column (replace `column_id` with actual column ID)

**Example**:
```
Subject: Task Completed: {{item_name}}

Body:
Hello,

The task "{{item_name}}" has been updated to "{{status}}" on the {{board_name}} board.

Best regards,
Your Team
```

### Integration Recipe Configuration

When configuring a recipe:

1. **Board**: Select the monday.com board to monitor
2. **Status Column**: Choose which status column to watch
3. **Status Value**: Select the specific status that triggers email
4. **Alias**: Choose which verified Gmail alias to send from
5. **Email Column**: Select the column containing recipient email addresses
6. **Subject**: Email subject line (supports template variables)
7. **Body**: Email body text (supports template variables)

### Troubleshooting

**Gmail Connection Issues**:
- Check browser console for errors
- Verify backend is running
- Check OAuth redirect URI matches Google Console settings
- Try disconnecting and reconnecting

**Alias Verification Issues**:
- Check spam folder for verification email
- Verify code hasn't expired (15 minutes)
- Try creating alias again
- Check backend logs for errors

**Email Not Sending**:
- Verify alias is "Verified" status
- Check recipient email column has valid email
- Verify Gmail tokens are valid (reconnect if needed)
- Check backend logs for Gmail API errors

## 🚀 Deployment

### Frontend Deployment

1. **Build for production**:
   ```bash
   npm run build
   ```

2. **Create deployment package**:
   ```bash
   npm run pack
   ```
   This creates `build.zip`

3. **Upload to monday.com**:
   - Go to monday.com app management
   - Upload `build.zip`
   - Configure OAuth redirect URLs

### Backend Deployment

See `monday-apps-backend/DEPLOYMENT.md` for detailed instructions.

**Key Points**:
- Set all environment variables in production
- Update `GOOGLE_REDIRECT_URI` to production URL
- Configure webhook URL in monday.com app settings
- Enable HTTPS for production

### Environment Variables (Production)

```env
GOOGLE_CLIENT_ID=production_client_id
GOOGLE_CLIENT_SECRET=production_client_secret
GOOGLE_REDIRECT_URI=https://your-backend.com/gmail-alias/auth/google/callback
MONDAY_SIGNING_SECRET=production_signing_secret
MONDAY_API_URL=https://api.monday.com/v2
ENCRYPTION_KEY=production_32_char_key
NODE_ENV=production
```

## 🐛 Troubleshooting

### Common Issues

#### "Failed to load boards"
- **Cause**: Running in standalone mode (not in monday.com context)
- **Solution**: Enter board ID manually, or run app inside monday.com

#### "No tokens found for user"
- **Cause**: Gmail not connected or tokens expired
- **Solution**: Reconnect Gmail account

#### "Alias verification failed"
- **Cause**: Code expired or incorrect
- **Solution**: Create alias again to get new code

#### "Failed to send email"
- **Cause**: Alias not verified or tokens invalid
- **Solution**: Verify alias or reconnect Gmail

### Debug Mode

1. Open browser console (F12)
2. Check for error messages
3. Look for API call logs
4. Check backend terminal for server logs

### Getting Help

1. Check browser console for errors
2. Check backend logs
3. Verify environment variables
4. Test API endpoints directly
5. Check monday.com app logs

## ⚠️ Limitations (MVP)

### Current Limitations

1. **Gmail Only**: Outlook/other email providers not supported
2. **Manual Alias Setup**: Aliases must already exist in Gmail "Send mail as" settings
3. **No Auto-Discovery**: Cannot automatically discover Gmail aliases
4. **Plain Text Only**: HTML emails not supported in MVP
5. **Template Variables**: Limited to basic variables (can be extended)
6. **Single Recipient**: One email per status change (no CC/BCC)
7. **No Attachments**: File attachments not supported

### Future Enhancements

- Support for multiple email providers
- HTML email support
- Attachment support
- CC/BCC support
- Auto-discovery of Gmail aliases
- More template variables
- Email scheduling
- Email templates library

## 📝 Notes

### Template Variable Format

The app uses `{{variable}}` format (double curly braces), not `${variable}` format. This is standard for email templates and prevents conflicts with JavaScript template literals.

### Storage Implementation

- **Development**: Uses in-memory storage (data lost on restart)
- **Production**: Uses monday.com Storage API (persistent)

See `monday-apps-backend/utils/mondayStorage.js` for implementation details.

### OAuth Scope

The app only requests `gmail.send` scope. This means:
- ✅ Can send emails
- ❌ Cannot read emails
- ❌ Cannot access contacts
- ❌ Cannot modify account settings

This is by design for security and privacy.

## 📄 License

[Add your license information here]

## 🤝 Contributing

[Add contribution guidelines if applicable]

## 📞 Support

For issues or questions:
1. Check this documentation
2. Review troubleshooting section
3. Check browser/backend logs
4. Contact development team

---

**Last Updated**: December 2025
**Version**: 1.0.0 (MVP)
