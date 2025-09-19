require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { createServer } = require('http');
const { Server } = require('socket.io');
const Redis = require('redis');

// Import Routes
const formRoutes = require('./routes/forms');
const responseRoutes = require('./routes/responses');
const authRoutes = require('./routes/auth');
const chatRoutes = require('./routes/chat'); // Re-import chat routes

// Import Middleware
const errorHandler = require('./middleware/errorHandler');
// const asyncHandler = require('./middleware/asyncHandler'); // Uncomment if used directly here, often only needed in controllers

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

// Redis client setup
const redisClient = Redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Middleware
app.use(cors());
app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Connected to MongoDB')) // Avoid logging credentials if present
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    // Exit process with failure in case of DB connection error during startup
    process.exit(1);
  });

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('join-form-session', (formId) => {
    socket.join(`form-${formId}`);
  });

  socket.on('form-update', (data) => {
    io.to(`form-${data.formId}`).emit('form-updated', data);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Routes
app.use('/api/forms', formRoutes);
app.use('/api/responses', responseRoutes); // Assuming independent routes
app.use('/api/auth', authRoutes); // Use the imported auth routes
app.use('/api/chats', chatRoutes); // Mount chat routes under /api/chats

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Start server
const server = httpServer.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.error(`Unhandled Rejection: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.error(`Uncaught Exception: ${err.message}`);
    server.close(() => process.exit(1));
}); 