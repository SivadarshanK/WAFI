const mongoose = require('mongoose');
const Form = require('../models/Form');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/form-builder', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

const forceUpdateForm = async (formId) => {
  try {
    const form = await Form.findById(formId);
    
    if (!form) {
      console.error('Form not found');
      process.exit(1);
    }
    
    // Force update form settings
    form.status = 'published';
    form.settings = {
      ...form.settings,
      allowAnonymous: true,
      requireLogin: false,
      allowMultipleResponses: true
    };
    form.publishedAt = new Date();
    
    // Save the changes
    await form.save();
    
    // Verify the changes
    const updatedForm = await Form.findById(formId);
    
    console.log('Form settings updated successfully');
    console.log('Updated form settings:', {
      id: updatedForm._id,
      status: updatedForm.status,
      settings: {
        allowAnonymous: updatedForm.settings.allowAnonymous,
        requireLogin: updatedForm.settings.requireLogin,
        allowMultipleResponses: updatedForm.settings.allowMultipleResponses
      },
      creator: updatedForm.creator,
      publishedAt: updatedForm.publishedAt
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error updating form:', error);
    process.exit(1);
  }
};

// Get form ID from command line argument
const formId = process.argv[2];

if (!formId) {
  console.error('Please provide a form ID');
  process.exit(1);
}

forceUpdateForm(formId); 