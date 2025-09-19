import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  IconButton,
  Divider,
} from '@mui/material';
import {
  Send as SendIcon,
  Mic as MicIcon,
  Stop as StopIcon,
} from '@mui/icons-material';
import SpeechRecognition from 'react-speech-recognition';
import axios from 'axios';
import io from 'socket.io-client';

const FormChat = () => {
  const { formId } = useParams();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [responseId, setResponseId] = useState(null);
  const [formData, setFormData] = useState({});
  const messagesEndRef = useRef(null);
  const speechSynthesis = window.speechSynthesis;

  const socket = useRef(null);
  const API = axios.create({
    'baseURL' : 'http://localhost:5000/'
  })

  useEffect(() => {
    // Initialize socket connection
    socket.current = io(process.env.REACT_APP_API_URL || 'http://localhost:5000');

    // Start chat session
    const startChat = async () => {
      try {
        const response = await API.post(`api/chats/${formId}/start`);
        setResponseId(response.data.data.responseId);
        addMessage('assistant', response.data.data.message);
        speak(response.data.data.message);
      } catch (error) {
        console.error('Error starting chat:', error);
        addMessage('assistant', 'Sorry, there was an error starting the chat session.');
      }
    };

    startChat();

    return () => {
      if (socket.current) {
        socket.current.disconnect();
      }
    };
  }, [formId]);

  const addMessage = (role, content) => {
    setMessages(prev => [...prev, { role, content, timestamp: new Date() }]);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setInput('');
    addMessage('user', userMessage);
    setIsProcessing(true);

    try {
      const response = await API.post(
        `api/chats/responses/${responseId}/messages`,
        { message: userMessage }
      );

      const { type, message, formUpdate } = response.data.data;
      
      addMessage('assistant', message);
      speak(message);

      if (formUpdate) {
        setFormData(prev => ({ ...prev, ...formUpdate }));
      }
    } catch (error) {
      console.error('Error sending message:', error);
      addMessage('assistant', 'Sorry, there was an error processing your message.');
    } finally {
      setIsProcessing(false);
    }
  };

  const startListening = () => {
    setIsListening(true);
    SpeechRecognition.startListening({
      continuous: true,
      language: 'en-US',
    });
  };

  const stopListening = () => {
    setIsListening(false);
    SpeechRecognition.stopListening();
  };

  const speak = (text) => {
    if (speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(text);
      speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    SpeechRecognition.onResult = (result) => {
      setInput(result);
    };
  }, []);

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', height: 'calc(100vh - 100px)' }}>
      <Paper sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="h6">Form Chat</Typography>
        </Box>

        <List sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
          {messages.map((message, index) => (
            <ListItem
              key={index}
              sx={{
                justifyContent: message.role === 'user' ? 'flex-end' : 'flex-start',
              }}
            >
              <Paper
                sx={{
                  p: 2,
                  maxWidth: '70%',
                  bgcolor: message.role === 'user' ? 'primary.main' : 'grey.100',
                  color: message.role === 'user' ? 'white' : 'text.primary',
                }}
              >
                <ListItemText primary={message.content} />
              </Paper>
            </ListItem>
          ))}
          <div ref={messagesEndRef} />
        </List>

        <Divider />

        <Box sx={{ p: 2, display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            disabled={isProcessing}
          />
          <IconButton
            color={isListening ? 'secondary' : 'primary'}
            onClick={isListening ? stopListening : startListening}
          >
            {isListening ? <StopIcon /> : <MicIcon />}
          </IconButton>
          <Button
            variant="contained"
            endIcon={<SendIcon />}
            onClick={handleSend}
            disabled={isProcessing || !input.trim()}
          >
            {isProcessing ? <CircularProgress size={24} /> : 'Send'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default FormChat; 