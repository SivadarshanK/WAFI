const ChatbotService = require('../services/ChatbotService');
const Form = require('../models/Form');
const Response = require('../models/Response');

const chatController = {
  async startChat(req, res) {
    try {
      const { formId } = req.params;
      const form = await Form.findById(formId);
      
      if (!form) {
        return res.status(404).json({
          success: false,
          message: 'Form not found'
        });
      }

      // Initialize chatbot for this form
      await ChatbotService.initializeFormChatbot(formId);

      // Create new response
      const response = new Response({
        formId: formId,
        submittedBy: req.user ? req.user.id : null,
        status: 'in-progress'
      });

      await response.save();

      // Get first question
      const firstQuestion = form.questions.find(q => q.required) || form.questions[0];
      const converstaionalDialogues = form.conversationalDialogues[0];

      return res.json({
        success: true,
        data: {
          responseId: response._id,
          message: converstaionalDialogues,
          formUpdate: {
            currentQuestion: firstQuestion.id
          }
        }
      });
    } catch (error) {
      console.error('Start chat error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error starting chat session'
      });
    }
  },

  async processMessage(req, res) {
    try {
      // form and response objects are attached by checkResponseAccess middleware
      const { form, response } = req; 
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({
          success: false,
          message: 'Message is required'
        });
      }

      // Pass the form and response objects directly to the service
      const result = await ChatbotService.processUserInput(form, response, message);

      return res.json({
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Process message error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error processing message'
      });
    }
  },

  async getChatHistory(req, res) {
    try {
      const { responseId } = req.params;
      const response = await Response.findById(responseId)
        .populate('form', 'title questions');

      if (!response) {
        return res.status(404).json({
          success: false,
          message: 'Chat history not found'
        });
      }

      // Check if user has permission to view this chat history
      const form = response.form;
      if (form.settings.requireLogin && !req.user) {
        return res.status(403).json({
          success: false,
          message: 'Login required to view chat history'
        });
      }

      return res.json({
        success: true,
        data: {
          conversationHistory: response.conversationHistory,
          answers: response.answers,
          status: response.status
        }
      });
    } catch (error) {
      console.error('Get chat history error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error retrieving chat history'
      });
    }
  },

  async submitResponse(req, res) {
    try {
      const { responseId } = req.params;
      const response = await Response.findById(responseId)
        .populate('formId');

      if (!response) {
        return res.status(404).json({
          success: false,
          message: 'Response not found'
        });
      }

      // Validate all required questions are answered
      const form = response.form;
      const answeredQuestions = new Set(response.answers.map(a => a.questionId));
      const unansweredRequired = form.questions.filter(q => 
        q.required && !answeredQuestions.has(q.id)
      );

      if (unansweredRequired.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Please answer all required questions',
          unansweredQuestions: unansweredRequired.map(q => q.question)
        });
      }

      // Generate final summary
      const summary = await ChatbotService.generateSummary(form, response);
      
      // Update response status
      response.status = 'completed';
      response.summary = summary;
      await response.save();

      return res.json({
        success: true,
        data: {
          message: 'Response submitted successfully',
          summary
        }
      });
    } catch (error) {
      console.error('Submit response error:', error);
      return res.status(500).json({
        success: false,
        message: 'Error submitting response'
      });
    }
  }
};

module.exports = chatController; 