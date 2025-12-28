// utils/templateProcessor.js
// Add this file to your backend repository

/**
 * Process template variables in email subject and body
 * @param {string} template - Template string with variables like {{item_name}}
 * @param {object} data - Data object with values to replace
 * @returns {string} - Processed string with variables replaced
 */
exports.process = (template, data = {}) => {
  if (!template) return '';
  
  let processed = template;
  
  // Replace standard variables
  const standardVars = {
    '{{item_name}}': data.itemName || data.item_name || '',
    '{{status}}': data.status || '',
    '{{board_name}}': data.boardName || data.board_name || '',
    '{{user_name}}': data.userName || data.user_name || '',
  };
  
  Object.entries(standardVars).forEach(([varName, value]) => {
    processed = processed.replace(new RegExp(varName.replace(/[{}]/g, '\\$&'), 'g'), value);
  });
  
  // Replace custom column variables {{column_id}}
  const columnVarRegex = /\{\{([a-zA-Z0-9_]+)\}\}/g;
  processed = processed.replace(columnVarRegex, (match, columnId) => {
    // Check if it's a standard variable (already processed)
    if (standardVars[match]) {
      return standardVars[match];
    }
    
    // Check if it's a custom column
    if (data.columns && data.columns[columnId]) {
      return data.columns[columnId];
    }
    
    // Return original if no replacement found
    return match;
  });
  
  return processed;
};

/**
 * Extract column values from monday.com item data
 * @param {object} item - monday.com item object
 * @returns {object} - Object with column values keyed by column ID
 */
exports.extractColumnValues = (item) => {
  const columns = {};
  
  if (item.column_values) {
    item.column_values.forEach(col => {
      const value = col.value ? JSON.parse(col.value) : null;
      columns[col.id] = value?.text || value?.name || value || '';
    });
  }
  
  return columns;
};

