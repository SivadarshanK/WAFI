const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const auth = require('../middleware/auth');
const Form = require('../models/Form');
const Response = require('../models/Response');

// Middleware to check form access before starting chat
const checkFormAccess = async (req, res, next) => {
    try {
      const form = await Form.findById(req.params.formId);
      if (!form) {
          console.log("Yes");
        return res.status(404).json({ success: false, message: 'Form not found' });
      }
      req.form = form; // Attach form to request
  
      // Allow access if form allows anonymous access
      if (form.settings && form.settings.allowAnonymous) {
        return next();
      }
      // Otherwise, require standard authentication
      return auth(req, res, next);
    } catch (error) {
      console.error("Error in checkFormAccess middleware:", error);
      return res.status(500).json({ success: false, message: 'Error checking form access' });
    }
  };
  

// Middleware to check access based on responseId
const checkResponseAccess = async (req, res, next) => {
  try {
    const response = await Response.findById(req.params.responseId).populate('formId');
    if (!response) {
      return res.status(404).json({ success: false, message: 'Response session not found' });
    }
    const form = response.formId;
    if (!form) {
         return res.status(404).json({ success: false, message: 'Associated form not found for this response' });
    }

    req.form = form; // Attach form
    req.response = response; // Attach response

    // Allow access if form allows anonymous access
    if (form.settings && form.settings.allowAnonymous) {
      return next();
    }
    // Otherwise, require standard authentication
    // Add more specific logic here if needed (e.g., check if auth user matches response.submittedBy)
    return auth(req, res, next);
  } catch (error) {
    console.error("Error in checkResponseAccess middleware:", error);
    return res.status(500).json({ success: false, message: 'Error checking response access' });
  }
};


// --- Chat Routes ---

// Start a new chat session for a specific form
// POST /api/chats/:formId/start
router.post('/:formId/start', checkFormAccess, chatController.startChat);

// Process a message within an existing response session
// POST /api/chats/responses/:responseId/messages
router.post('/responses/:responseId/messages', checkResponseAccess, chatController.processMessage);

// Get chat history for an existing response session
// GET /api/chats/responses/:responseId/history
router.get('/responses/:responseId/history', checkResponseAccess, chatController.getChatHistory);

// Submit the final response via chat logic for an existing response session
// POST /api/chats/responses/:responseId/submit
router.post('/responses/:responseId/submit', checkResponseAccess, chatController.submitResponse);


module.exports = router; 