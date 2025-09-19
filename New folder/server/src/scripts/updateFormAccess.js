const mongoose = require('mongoose');
const Form = require('../models/Form');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/form-builder', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const updateFormAccess = async (formId) => {
  try {
    const form = await Form.findById(formId);
    
    if (!form) {
      console.error('Form not found');
      process.exit(1);
    }
    
    // Update form settings
    form.status = 'published';
    form.settings.allowAnonymous = true;
    form.settings.requireLogin = false;
    form.publishedAt = new Date();
    
    await form.save();
    
    console.log('Form access updated successfully');
    console.log('Form settings:', {
      status: form.status,
      allowAnonymous: form.settings.allowAnonymous,
      requireLogin: form.settings.requireLogin
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error updating form access:', error);
    process.exit(1);
  }
};

// Get form ID from command line argument
const formId = process.argv[2];

if (!formId) {
  console.error('Please provide a form ID');
  process.exit(1);
}

updateFormAccess(formId); 