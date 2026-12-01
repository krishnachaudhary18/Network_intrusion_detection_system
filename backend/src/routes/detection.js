/**
 * Polaris NIDS — Detection Routes
 * Handles CSV upload, ML prediction, alert storage, and WebSocket broadcasting.
 */

const express = require('express');
const multer = require('multer');
const { parse } = require('csv-parse/sync');
const crypto = require('crypto');

const path = require('path');
const fs = require('fs');

const { asyncHandler } = require('../middleware/errorHandler');
const mlService = require('../services/mlService');
const alertService = require('../services/alertService');
const simulationService = require('../services/simulationService');
const { broadcastAlerts } = require('../websocket/alertStream');
const env = require('../config/env');

const router = express.Router();

// Configure multer for CSV upload (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_CSV_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'), false);
    }
  },
});

/**
 * NSL-KDD column names (41 features + label + difficulty).
 * Used to map headerless CSV rows.
 */
const NSL_KDD_COLUMNS = [
  'duration', 'protocol_type', 'service', 'flag', 'src_bytes',
  'dst_bytes', 'land', 'wrong_fragment', 'urgent', 'hot',
  'num_failed_logins', 'logged_in', 'num_compromised', 'root_shell',
  'su_attempted', 'num_root', 'num_file_creations', 'num_shells',
  'num_access_files', 'num_outbound_cmds', 'is_host_login',
  'is_guest_login', 'count', 'srv_count', 'serror_rate',
  'srv_serror_rate', 'rerror_rate', 'srv_rerror_rate', 'same_srv_rate',
  'diff_srv_rate', 'srv_diff_host_rate', 'dst_host_count',
  'dst_host_srv_count', 'dst_host_same_srv_rate', 'dst_host_diff_srv_rate',
  'dst_host_same_src_port_rate', 'dst_host_srv_diff_host_rate',
  'dst_host_serror_rate', 'dst_host_srv_serror_rate',
  'dst_host_rerror_rate', 'dst_host_srv_rerror_rate',
];

/**
 * Feature columns expected by the ML service (41 features, no label/difficulty).
 */
const FEATURE_COLUMNS = NSL_KDD_COLUMNS;

/**
 * Categorical features (kept as strings).
 */
const CATEGORICAL = new Set(['protocol_type', 'service', 'flag']);

/**
 * Parse CSV buffer into an array of feature objects.
 * Supports both header and headerless CSVs.
 */
function parseCSV(buffer) {
  const content = buffer.toString('utf-8');

  // Detect if CSV has a header row
  const firstLine = content.split('\n')[0].trim();
  const hasHeader = firstLine.includes('duration') || firstLine.includes('protocol_type');

  let rows;
  if (hasHeader) {
    rows = parse(content, { columns: true, skip_empty_lines: true, trim: true });
  } else {
    // Headerless — assign NSL-KDD column names
    rows = parse(content, { columns: false, skip_empty_lines: true, trim: true });
    rows = rows.map((row) => {
      const obj = {};
      for (let i = 0; i < Math.min(row.length, NSL_KDD_COLUMNS.length); i++) {
        obj[NSL_KDD_COLUMNS[i]] = row[i];
      }
      return obj;
    });
  }

  // Convert numeric strings to numbers (except categoricals)
  return rows.map((row) => {
    const record = {};
    for (const col of FEATURE_COLUMNS) {
      if (row[col] === undefined) continue;
      if (CATEGORICAL.has(col)) {
        record[col] = String(row[col]);
      } else {
        record[col] = parseFloat(row[col]) || 0;
      }
    }
    return record;
  });
}

/**
 * POST /api/v1/detect
 * Upload CSV file, run ML prediction, store alerts, broadcast via WS.
 */
router.post(
  '/detect',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: { message: 'No CSV file uploaded. Use field name "file".' } });
    }

    console.log(`[DETECT] Processing CSV: ${req.file.originalname} (${req.file.size} bytes)`);

    // Parse CSV
    const records = parseCSV(req.file.buffer);
    if (records.length === 0) {
      return res.status(400).json({ error: { message: 'CSV file is empty or has no valid records.' } });
    }

    console.log(`[DETECT] Parsed ${records.length} records, sending to ML service...`);

    // Call ML service
    const predictionResponse = await mlService.predict(records);

    // Store alerts
    const batchId = crypto.randomUUID();
    const storedAlerts = alertService.processAndStorePredictions(
      predictionResponse, batchId, records
    );

    // Broadcast via WebSocket
    broadcastAlerts(storedAlerts, {
      total_records: predictionResponse.total_records,
      attack_count: predictionResponse.attack_count,
      normal_count: predictionResponse.normal_count,
      suspicious_count: predictionResponse.suspicious_count,
      batch_id: batchId,
    });

    console.log(
      `[DETECT] Complete: ${predictionResponse.total_records} records → ` +
      `${predictionResponse.attack_count} attacks, ` +
      `${predictionResponse.suspicious_count} suspicious, ` +
      `${predictionResponse.normal_count} normal`
    );

    res.json({
      batch_id: batchId,
      ...predictionResponse,
      alerts: storedAlerts,
    });
  })
);

/**
 * POST /api/v1/detect/json
 * Submit traffic records as JSON (alternative to CSV upload).
 */
router.post(
  '/detect/json',
  asyncHandler(async (req, res) => {
    const { records } = req.body;

    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: { message: 'Request body must contain a non-empty "records" array.' } });
    }

    console.log(`[DETECT] Processing ${records.length} JSON records...`);

    // Call ML service
    const predictionResponse = await mlService.predict(records);

    // Store alerts
    const batchId = crypto.randomUUID();
    const storedAlerts = alertService.processAndStorePredictions(
      predictionResponse, batchId, records
    );

    // Broadcast via WebSocket
    broadcastAlerts(storedAlerts, {
      total_records: predictionResponse.total_records,
      attack_count: predictionResponse.attack_count,
      normal_count: predictionResponse.normal_count,
      suspicious_count: predictionResponse.suspicious_count,
      batch_id: batchId,
    });

    res.json({
      batch_id: batchId,
      ...predictionResponse,
      alerts: storedAlerts,
    });
  })
);

/**
 * GET /api/v1/alerts
 * Paginated alert history with optional filtering.
 */
router.get(
  '/alerts',
  asyncHandler(async (req, res) => {
    const result = alertService.getAlerts(req.query);
    res.json(result);
  })
);

/**
 * GET /api/v1/alerts/stats
 * Aggregate alert statistics.
 */
router.get(
  '/alerts/stats',
  asyncHandler(async (req, res) => {
    const stats = alertService.getStats();
    res.json(stats);
  })
);

/**
 * GET /api/v1/alerts/:id
 * Get a single alert by ID.
 */
router.get(
  '/alerts/:id',
  asyncHandler(async (req, res) => {
    const alert = alertService.getAlertById(req.params.id);
    if (!alert) {
      return res.status(404).json({ error: { message: 'Alert not found' } });
    }
    res.json(alert);
  })
);

/**
 * POST /api/v1/traffic/upload
 * Alias for /detect as specified in Polaris NIDS BRD (BR-001).
 */
router.post('/traffic/upload', upload.single('file'), (req, res, next) => {
  router.handle({ ...req, url: '/detect' }, res, next);
});

/**
 * POST /api/v1/feed/start
 * Starts the continuous simulated live traffic feed (UC-002).
 */
router.post(
  '/feed/start',
  asyncHandler(async (req, res) => {
    const intervalMs = parseInt(req.body?.intervalMs, 10) || 1500;
    const result = simulationService.start(intervalMs);
    res.json(result);
  })
);

/**
 * POST /api/v1/feed/stop
 * Stops the continuous simulated live traffic feed.
 */
router.post(
  '/feed/stop',
  asyncHandler(async (_req, res) => {
    const result = simulationService.stop();
    res.json(result);
  })
);

/**
 * GET /api/v1/feed/status
 * Returns current status of simulated live feed.
 */
router.get(
  '/feed/status',
  asyncHandler(async (_req, res) => {
    const status = simulationService.getStatus();
    res.json(status);
  })
);

/**
 * GET /api/v1/model-metrics
 * Returns versioned evaluation metadata (Accuracy, F1, Detection Rate, False Alarm Rate, RMSE)
 * as specified in BR-007 / TR-011.
 */
router.get(
  '/model-metrics',
  asyncHandler(async (_req, res) => {
    const metricsPath = path.resolve(__dirname, '../../../training/artifacts/model_comparison.json');
    if (fs.existsSync(metricsPath)) {
      const data = JSON.parse(fs.readFileSync(metricsPath, 'utf-8'));
      return res.json({
        modelVersion: 'v1.0.0',
        datasetVersion: 'NSL-KDD-2009',
        evaluatedAt: '2026-09-23',
        ...data,
      });
    }

    // Default metrics fallback
    res.json({
      modelVersion: 'v1.0.0',
      datasetVersion: 'NSL-KDD-2009',
      summary: {
        rf_accuracy: 0.7457,
        rf_f1_macro: 0.5089,
        ae_accuracy: 0.6854,
        ae_f1: 0.6447,
        ae_detection_rate: 0.5013,
        ae_false_alarm_rate: 0.0713,
      },
    });
  })
);

module.exports = router;
