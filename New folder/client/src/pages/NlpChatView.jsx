import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { formApi } from '../services/api'; // Use formApi from existing service
import './NlpChatView.css'; // Import the CSS file

// --- Configuration ---
// Assumes Python backend runs on port 8000
const NLP_API_URL = process.env.REACT_APP_NLP_API_URL || 'http://localhost:8000/api/conversational-form'; 
// Assumes Node backend runs on port 5000 and constructs the callback URL
const NODE_API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const CALLBACK_URL = `${NODE_API_BASE_URL}/responses/callback`;

const NlpChatView = () => {
  const { formId } = useParams();
  const navigate = useNavigate();
  const [formTitle, setFormTitle] = useState('');
  const [messages, setMessages] = useState([]); // { sender: 'user'/'bot', text: '...' }
  const [labelset, setLabelset] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  // Helper to add messages to state and scroll
  const addMessage = useCallback((sender, text) => {
    setMessages(prev => [...prev, { sender, text }]);
  }, []);

  // Scroll to bottom of chat on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input after bot message or error
  useEffect(() => {
    if (messages.length > 0 && messages[messages.length - 1].sender === 'bot' && !isComplete) {
      inputRef.current?.focus();
    }
  }, [messages, isComplete]);

  // Fetch form details and start NLP chat session
  useEffect(() => {
    const initializeChat = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // 1. Fetch form details from Node backend
        const formResponse = await formApi.getFormById(formId);
        const fetchedForm = formResponse.data.data; 
        if (!fetchedForm || !fetchedForm.questions) {
          throw new Error('Invalid form structure received.');
        }
        setFormTitle(fetchedForm.title);

        // 2. Determine labelset (using question text for simplicity)
        const labels = fetchedForm.questions.map(q => q.question).filter(Boolean); 
        if (labels.length === 0) {
           throw new Error('Form has no questions to ask.');
        }
        setLabelset(labels);

        // 3. Start conversation with Python backend
        const startPayload = {
          sessionId: formId, // Use formId as sessionId
          labelset: labels,
          callbackUrl: CALLBACK_URL
        };

        const nlpStartResponse = await fetch(`${NLP_API_URL}/start`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(startPayload)
        });

        if (!nlpStartResponse.ok) {
          const errorData = await nlpStartResponse.json().catch(() => ({}));
          // Log the full error data received from the backend
          console.error("NLP Start Error Response Body:", errorData);
          throw new Error(`Failed to start NLP chat: ${errorData.detail || nlpStartResponse.statusText}`);
        }

        const startData = await nlpStartResponse.json();
        addMessage('bot', startData.nextQuestion); // Add the first bot question

      } catch (err) {
        console.error('Initialization Error:', err);
        setError(`Error initializing chat: ${err.message}`);
        addMessage('bot', 'Sorry, I could not start the conversation.');
      } finally {
        setIsLoading(false);
      }
    };

    initializeChat();
  }, [formId, addMessage]);

  // Handle sending user message
  const handleSendMessage = async (e) => {
     e.preventDefault(); // Prevent form submission if wrapped in one
     const inputElement = inputRef.current;
     const messageText = inputElement.value.trim();

    if (!messageText || isSending || isLoading || isComplete) return;

    addMessage('user', messageText);
    inputElement.value = ''; // Clear input
    setIsSending(true);
    setError(null);

    try {
      const messagePayload = {
        sessionId: formId,
        message: messageText
      };

      const nlpMessageResponse = await fetch(`${NLP_API_URL}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(messagePayload)
      });

      if (!nlpMessageResponse.ok) {
         const errorData = await nlpMessageResponse.json().catch(() => ({}));
        throw new Error(`Failed to process message: ${errorData.detail || nlpMessageResponse.statusText}`);
      }

      const responseData = await nlpMessageResponse.json();
      addMessage('bot', responseData.botMessage);

      // Check if conversation is complete (no remaining labels)
      if (responseData.remaining && responseData.remaining.length === 0) {
        setIsComplete(true);
        // Optionally navigate away or show completion message
        setTimeout(() => {
           addMessage('bot', "Thanks! Redirecting you now...");
           navigate('/'); // Navigate to dashboard or a thank you page
        }, 3000);
      }

    } catch (err) {
      console.error('Send Message Error:', err);
      setError(`Error sending message: ${err.message}`);
      addMessage('bot', 'Sorry, there was an issue processing your message.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="nlp-chat-container">
      <header className="nlp-chat-header">
        <h1>Chat Form: {formTitle || 'Loading...'}</h1>
      </header>

      <div className="nlp-chat-messages" aria-live="polite" aria-atomic="false">
        {messages.map((msg, index) => (
          <div key={index} className={`message message-${msg.sender}`}>
            <span className="sender-label">{msg.sender === 'bot' ? 'Bot' : 'You'}:</span>
            <p>{msg.text}</p>
          </div>
        ))}
        {/* Element to scroll to */} 
        <div ref={chatEndRef} /> 
      </div>

      {error && (
        <div className="chat-error" role="alert">
          Error: {error}
        </div>
      )}

      <form onSubmit={handleSendMessage} className="nlp-chat-input-area">
        <input
          ref={inputRef}
          type="text"
          placeholder={isComplete ? "Conversation complete." : (isLoading ? "Loading..." : "Type your message...")}
          disabled={isLoading || isSending || isComplete}
          aria-label="Chat message input"
          aria-disabled={isLoading || isSending || isComplete}
        />
        <button 
          type="submit"
          disabled={isLoading || isSending || isComplete}
          aria-disabled={isLoading || isSending || isComplete}
        >
          {isSending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
};

export default NlpChatView; 