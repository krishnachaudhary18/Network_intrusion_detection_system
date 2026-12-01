/**
 * Polaris NIDS — Error Handling Middleware
 * Global error handler and async route wrapper.
 */

const crypto = require('crypto');
const env = require('../config/env');

/**
 * Middleware to ensure every request has a unique requestId.
 */
function requestIdMiddleware(req, _res, next) {
  req.id = req.headers['x-request-id'] || `req_${crypto.randomUUID().slice(0, 8)}`;
  next();
}

/**
 * Wraps an async route handler to catch rejected promises.
 * @param {Function} fn - Async route handler function.
 * @returns {Function} Express middleware.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Global error handler middleware (must be registered last).
 * Adheres to Polaris NIDS Error Contract: { error: { code, message, requestId } }
 */
function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';
  const requestId = req.id || `req_${crypto.randomUUID().slice(0, 8)}`;

  // Determine error code
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  if (statusCode === 400) code = 'INVALID_TRAFFIC_RECORD';
  if (statusCode === 404) code = 'NOT_FOUND';
  if (statusCode === 429) code = 'RATE_LIMIT_EXCEEDED';
  if (statusCode === 503) code = 'SERVICE_UNAVAILABLE';

  console.error(`[ERROR] [${requestId}] ${req.method} ${req.path} → ${statusCode} (${code}): ${message}`);
  if (env.isDev && err.stack) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      requestId,
      status: statusCode,
    },
  });
}

/**
 * 404 handler for unmatched routes.
 */
function notFoundHandler(req, res) {
  const requestId = req.id || `req_${crypto.randomUUID().slice(0, 8)}`;
  res.status(404).json({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Route not found: ${req.method} ${req.path}`,
      requestId,
      status: 404,
    },
  });
}

module.exports = { requestIdMiddleware, asyncHandler, errorHandler, notFoundHandler };

