import React, { useState, useEffect } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
} from '@mui/material';
import { formApi } from '../services/api';

const Dashboard = () => {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Define the async function inside useEffect
    const fetchForms = async () => {
      try {
        setLoading(true);
        setError(null);
        const fetchedFormsResponse = await formApi.getAllForms();
        
        // --- DEBUG LOG --- 
        console.log("Raw response from formApi.getAllForms():", fetchedFormsResponse);
        // --- END DEBUG LOG ---

        // Ensure we set an array, default to empty array if response.data is not an array
        // Adjust extraction logic based on the log output if necessary
        const formsData = Array.isArray(fetchedFormsResponse?.data) ? fetchedFormsResponse.data : [];
        setForms(formsData);

      } catch (err) {
        console.error('Error fetching forms:', err);
        setError('Failed to load forms. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchForms(); // Call the async function defined above
    
  }, []); // Empty dependency array ensures this runs only once on mount

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ mt: 4, textAlign: 'center' }}>
        <Typography color="error">{error}</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ mt: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
        <Typography variant="h4">Your Forms</Typography>
        <Button
          variant="contained"
          color="primary"
          component={RouterLink}
          to="/forms/new"
        >
          Create New Form
        </Button>
      </Box>

      {forms.length === 0 ? (
        <Box sx={{ textAlign: 'center', mt: 4 }}>
          <Typography variant="h6" color="textSecondary">
            You haven't created any forms yet.
          </Typography>
          <Button
            variant="contained"
            color="primary"
            component={RouterLink}
            to="/forms/new"
            sx={{ mt: 2 }}
          >
            Create Your First Form
          </Button>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {forms.map((form) => (
            <Grid item xs={12} sm={6} md={4} key={form._id}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    {form.title}
                  </Typography>
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    {form.description}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Status: {form.status}
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    component={RouterLink}
                    to={`/forms/${form._id}/chat`}
                  >
                    Fill Form
                  </Button>
                  <Button
                    size="small"
                    component={RouterLink}
                    to={`/forms/${form._id}/edit`}
                  >
                    Edit
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Box> 
  );
  
};

export default Dashboard; 