// Error handling middleware
const errorHandler = (err, req, res, next) => {
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    user: req.user?.id,
    timestamp: new Date().toISOString()
  });

  // Default error
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let error = 'Server Error';

  // Handle specific error types
  switch (err.name) {
    case 'ValidationError':
      statusCode = 400;
      error = 'Validation Error';
      message = err.message;
      break;

    case 'CastError':
      statusCode = 400;
      error = 'Invalid ID';
      message = 'The provided ID is invalid';
      break;

    case 'JsonWebTokenError':
      statusCode = 401;
      error = 'Invalid Token';
      message = 'The provided token is invalid';
      break;

    case 'TokenExpiredError':
      statusCode = 401;
      error = 'Token Expired';
      message = 'Your session has expired. Please log in again';
      break;

    case 'MulterError':
      statusCode = 400;
      error = 'File Upload Error';
      switch (err.code) {
        case 'LIMIT_FILE_SIZE':
          message = 'File size too large. Maximum size is 10MB';
          break;
        case 'LIMIT_FILE_COUNT':
          message = 'Too many files uploaded';
          break;
        case 'LIMIT_UNEXPECTED_FILE':
          message = 'Unexpected file field';
          break;
        default:
          message = 'File upload error';
      }
      break;

    case 'SequelizeValidationError':
    case 'SequelizeUniqueConstraintError':
      statusCode = 400;
      error = 'Database Validation Error';
      message = err.errors?.[0]?.message || 'Validation failed';
      break;

    case 'SequelizeForeignKeyConstraintError':
      statusCode = 400;
      error = 'Reference Error';
      message = 'Referenced record does not exist';
      break;

    case 'OpenAIError':
      statusCode = 503;
      error = 'AI Service Error';
      message = 'AI service is temporarily unavailable. Please try again later.';
      break;

    case 'StripeError':
      statusCode = 400;
      error = 'Payment Error';
      message = err.message || 'Payment processing error';
      break;
  }

  // Handle PostgreSQL specific errors
  if (err.code) {
    switch (err.code) {
      case '23505': // unique_violation
        statusCode = 409;
        error = 'Duplicate Entry';
        message = 'A record with this information already exists';
        break;
      case '23503': // foreign_key_violation
        statusCode = 400;
        error = 'Reference Error';
        message = 'Referenced record does not exist';
        break;
      case '23502': // not_null_violation
        statusCode = 400;
        error = 'Missing Required Field';
        message = 'A required field is missing';
        break;
      case '42P01': // undefined_table
        statusCode = 500;
        error = 'Database Error';
        message = 'Database table not found';
        break;
      case '42703': // undefined_column
        statusCode = 500;
        error = 'Database Error';
        message = 'Database column not found';
        break;
    }
  }

  // Handle rate limiting errors
  if (err.status === 429) {
    statusCode = 429;
    error = 'Too Many Requests';
    message = 'Rate limit exceeded. Please try again later.';
  }

  // Create error response
  const errorResponse = {
    error,
    message,
    statusCode,
    timestamp: new Date().toISOString(),
    path: req.originalUrl,
    method: req.method
  };

  // Add additional details in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
    errorResponse.details = err;
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
};

// Custom error class
class AppError extends Error {
  constructor(message, statusCode = 500, error = 'Application Error') {
    super(message);
    this.statusCode = statusCode;
    this.error = error;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Async error wrapper
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Validation error helper
const createValidationError = (message, field = null) => {
  const error = new AppError(message, 400, 'Validation Error');
  error.field = field;
  return error;
};

// Not found error helper
const createNotFoundError = (resource = 'Resource') => {
  return new AppError(`${resource} not found`, 404, 'Not Found');
};

// Unauthorized error helper
const createUnauthorizedError = (message = 'Unauthorized access') => {
  return new AppError(message, 401, 'Unauthorized');
};

// Forbidden error helper
const createForbiddenError = (message = 'Access forbidden') => {
  return new AppError(message, 403, 'Forbidden');
};

module.exports = {
  errorHandler,
  AppError,
  asyncHandler,
  createValidationError,
  createNotFoundError,
  createUnauthorizedError,
  createForbiddenError
};
