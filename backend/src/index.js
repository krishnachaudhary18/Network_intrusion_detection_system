/**
 * Polaris NIDS — Express Server Entry Point
 * Initializes middleware, routes, WebSocket, and starts the HTTP server.
 */

const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const env = require('./config/env');
const { requestIdMiddleware, errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { initWebSocketServer, getClientCount } = require('./websocket/alertStream');

// Import routes
const detectionRoutes = require('./routes/detection');
const modelRoutes = require('./routes/models');

// ============================================
// Create Express app
// ============================================
const app = express();

// ============================================
// Middleware
// ============================================

// Request ID tracking (Polaris NIDS Error & Audit contract)
app.use(requestIdMiddleware);

// Security headers
app.use(helmet({ contentSecurityPolicy: false }));

// CORS
app.use(cors({
  origin: [env.FRONTEND_URL, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true,
}));

// Request logging
app.use(morgan(env.isDev ? 'dev' : 'combined'));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting (100 requests per minute per IP)
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many requests, please try again later.' } },
});
app.use('/api/', limiter);

// ============================================
// Routes
// ============================================

// Root health check
app.get('/', (req, res) => {
  res.json({
    name: 'Polaris NIDS Backend API',
    version: '1.0.0',
    status: 'running',
    ws_clients: getClientCount(),
    endpoints: {
      detect_csv: 'POST /api/v1/detect',
      detect_json: 'POST /api/v1/detect/json',
      alerts: 'GET /api/v1/alerts',
      alert_stats: 'GET /api/v1/alerts/stats',
      model_health: 'GET /api/v1/models/health',
      model_info: 'GET /api/v1/models/info',
      ws_stream: 'WS /api/v1/alerts/stream',
    },
  });
});

// API routes
app.use('/api/v1', detectionRoutes);
app.use('/api/v1/models', modelRoutes);

// 404 handler
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// ============================================
// Start Server
// ============================================
const server = http.createServer(app);

// Initialize WebSocket on the same HTTP server
initWebSocketServer(server);

if (process.env.NODE_ENV !== 'test' && require.main === module) {
  server.listen(env.BACKEND_PORT, env.BACKEND_HOST, () => {
    console.log('');
    console.log('='.repeat(60));
    console.log('🛡️  Polaris NIDS — Backend API');
    console.log('='.repeat(60));
    console.log(`  Environment:  ${env.NODE_ENV}`);
    console.log(`  HTTP Server:  http://${env.BACKEND_HOST}:${env.BACKEND_PORT}`);
    console.log(`  WebSocket:    ws://${env.BACKEND_HOST}:${env.BACKEND_PORT}/api/v1/alerts/stream`);
    console.log(`  ML Service:   ${env.ML_SERVICE_URL}`);
    console.log('='.repeat(60));
    console.log('');
  });
}

module.exports = { app, server };
