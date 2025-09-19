import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  TextField,
  Button,
  Paper,
  Grid,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
} from '@mui/icons-material';
import axios from 'axios';

const FormBuilder = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    questions: [],
    settings: {
      allowAnonymous: false,
      requireLogin: false,
      allowMultipleResponses: true,
      notificationEmail: '',
      customThankYouMessage: '',
    },
    chatbotConfig: {
      enabled: true,
      personality: 'professional',
      customPrompts: [],
      followUpQuestions: [],
    },
  });

  useEffect(() => {
    if (formId) {
      setLoading(true);
      // This would be replaced with an actual API call once implemented
      // const fetchForm = async () => {
      //   try {
      //     const response = await axios.get(`/api/forms/${formId}`);
      //     setFormData(response.data.data);
      //     setLoading(false);
      //   } catch (error) {
      //     console.error('Error fetching form:', error);
      //     setLoading(false);
      //   }
      // };
      // fetchForm();
      
      // For now, using mock data
      setTimeout(() => {
        setFormData({
          title: 'Job Application Form',
          description: 'Standard job application form with conversational interface',
          questions: [
            {
              id: '1',
              type: 'text',
              question: 'What is your full name?',
              required: true,
            },
            {
              id: '2',
              type: 'text',
              question: 'What is your email address?',
              required: true,
            },
            {
              id: '3',
              type: 'multiple-choice',
              question: 'What is your preferred job role?',
              options: ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'DevOps Engineer'],
              required: true,
            },
          ],
          settings: {
            allowAnonymous: false,
            requireLogin: true,
            allowMultipleResponses: false,
            notificationEmail: 'hr@example.com',
            customThankYouMessage: 'Thank you for your application! We will get back to you soon.',
          },
          chatbotConfig: {
            enabled: true,
            personality: 'professional',
            customPrompts: ['Tell me about yourself', 'What are your skills?'],
            followUpQuestions: [],
          },
        });
        setLoading(false);
      }, 1000);
    }
  }, [formId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSettingsChange = (e) => {
    const { name, value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [name]: e.target.type === 'checkbox' ? checked : value,
      },
    }));
  };

  const handleChatbotConfigChange = (e) => {
    const { name, value, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      chatbotConfig: {
        ...prev.chatbotConfig,
        [name]: e.target.type === 'checkbox' ? checked : value,
      },
    }));
  };

  const addQuestion = () => {
    const newQuestion = {
      id: Date.now().toString(),
      type: 'text',
      question: '',
      required: false,
    };
    setFormData((prev) => ({
      ...prev,
      questions: [...prev.questions, newQuestion],
    }));
  };

  const removeQuestion = (id) => {
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.filter((q) => q.id !== id),
    }));
  };

  const updateQuestion = (id, field, value) => {
    setFormData((prev) => ({
      ...prev,
      questions: prev.questions.map((q) =>
        q.id === id ? { ...q, [field]: value } : q
      ),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // This would be replaced with an actual API call once implemented
      // if (formId) {
      //   await axios.put(`/api/forms/${formId}`, formData);
      // } else {
      //   await axios.post('/api/forms', formData);
      // }
      
      // For now, just simulate a delay
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      navigate('/');
    } catch (error) {
      console.error('Error saving form:', error);
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="h4" gutterBottom>
        {formId ? 'Edit Form' : 'Create New Form'}
      </Typography>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Form Title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              multiline
              rows={3}
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Questions</Typography>
          <Button
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={addQuestion}
          >
            Add Question
          </Button>
        </Box>

        {formData.questions.map((question, index) => (
          <Box key={question.id} sx={{ mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={4}>
                <FormControl fullWidth>
                  <InputLabel>Question Type</InputLabel>
                  <Select
                    value={question.type}
                    label="Question Type"
                    onChange={(e) => updateQuestion(question.id, 'type', e.target.value)}
                  >
                    <MenuItem value="text">Text</MenuItem>
                    <MenuItem value="multiple-choice">Multiple Choice</MenuItem>
                    <MenuItem value="single-choice">Single Choice</MenuItem>
                    <MenuItem value="date">Date</MenuItem>
                    <MenuItem value="file">File Upload</MenuItem>
                    <MenuItem value="number">Number</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Question"
                  value={question.question}
                  onChange={(e) => updateQuestion(question.id, 'question', e.target.value)}
                />
              </Grid>
              <Grid item xs={12} sm={2}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={question.required}
                      onChange={(e) => updateQuestion(question.id, 'required', e.target.checked)}
                    />
                  }
                  label="Required"
                />
              </Grid>
            </Grid>
            {question.type === 'multiple-choice' && (
              <Box sx={{ mt: 2, ml: 2 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Options
                </Typography>
                {question.options?.map((option, optionIndex) => (
                  <Box key={optionIndex} sx={{ display: 'flex', mb: 1 }}>
                    <TextField
                      fullWidth
                      size="small"
                      value={option}
                      onChange={(e) => {
                        const newOptions = [...question.options];
                        newOptions[optionIndex] = e.target.value;
                        updateQuestion(question.id, 'options', newOptions);
                      }}
                    />
                    <IconButton
                      size="small"
                      onClick={() => {
                        const newOptions = question.options.filter((_, i) => i !== optionIndex);
                        updateQuestion(question.id, 'options', newOptions);
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Box>
                ))}
                <Button
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => {
                    const newOptions = [...(question.options || []), ''];
                    updateQuestion(question.id, 'options', newOptions);
                  }}
                  sx={{ mt: 1 }}
                >
                  Add Option
                </Button>
              </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
              <IconButton
                color="error"
                onClick={() => removeQuestion(question.id)}
              >
                <DeleteIcon />
              </IconButton>
            </Box>
            {index < formData.questions.length - 1 && <Divider sx={{ my: 2 }} />}
          </Box>
        ))}
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Form Settings
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Checkbox
                  name="allowAnonymous"
                  checked={formData.settings.allowAnonymous}
                  onChange={handleSettingsChange}
                />
              }
              label="Allow Anonymous Responses"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Checkbox
                  name="requireLogin"
                  checked={formData.settings.requireLogin}
                  onChange={handleSettingsChange}
                />
              }
              label="Require Login"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Checkbox
                  name="allowMultipleResponses"
                  checked={formData.settings.allowMultipleResponses}
                  onChange={handleSettingsChange}
                />
              }
              label="Allow Multiple Responses"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Notification Email"
              name="notificationEmail"
              value={formData.settings.notificationEmail}
              onChange={handleSettingsChange}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Thank You Message"
              name="customThankYouMessage"
              value={formData.settings.customThankYouMessage}
              onChange={handleSettingsChange}
              multiline
              rows={2}
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Chatbot Configuration
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <FormControlLabel
              control={
                <Checkbox
                  name="enabled"
                  checked={formData.chatbotConfig.enabled}
                  onChange={handleChatbotConfigChange}
                />
              }
              label="Enable Chatbot"
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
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

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
        <Button
          variant="outlined"
          onClick={() => navigate('/')}
          sx={{ mr: 2 }}
        >
          Cancel
        </Button>
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          onClick={handleSave}
          disabled={saving}
        >
          {saving ? <CircularProgress size={24} /> : 'Save Form'}
        </Button>
      </Box>
    </Box>
  );
};

export default FormBuilder; 