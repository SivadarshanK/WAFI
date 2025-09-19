const express = require('express');
const router = express.Router();
const formController = require('../controllers/formController');
const auth = require('../middleware/auth');

// Create a new form
router.post('/', auth, formController.createForm);

// Get all forms for the authenticated user
router.get('/', auth, formController.getForms);

// Get a specific form
router.get('/:formId', auth, formController.getForm);

// Update a form
router.put('/:formId', auth, formController.updateForm);

// Delete a form
router.delete('/:formId', auth, formController.deleteForm);

// Publish a form
router.post('/:formId/publish', auth, formController.publishForm);

module.exports = router; 