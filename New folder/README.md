# Conversational Form Builder

A dynamic form builder application with integrated conversational AI capabilities. This application allows users to create forms that can interact with respondents through natural language conversations.

## Features

- Dynamic form creation and management
- Real-time form updates
- Conversational AI interface for form filling
- Multi-turn dialogue support
- Context-aware responses
- Form response summarization
- Export capabilities to Excel/CSV

## Tech Stack

### Frontend
- React.js
- Material-UI
- WebSocket client
- Speech recognition API

### Backend
- Node.js
- Express.js
- MongoDB
- Redis
- WebSocket server

### AI/ML Components
- Custom form-specific chatbot
- NLP pipeline
- Context management
- Form field extraction

## Project Structure

```
conversational-form-builder/
├── client/                 # Frontend React application
├── server/                 # Backend Node.js application
├── ai-engine/             # AI/ML components
├── docs/                  # Documentation
└── docker/               # Docker configuration
```

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   # Install backend dependencies
   cd server
   npm install

   # Install frontend dependencies
   cd ../client
   npm install
   ```

3. Set up environment variables:
   - Create `.env` files in both client and server directories
   - Configure MongoDB connection
   - Set up Redis connection
   - Configure AI model parameters

4. Start the development servers:
   ```bash
   # Start backend server
   cd server
   npm run dev

   # Start frontend server
   cd ../client
   npm start
   ```

## Architecture

The application follows a microservices architecture with the following main components:

1. **Form Management Service**
   - Handles form CRUD operations
   - Manages form templates
   - Stores form responses

2. **Conversation Service**
   - Manages chat sessions
   - Handles real-time communication
   - Processes user inputs

3. **AI Engine**
   - Form-specific chatbot generation
   - Context management
   - Response generation
   - Field extraction and validation

4. **Storage Service**
   - MongoDB for form data
   - Redis for caching
   - File storage for exports

## License

MIT License 