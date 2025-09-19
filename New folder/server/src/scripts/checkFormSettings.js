const mongoose = require('mongoose');
const Form = require('../models/Form');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/form-builder', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const checkFormSettings = async (formId) => {
  try {
    const form = await Form.findById(formId);
    
    if (!form) {
      console.error('Form not found');
      process.exit(1);
    }
    
    console.log('Current form settings:', {
      id: form._id,
      status: form.status,
      settings: {
        allowAnonymous: form.settings.allowAnonymous,
        requireLogin: form.settings.requireLogin,
        allowMultipleResponses: form.settings.allowMultipleResponses
      },
      creator: form.creator,
      publishedAt: form.publishedAt
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error checking form settings:', error);
    process.exit(1);
  }
};

// Get form ID from command line argument
const formId = process.argv[2];

if (!formId) {
  console.error('Please provide a form ID');
  process.exit(1);
}

checkFormSettings(formId); 