const config = require('../config/env');
const { sendError } = require('../utils/apiResponse');

function notFoundHandler(req, res) {
  return sendError(res, 404, `Endpoint not found: ${req.method} ${req.originalUrl}`, 'NOT_FOUND');
}

function errorHandler(err, req, res, _next) {
  if (!config.isTest && (!err.isOperational || err.statusCode >= 500)) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  }

  // Mongoose duplicate key error
  if (err && err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'record';
    return sendError(res, 409, `A record with this ${field} already exists.`, 'DUPLICATE_KEY');
  }

  // Mongoose cast/validation errors
  if (err && err.name === 'CastError') {
    return sendError(res, 400, 'Invalid identifier supplied.', 'INVALID_ID');
  }
  if (err && err.name === 'ValidationError') {
    const details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, 400, 'Validation failed.', 'VALIDATION_ERROR', details);
  }

  // Multer upload limit errors
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return sendError(res, 400, 'Uploaded image exceeds the 2 MB maximum size.', 'FILE_TOO_LARGE');
  }

  // Invalid JSON body
  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Malformed JSON request body.', 'INVALID_JSON');
  }

  if (err && err.isOperational) {
    return sendError(res, err.statusCode, err.message, err.code, err.details);
  }

  // Safe generic error without stack trace or secrets (SRS 5.4 / 7.2)
  return sendError(res, 500, 'An unexpected error occurred. Please try again later.', 'SERVER_ERROR');
}

module.exports = { notFoundHandler, errorHandler };
