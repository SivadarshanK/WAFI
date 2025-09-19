import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Container, 
  TextField, 
  Button, 
  Paper, 
  IconButton, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemSecondaryAction,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Card,
  CardContent,
  CardActions,
  Snackbar,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Checkbox,
  Switch
} from '@mui/material';
import { 
  Add as AddIcon, 
  Delete as DeleteIcon, 
  Edit as EditIcon,
  DragIndicator as DragIndicatorIcon,
  Publish as PublishIcon
} from '@mui/icons-material';
import { useNavigate, useParams } from 'react-router-dom';
import { formApi } from '../services/api';

const FormBuilder = () => {
  const navigate = useNavigate();
  const { formId } = useParams();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [publishSettings, setPublishSettings] = useState({
    allowAnonymous: true,
    requireLogin: false,
    allowMultipleResponses: true
  });
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    questions: [],
    settings: {
      allowAnonymous: true,
      requireLogin: false,
      allowMultipleResponses: true
    },
    chatbotConfig: {
      enabled: true,
      personality: 'professional'
    },
    useNlpChat: false
  });
  
  const [currentQuestion, setCurrentQuestion] = useState({
    type: 'text',
    text: '',
    required: false,
    options: []
  });
  
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(-1);
  const [optionText, setOptionText] = useState('');

  // Fetch form data if editing an existing form
  useEffect(() => {
    const fetchForm = async () => {
      if (formId) {
        try {
          setLoading(true);
          const form = await formApi.getFormById(formId);
          setFormData({
            title: form.title,
            description: form.description,
            questions: form.questions.map(q => ({
              type: q.type,
              text: q.question,
              required: q.required,
              options: q.options || []
            })),
            settings: form.settings || {
              allowAnonymous: true,
              requireLogin: false,
              allowMultipleResponses: true
            },
            chatbotConfig: form.chatbotConfig || {
              enabled: true,
              personality: 'professional'
            },
            status: form.status,
            useNlpChat: form.useNlpChat || false
          });
          setPublishSettings(form.settings || {
            allowAnonymous: true,
            requireLogin: false,
            allowMultipleResponses: true
          });
        } catch (error) {
          console.error('Error fetching form:', error);
          setNotification({
            open: true,
            message: 'Error loading form. Please try again.',
            severity: 'error'
          });
        } finally {
          setLoading(false);
        }
      }
    };

    fetchForm();
  }, [formId]);

  const handleFormChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleQuestionTypeChange = (e) => {
    setCurrentQuestion({
      ...currentQuestion,
      type: e.target.value,
      options: e.target.value === 'multiple-choice' || e.target.value === 'checkbox' || e.target.value === 'dropdown' 
        ? currentQuestion.options 
        : []
    });
  };

  const handleQuestionTextChange = (e) => {
    setCurrentQuestion({
      ...currentQuestion,
      text: e.target.value
    });
  };

  const handleRequiredChange = (e) => {
    setCurrentQuestion({
      ...currentQuestion,
      required: e.target.checked
    });
  };

  const handleAddOption = () => {
    if (optionText.trim() !== '') {
      setCurrentQuestion({
        ...currentQuestion,
        options: [...currentQuestion.options, optionText.trim()]
      });
      setOptionText('');
    }
  };

  const handleRemoveOption = (index) => {
    const newOptions = [...currentQuestion.options];
    newOptions.splice(index, 1);
    setCurrentQuestion({
      ...currentQuestion,
      options: newOptions
    });
  };

  const handleAddQuestion = () => {
    if (currentQuestion.text.trim() === '') return;
    
    // Prepare the question object with a unique ID and correct field name
    const newQuestionData = {
      id: Date.now().toString(36) + Math.random().toString(36).substring(2), // Simple unique ID
      type: currentQuestion.type,
      question: currentQuestion.text, // Map 'text' to 'question'
      options: currentQuestion.options,
      required: currentQuestion.required
    };

    if (editingQuestionIndex >= 0) {
      // Update existing question
      const updatedQuestions = [...formData.questions];
      // Preserve the original ID when updating
      updatedQuestions[editingQuestionIndex] = { 
        ...newQuestionData, 
        id: formData.questions[editingQuestionIndex].id 
      };
      setFormData({
        ...formData,
        questions: updatedQuestions
      });
      setEditingQuestionIndex(-1);
    } else {
      // Add new question
      setFormData({
        ...formData,
        questions: [...formData.questions, newQuestionData]
      });
    }
    
    // Reset current question input fields (keep state structure with 'text')
    setCurrentQuestion({
      type: 'text',
      text: '', 
      required: false,
      options: []
    });
  };

  const handleEditQuestion = (index) => {
    const questionToEdit = formData.questions[index];
    // Populate the editor using 'text' field from state structure
    setCurrentQuestion({
      type: questionToEdit.type,
      text: questionToEdit.question, // Map 'question' back to 'text' for the editor
      options: questionToEdit.options,
      required: questionToEdit.required
    });
    setEditingQuestionIndex(index);
  };

  const handleDeleteQuestion = (index) => {
    const updatedQuestions = [...formData.questions];
    updatedQuestions.splice(index, 1);
    setFormData({
      ...formData,
      questions: updatedQuestions
    });
  };

  const handleChatbotConfigChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData(prev => ({
      ...prev,
      chatbotConfig: {
        ...prev.chatbotConfig,
        [name]: type === 'checkbox' ? checked : value
      }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      
      // Prepare form data for submission
      const submissionData = {
        title: formData.title,
        description: formData.description,
        useNlpChat: formData.useNlpChat || false,
        questions: formData.questions.map(q => ({
          id: q.id || (Date.now().toString(36) + Math.random().toString(36).substring(2)),
          type: q.type,
          question: q.question,
          options: q.options,
          required: q.required
        })),
        settings: formData.settings,
        chatbotConfig: formData.chatbotConfig
      };

      // --- DEBUG LOG --- 
      console.log("Submitting form data:", JSON.stringify(submissionData, null, 2));
      // --- END DEBUG LOG ---
      
      // Submit to API
      if (formId) {
        await formApi.updateForm(formId, submissionData);
        setNotification({
          open: true,
          message: 'Form updated successfully!',
          severity: 'success'
        });
      } else {
        const response = await formApi.createForm(submissionData);
        setNotification({
          open: true,
          message: 'Form created successfully!',
          severity: 'success'
        });
        // Navigate to the edit page for the new form
        setTimeout(() => {
          navigate(`/forms/${response._id}/edit`);
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving form:', error);
      setNotification({
        open: true,
        message: 'Error saving form. Please try again.',
        severity: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCloseNotification = () => {
    setNotification({ ...notification, open: false });
  };

  const handlePublishSettingsChange = (e) => {
    const { name, checked } = e.target;
    setPublishSettings({
      ...publishSettings,
      [name]: checked
    });
  };

  const handlePublish = async () => {
    try {
      setPublishing(true);
      
      // Update form settings
      const updatedFormData = {
        ...formData,
        settings: {
          ...formData.settings,
          ...publishSettings
        },
        status: 'published',
        publishedAt: new Date()
      };
      
      // Save the updated form
      await formApi.updateForm(formId, updatedFormData);
      
      // Publish the form
      await formApi.publishForm(formId);
      
      setNotification({
        open: true,
        message: 'Form published successfully!',
        severity: 'success'
      });
      
      setPublishDialogOpen(false);
      
      // Refresh the form data
      const form = await formApi.getFormById(formId);
      setFormData(form.data);
      
    } catch (error) {
      console.error('Error publishing form:', error);
      setNotification({
        open: true,
        message: 'Error publishing form. Please try again.',
        severity: 'error'
      });
    } finally {
      setPublishing(false);
    }
  };

  const renderQuestionPreview = (question, index) => {
    return (
      <Card key={index} sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <DragIndicatorIcon sx={{ mr: 1, color: 'text.secondary' }} />
            <Typography variant="h6">{question.text}</Typography>
            {question.required && (
              <Typography variant="caption" color="error" sx={{ ml: 1 }}>
                *Required
              </Typography>
            )}
          </Box>
          
          {question.type === 'text' && (
            <TextField 
              fullWidth 
              variant="outlined" 
              placeholder="Text answer" 
              disabled 
              sx={{ mt: 1 }}
            />
          )}
          
          {question.type === 'multiple-choice' && (
            <FormControl fullWidth sx={{ mt: 1 }}>
              {question.options.map((option, i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <input type="radio" disabled />
                  <Typography sx={{ ml: 1 }}>{option}</Typography>
                </Box>
              ))}
            </FormControl>
          )}
          
          {question.type === 'checkbox' && (
            <FormControl fullWidth sx={{ mt: 1 }}>
              {question.options.map((option, i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <input type="checkbox" disabled />
                  <Typography sx={{ ml: 1 }}>{option}</Typography>
                </Box>
              ))}
            </FormControl>
          )}
          
          {question.type === 'dropdown' && (
            <FormControl fullWidth sx={{ mt: 1 }}>
              <Select disabled>
                <MenuItem value="">Select an option</MenuItem>
                {question.options.map((option, i) => (
                  <MenuItem key={i} value={option}>{option}</MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </CardContent>
        <CardActions>
          <Button 
            size="small" 
            startIcon={<EditIcon />} 
            onClick={() => handleEditQuestion(index)}
          >
            Edit
          </Button>
          <Button 
            size="small" 
            color="error" 
            startIcon={<DeleteIcon />} 
            onClick={() => handleDeleteQuestion(index)}
          >
            Delete
          </Button>
        </CardActions>
      </Card>
    );
  };

  if (loading) {
    return (
      <Container maxWidth="md">
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1">
            {formId ? 'Edit Form' : 'Create New Form'}
          </Typography>
          
          {formId && (
            <Button
              variant="contained"
              color="primary"
              startIcon={<PublishIcon />}
              onClick={() => setPublishDialogOpen(true)}
              disabled={formData.status === 'published'}
            >
              {formData.status === 'published' ? 'Published' : 'Publish Form'}
            </Button>
          )}
        </Box>
        
        <Paper sx={{ p: 3, mb: 3 }}>
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Form Title"
              name="title"
              value={formData.title}
              onChange={handleFormChange}
              margin="normal"
              required
            />
            <TextField
              fullWidth
              label="Form Description"
              name="description"
              value={formData.description}
              onChange={handleFormChange}
              margin="normal"
              multiline
              rows={3}
            />

            {/* Add NLP Chat Toggle */}
            <FormControlLabel
              control={
                <Switch
                  checked={formData.useNlpChat || false}
                  onChange={(e) => setFormData({ ...formData, useNlpChat: e.target.checked })}
                  name="useNlpChat"
                  color="primary"
                />
              }
              label="Enable Conversational NLP Chat Mode"
              sx={{ mt: 1, mb: 2 }}
            />

          </form>
        </Paper>
        
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Add Questions
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth margin="normal">
                <InputLabel>Question Type</InputLabel>
                <Select
                  value={currentQuestion.type}
                  onChange={handleQuestionTypeChange}
                  label="Question Type"
                >
                  <MenuItem value="text">Text</MenuItem>
                  <MenuItem value="multiple-choice">Multiple Choice</MenuItem>
                  <MenuItem value="checkbox">Checkbox</MenuItem>
                  <MenuItem value="dropdown">Dropdown</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Question Text"
                value={currentQuestion.text}
                onChange={handleQuestionTextChange}
                margin="normal"
                required
              />
            </Grid>
            
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={currentQuestion.required}
                  onChange={(e) => setCurrentQuestion({
                    ...currentQuestion,
                    required: e.target.checked
                  })}
                />
                <Typography sx={{ ml: 1 }}>Required</Typography>
              </Box>
            </Grid>
            
            {(currentQuestion.type === 'multiple-choice' || 
              currentQuestion.type === 'checkbox' || 
              currentQuestion.type === 'dropdown') && (
              <Grid item xs={12}>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle1" gutterBottom>
                    Options
                  </Typography>
                  <Box sx={{ display: 'flex', mb: 2 }}>
                    <TextField
                      fullWidth
                      label="Option Text"
                      value={optionText}
                      onChange={(e) => setOptionText(e.target.value)}
                      size="small"
                    />
                    <Button 
                      variant="contained" 
                      onClick={handleAddOption}
                      sx={{ ml: 1 }}
                    >
                      Add
                    </Button>
                  </Box>
                  
                  <List>
                    {currentQuestion.options.map((option, index) => (
                      <ListItem key={index}>
                        <ListItemText primary={option} />
                        <ListItemSecondaryAction>
                          <IconButton 
                            edge="end" 
                            onClick={() => handleRemoveOption(index)}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </ListItemSecondaryAction>
                      </ListItem>
                    ))}
                  </List>
                </Box>
              </Grid>
            )}
            
            <Grid item xs={12}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<AddIcon />}
                onClick={handleAddQuestion}
                disabled={currentQuestion.text.trim() === ''}
                sx={{ mt: 2 }}
              >
                {editingQuestionIndex >= 0 ? 'Update Question' : 'Add Question'}
              </Button>
            </Grid>
          </Grid>
        </Paper>
        
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Form Preview
          </Typography>
          
          {formData.questions.length === 0 ? (
            <Typography variant="body1" color="text.secondary">
              No questions added yet. Add questions to see the preview.
            </Typography>
          ) : (
            formData.questions.map((question, index) => renderQuestionPreview(question, index))
          )}
        </Paper>
        
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Chatbot Configuration
          </Typography>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} sm={6}>
              <FormControlLabel
                control={
                  <Switch
                    name="enabled"
                    checked={formData.chatbotConfig.enabled}
                    onChange={handleChatbotConfigChange}
                  />
                }
                label="Enable Chatbot Interface"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth disabled={!formData.chatbotConfig.enabled}>
                <InputLabel>Personality</InputLabel>
                <Select
                  name="personality"
                  value={formData.chatbotConfig.personality}
                  label="Personality"
                  onChange={handleChatbotConfigChange}
                >
                  <MenuItem value="professional">Professional</MenuItem>
                  <MenuItem value="friendly">Friendly</MenuItem>
                  <MenuItem value="casual">Casual</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Paper>
        
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-end' }}>
          <Button
            sx={{ mr: 2 }}
            variant="outlined"
            onClick={() => navigate('/')}
            disabled={saving || publishing}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            onClick={handleSubmit}
            disabled={formData.title.trim() === '' || formData.questions.length === 0 || saving || publishing}
            startIcon={saving ? <CircularProgress size={20} color="inherit" /> : null}
          >
            {saving ? 'Saving...' : (formId ? 'Update Form' : 'Create Form')}
          </Button>
        </Box>
        
        <Dialog 
          open={publishDialogOpen} 
          onClose={() => setPublishDialogOpen(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Publish Form</DialogTitle>
          <DialogContent>
            <Typography variant="body1" paragraph>
              Configure how your form will be accessible to users.
            </Typography>
            
            <FormControlLabel
              control={
                <Checkbox
                  name="allowAnonymous"
                  checked={publishSettings.allowAnonymous}
                  onChange={handlePublishSettingsChange}
                />
              }
              label="Allow Anonymous Responses"
            />
            
            <FormControlLabel
              control={
                <Checkbox
                  name="requireLogin"
                  checked={publishSettings.requireLogin}
                  onChange={handlePublishSettingsChange}
                />
              }
              label="Require Login"
            />
            
            <FormControlLabel
              control={
                <Checkbox
                  name="allowMultipleResponses"
                  checked={publishSettings.allowMultipleResponses}
                  onChange={handlePublishSettingsChange}
                />
              }
              label="Allow Multiple Responses"
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPublishDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="contained"
              color="primary"
              onClick={handlePublish}
              disabled={publishing}
              startIcon={publishing ? <CircularProgress size={20} color="inherit" /> : null}
            >
              {publishing ? 'Publishing...' : 'Publish'}
            </Button>
          </DialogActions>
        </Dialog>
        
        <Snackbar 
          open={notification.open} 
          autoHideDuration={6000} 
          onClose={handleCloseNotification}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert 
            onClose={handleCloseNotification} 
            severity={notification.severity}
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      </Box>
    </Container>
  );
};

export default FormBuilder; 