const express = require('express');
const router = express.Router();
const responseController = require('../controllers/responseController');
const auth = require('../middleware/auth');

// Get all responses for a form
router.get('/form/:formId', auth, responseController.getResponses);

// Get a specific response
router.get('/:responseId', auth, responseController.getResponse);

// Delete a response
router.delete('/:responseId', auth, responseController.deleteResponse);

// Export responses for a form
router.get('/form/:formId/export', auth, responseController.exportResponses);

// Submit a new response manually (not via chat)
// POST /api/responses 
// Requires formId and answers in the body
// Authentication might be needed depending on form settings (auth middleware could be added here)
router.post('/', responseController.submitResponse);

// Callback endpoint for the Python NLP backend
// POST /api/responses/callback
// Receives { formId, responses: { label: answer, ... } }
router.post('/callback', responseController.handleNlpCallback);

module.exports = router; 