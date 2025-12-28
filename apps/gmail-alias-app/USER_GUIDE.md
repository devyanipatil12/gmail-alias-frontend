# Gmail Alias Email Automation - User Guide

## 📖 How to Use This App

This guide will help you set up and use the Gmail Alias Email Automation app in monday.com.

## 🚀 Getting Started

### Step 1: Connect Your Gmail Account

1. Open the app in monday.com
2. Go to the **"Gmail Connection"** tab
3. Click **"Connect Gmail Account"**
4. Sign in with your Google account
5. Click **"Allow"** to grant permission
6. Wait for the "Connected to Gmail" confirmation

**What you'll see:**
- ✅ Green checkmark when connected
- Your Gmail email address displayed
- "Disconnect Gmail" button (if you need to reconnect later)

**Important**: The app only requests permission to send emails on your behalf. It cannot read your emails or access your contacts.

---

### Step 2: Add and Verify Gmail Aliases

**Before you start**: Make sure your Gmail aliases are already set up in Gmail's "Send mail as" settings.

1. Go to the **"Aliases"** tab
2. Click **"+ Add New Alias"**
3. Enter your alias email address (e.g., `yourname+support@gmail.com`)
4. Enter a display name (optional, e.g., "Support Team")
5. Click **"Create"**

**What happens next:**
- A verification email is automatically sent to your alias
- The email contains a 6-digit verification code
- Check your inbox (and spam folder) for the email

**To verify your alias:**
1. Find the alias in the list (status will show "Pending verification")
2. Click the **"Verify"** button
3. Enter the 6-digit code from the email
4. Click **"Verify"**
5. Status changes to "Verified" ✅

**Note**: Verification codes expire after 15 minutes. If expired, create the alias again to get a new code.

---

### Step 3: Create an Integration Recipe

Integration recipes tell the app when to send emails automatically.

1. Go to the **"Integration Recipes"** tab
2. Fill in the recipe form:

   **Board**: 
   - Enter your monday.com board ID
   - Or select from dropdown (if available)
   - To find board ID: Open your board → Check URL (e.g., `/boards/1234567890`)

   **Status Column**: 
   - Enter the status column ID (e.g., `status`, `status4`)
   - Or select from dropdown (if available)

   **When Status Changes To**: 
   - Enter the status value that triggers the email (e.g., "Done", "In Progress")
   - Or select from dropdown (if available)

   **Send Email From (Alias)**: 
   - Select a verified alias from the dropdown
   - Only verified aliases are shown

   **Recipient Email Column**: 
   - Enter the column ID containing email addresses (e.g., `email`, `text8`)
   - Or select from dropdown (if available)

   **Email Subject**: 
   - Enter the email subject
   - You can use template variables: `{{item_name}}`, `{{status}}`, `{{board_name}}`

   **Email Body**: 
   - Enter the email body text
   - You can use template variables: `{{item_name}}`, `{{status}}`, `{{board_name}}`, `{{user_name}}`

3. Click **"Create Recipe"**
4. You'll see a success message ✅
5. Your recipe appears in the list above

**Example Recipe**:
- **Board**: `1234567890`
- **Status Column**: `status`
- **Status Value**: `Done`
- **Alias**: `yourname+support@gmail.com`
- **Email Column**: `email`
- **Subject**: `Task Completed: {{item_name}}`
- **Body**: `The task "{{item_name}}" has been completed on {{board_name}} board.`

---

### Step 4: Test Your Configuration

Before relying on automation, test that everything works:

1. Go to the **"Tests / Debug"** tab
2. Select a verified alias from the dropdown
3. Enter a test recipient email (your own email works)
4. Enter a test subject
5. Enter a test body
6. Click **"Send Test Email"**
7. Check your inbox for the email

**If the email arrives**: Your configuration is working! ✅

**If the email doesn't arrive**: 
- Check spam folder
- Verify alias is "Verified" status
- Check browser console for errors (F12)
- Try reconnecting Gmail

---

## 📧 Template Variables

Use these variables in your email subject and body to include dynamic content:

| Variable | Description | Example |
|----------|-------------|---------|
| `{{item_name}}` | Name of the monday.com item | "Complete website design" |
| `{{status}}` | New status value | "Done", "In Progress" |
| `{{board_name}}` | Name of the board | "Project Management" |
| `{{user_name}}` | Name of user who changed status | "John Doe" |
| `{{column_id}}` | Value from any column | Replace `column_id` with actual column ID |

**Example Email**:
```
Subject: Task Updated: {{item_name}}

Body:
Hello,

The task "{{item_name}}" has been updated to "{{status}}" on the {{board_name}} board.

This change was made by {{user_name}}.

Best regards,
Your Team
```

**Result** (when status changes):
```
Subject: Task Updated: Complete website design

Body:
Hello,

The task "Complete website design" has been updated to "Done" on the Project Management board.

This change was made by John Doe.

Best regards,
Your Team
```

---

## 🔧 Managing Your Setup

### Viewing Recipes

- Go to **"Integration Recipes"** tab
- All your recipes are listed
- Each recipe shows:
  - Board name/ID
  - Trigger condition
  - Alias used
  - Subject preview

### Editing Recipes

Currently, recipes cannot be edited. To change a recipe:
1. Delete the old recipe
2. Create a new one with updated settings

### Deleting Recipes

1. Find the recipe in the list
2. Click **"Delete"** button
3. Confirm deletion
4. Recipe is removed

### Deleting Aliases

1. Go to **"Aliases"** tab
2. Find the alias you want to delete
3. Click **"Delete"** button
4. Confirm deletion
5. Alias is removed

**Note**: You cannot delete an alias that's being used in a recipe. Delete the recipe first.

### Reconnecting Gmail

If you need to reconnect your Gmail account:

1. Go to **"Gmail Connection"** tab
2. Click **"Disconnect Gmail"**
3. Click **"Connect Gmail Account"** again
4. Follow the OAuth flow

---

## ❓ Frequently Asked Questions

### Q: Why do I need to verify aliases?

A: Verification ensures you have access to the alias email address and prevents unauthorized use.

### Q: How long are verification codes valid?

A: Verification codes expire after 15 minutes. If expired, create the alias again to get a new code.

### Q: Can I use any Gmail alias?

A: Yes, but the alias must already exist in your Gmail "Send mail as" settings. The app doesn't create aliases in Gmail.

### Q: What happens if my Gmail connection expires?

A: You'll need to reconnect Gmail. The app will show an error when trying to send emails.

### Q: Can I send HTML emails?

A: Not in the MVP version. Only plain text emails are supported.

### Q: Can I send to multiple recipients?

A: Currently, one email is sent per status change to the email address in the selected column.

### Q: What if the email column is empty?

A: The email won't be sent. Make sure the email column has a valid email address.

### Q: Can I use this with multiple boards?

A: Yes! Create separate recipes for each board.

---

## 🐛 Troubleshooting

### Problem: "Failed to connect Gmail"

**Solutions**:
- Check your internet connection
- Make sure backend is running
- Try again in a few minutes
- Check browser console for errors (F12)

### Problem: "Verification code not received"

**Solutions**:
- Check spam/junk folder
- Wait a few minutes (email may be delayed)
- Verify alias email is correct
- Try creating alias again

### Problem: "Verification code expired"

**Solutions**:
- Create the alias again to get a new code
- Enter the code quickly (15-minute expiry)

### Problem: "Email not sending"

**Solutions**:
- Verify alias is "Verified" status
- Check recipient email column has valid email
- Reconnect Gmail if tokens expired
- Check backend logs for errors

### Problem: "No verified aliases available"

**Solutions**:
- Add and verify at least one alias first
- Make sure alias status shows "Verified"

---

## 📞 Getting Help

If you encounter issues:

1. **Check the browser console** (F12 → Console tab) for errors
2. **Verify your setup**:
   - Gmail is connected
   - At least one alias is verified
   - Recipe is configured correctly
3. **Test with test email** to isolate the issue
4. **Contact support** with:
   - Error messages from console
   - Steps to reproduce the issue
   - Screenshots if helpful

---

## ✅ Checklist

Use this checklist to ensure everything is set up correctly:

- [ ] Gmail account connected
- [ ] At least one alias created and verified
- [ ] Test email sent successfully
- [ ] Integration recipe created
- [ ] Recipe shows in the list
- [ ] All required fields filled in recipe

---

**Happy automating!** 🚀

If you have questions or need help, refer to the troubleshooting section or contact support.

