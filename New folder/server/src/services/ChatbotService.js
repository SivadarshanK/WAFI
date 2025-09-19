const natural = require('natural');
const axios = require('axios');
const nlp = require('compromise');
const Form = require('../models/Form');
const Response = require('../models/Response');
const chrono = require('chrono-node');

class ChatbotService {
  constructor() {
    this.tokenizer = new natural.WordTokenizer();
    this.TfIdf = natural.TfIdf;
    this.classifier = new natural.BayesClassifier();
  }

  async initializeFormChatbot(formId) {
    console.log('hEre');
    const form = await Form.findById(formId);
    if (!form) {
      throw new Error('Form not found');
    }

    // Initialize form-specific classifier
    this.classifier = new natural.BayesClassifier();

    // Train classifier with form questions and expected responses
    form.questions.forEach(question => {
      this.classifier.addDocument(question.question, question.id);
      
      // Add training data from question options if available
      if (question.options && question.options.length > 0) {
        question.options.forEach(option => {
          this.classifier.addDocument(option, question.id);
        });
      }
    });

    this.classifier.train();
    return this.classifier;
  }

  async extractFields(text) {
    try {
      const response = await axios.post("http://localhost:8000/extract", {
        text: text
      });

      const data = response.data;
      console.log(response);
      console.log("Extracted Fields:", data);
      return data;
    } catch (error) {
      console.error("Error extracting fields:", error);
      throw new Error("Failed to extract fields from text");
    }
  }

  async processUserInput(form, response, userInput) {
    if (!form || !response) {
      throw new Error('Form or response object missing in processUserInput');
    }

    // Extract entities using the Python NER model
    const entities = await this.extractFields(userInput);
    const intent = this.classifier.classify(userInput);

    // Handle ambiguity
    const ambiguityResponse = this.handleAmbiguity(entities);
    if (ambiguityResponse) {
      return ambiguityResponse;
    }

    // Retrieve the conversational question
    const questionIndex = form.questions.findIndex(q => q.id === intent);
    const conversationalQuestion = form.conversationalDialogues[questionIndex];

    // Validate and process the answer
    const processedAnswer = await this.processAnswer(form.questions[questionIndex], entities, userInput);

    // Update response
    response.answers.push({
      questionId: form.questions[questionIndex].id,
      value: processedAnswer.value,
      confidence: processedAnswer.confidence,
      metadata: processedAnswer.metadata
    });

    // Add to conversation history
    await response.addConversationEntry('user', userInput, {
      intent,
      entities
    });

    // Generate next question or confirmation
    const nextAction = await this.determineNextAction(form, response);

    await response.save();

    return {
      type: nextAction.type,
      message: nextAction.message,
      formUpdate: nextAction.formUpdate
    };
  }

  extractEntities(doc) {
    const entities = {
      names: doc.people().out('array'),
      dates: chrono.parseDate(doc.text()),
      numbers: doc.numbers().out('array'),
      places: doc.places().out('array')
    };
    return entities;
  }

  async processAnswer(question, entities, rawInput) {
    let value = rawInput;
    let confidence = 1.0;
    const metadata = {};

    switch (question.type) {
      case 'multiple-choice':
        value = this.processMultipleChoice(question, rawInput);
        break;
      case 'date':
        value = this.processDate(entities.dates[0]);
        break;
      case 'number':
        value = this.processNumber(entities.numbers[0]);
        break;
      default:
        value = rawInput;
    }

    // Calculate confidence based on validation
    confidence = this.calculateConfidence(question, value, entities);

    return {
      value,
      confidence,
      metadata
    };
  }

  async determineNextAction(form, response) {
    const answeredQuestions = new Set(response.answers.map(a => a.questionId));
    const unansweredRequired = form.questions.filter(q => 
      q.required && !answeredQuestions.has(q.id)
    );

    if (unansweredRequired.length > 0) {
      const nextQuestionIndex = form.questions.findIndex(q => q.id === unansweredRequired[0].id);
      const nextConversationalQuestion = form.conversationalDialogues[nextQuestionIndex];
      return {
        type: 'question',
        message: nextConversationalQuestion,
        formUpdate: {
          currentQuestion: unansweredRequired[0].id
        }
      };
    }

    // All required questions answered, generate summary
    const summary = await this.generateSummary(form, response);
    return {
      type: 'summary',
      message: 'Here\'s a summary of your responses. Would you like to submit the form?',
      formUpdate: {
        summary
      }
    };
  }

  async generateSummary(form, response) {
    let summary = 'Here\'s what I understood:\n\n';
    
    for (const answer of response.answers) {
      const question = form.questions.find(q => q.id === answer.questionId);
      if (question) {
        summary += `${question.question}: ${answer.value}\n`;
      }
    }

    return summary;
  }

  calculateConfidence(question, value, entities) {
    // Implement confidence calculation based on:
    // 1. Question type validation
    // 2. Entity extraction success
    // 3. Value format validation
    // 4. Context relevance
    
    let confidence = 1.0;

    // Example confidence adjustments
    if (question.type === 'date' && !entities.dates.length) {
      confidence *= 0.5;
    }
    if (question.type === 'number' && !entities.numbers.length) {
      confidence *= 0.5;
    }

    return confidence;
  }

  // Enhance question phrasing to be more conversational
  enhanceQuestionPhrasing(question) {
    switch (question.type) {
      case 'text':
        return `Could you please tell me your ${question.question.toLowerCase()}?`;
      case 'number':
        return `What is your ${question.question.toLowerCase()}?`;
      default:
        return question.question;
    }
  }

  // Handle ambiguity by checking confidence and asking follow-up questions
  handleAmbiguity(entities, confidenceThreshold = 0.7) {
    if (entities.length === 0 || entities.some(entity => entity.confidence < confidenceThreshold)) {
      return {
        type: 'clarification',
        message: 'I\'m not sure I understood. Could you please clarify?'
      };
    }
    return null;
  }
}

module.exports = new ChatbotService(); 