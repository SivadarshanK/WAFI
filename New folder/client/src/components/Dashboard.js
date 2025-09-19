import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Typography, 
  Button, 
  Box, 
  List, 
  ListItem, 
  ListItemText, 
  Paper, 
  CircularProgress, 
  IconButton, 
  TextField, 
  InputAdornment,
  Snackbar,
  Alert,
  Divider
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import ShareIcon from '@mui/icons-material/Share';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EditIcon from '@mui/icons-material/Edit';
import { formApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext'; // To potentially get user info if needed

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth(); // Get user info if needed later
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notification, setNotification] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    const fetchForms = async () => {
      try {
        setLoading(true);
        setError(null);
        const fetchedForms = await formApi.getAllForms(); 
        
        console.log("Data received from API:", fetchedForms?.data);
        
        const formsData = Array.isArray(fetchedForms?.data.data) ? fetchedForms.data.data : [];
        console.log(fetchedForms.data.data);
        await setForms(formsData); 
      } catch (err) {
        console.error('Error fetching forms:', err);
        setError('Failed to load forms. Please try again.');
        setNotification({
          open: true,
          message: 'Error loading forms.',
          severity: 'error'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchForms();
  }, []);

  useEffect(() => {
    console.log("Forms state updated:", forms);
  }, [forms]);

  const handleCopyLink = (formId) => {
    const link = `${window.location.origin}/forms/${formId}`;
    navigator.clipboard.writeText(link)
      .then(() => {
        setNotification({
          open: true,
          message: 'Link copied to clipboard!',
          severity: 'success'
        });
      })
      .catch(err => {
        console.error('Failed to copy link:', err);
        setNotification({
          open: true,
          message: 'Failed to copy link.',
          severity: 'error'
        });
      });
  };

  const handleEditForm = (formId) => {
    navigate(`/forms/${formId}/edit`);
  };

  const handleCloseNotification = () => {
    setNotification({ ...notification, open: false });
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" component="h1">
            My Forms
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/forms/new')}
          >
            Create New Form
          </Button>
        </Box>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : forms.length === 0 ? (
          <Typography sx={{ textAlign: 'center', mt: 5 }}>
            You haven't created any forms yet.
          </Typography>
        ) : (
          <Paper elevation={2}>
            <List disablePadding>
              {forms.map((form, index) => (
                <React.Fragment key={form._id}>
                  <ListItem sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: 'flex-start' }}>
                    <ListItemText 
                      primary={form.title}
                      secondary={form.description || 'No description'}
                      sx={{ flexGrow: 1, mb: { xs: 2, sm: 0 } }}
                    />
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <TextField
                        label="Shareable Link"
                        value={`${window.location.origin}/forms/${form._id}`}
                        variant="outlined"
                        size="small"
                        InputProps={{
                          readOnly: true,
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                aria-label="Copy link"
                                onClick={() => handleCopyLink(form._id)}
                                edge="end"
                              >
                                <ContentCopyIcon />
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={{ mr: 2, flexGrow: 1 }}
                      />
                      <Button
                        variant="outlined"
                        startIcon={<EditIcon />}
                        onClick={() => handleEditForm(form._id)}
                      >
                        Edit
                      </Button>
                    </Box>
                  </ListItem>
                  {index < forms.length - 1 && <Divider component="li" />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        )}
      </Box>

      <Snackbar 
        open={notification.open} 
        autoHideDuration={3000} 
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
    </Container>
  );
};

export default Dashboard; 