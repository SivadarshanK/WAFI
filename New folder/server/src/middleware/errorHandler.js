const ErrorResponse = require('../utils/errorResponse');

const errorHandler = (err, req, res, next) => {
  let error = { ...err }; // Create a copy of the error object

  error.message = err.message; // Copy message property

  // Log to console for the developer
  console.error('--- Error Handler ---');
  console.error(err.stack);
  console.error('---------------------');

  // Mongoose Bad ObjectId (CastError)
  if (err.name === 'CastError') {
    const message = `Resource not found with id ${err.value}`; // More specific message
    error = new ErrorResponse(message, 404);
  }

  // Mongoose Duplicate Key (code 11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = Object.values(err.keyValue)[0];
    const message = `Duplicate field value entered: '${field}' must be unique. Value: '${value}'`;
    error = new ErrorResponse(message, 400);
  }

  // Mongoose Validation Error (ValidationError)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    const message = `Validation Error: ${messages.join('. ')}`;
    error = new ErrorResponse(message, 400);
  }

  // JWT Errors (can add more specific checks if needed)
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token. Please log in again.';
    error = new ErrorResponse(message, 401);
  }
  if (err.name === 'TokenExpiredError') {
    const message = 'Your session has expired. Please log in again.';
    error = new ErrorResponse(message, 401);
  }

  // Default to 500 server error if it's not a specific ErrorResponse
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Server Error',
  });
};

module.exports = errorHandler; 