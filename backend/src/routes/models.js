/**
 * Polaris NIDS — Model Info Routes
 * Proxies ML service health and provides model metadata.
 */

const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const mlService = require('../services/mlService');

const router = express.Router();

/**
 * GET /api/v1/models/health
 * Proxy ML service health check.
 */
router.get(
  '/health',
  asyncHandler(async (req, res) => {
    const health = await mlService.checkHealth();
    res.json(health);
  })
);

/**
 * GET /api/v1/models/info
 * Returns static model metadata.
 */
router.get(
  '/info',
  asyncHandler(async (req, res) => {
    const health = await mlService.checkHealth();
    res.json({
      models: [
        {
          name: 'Random Forest',
          type: 'Supervised Classifier',
          purpose: 'Classify attacks into categories (Normal, DoS, Probe, R2L, U2R)',
          training_data: 'NSL-KDD (labeled)',
          status: health.rf_model,
        },
        {
          name: 'Autoencoder',
          type: 'Unsupervised Anomaly Detector',
          purpose: 'Detect novel/unknown attacks via reconstruction error (RMSE)',
          training_data: 'NSL-KDD (normal traffic only)',
          status: health.ae_model,
        },
      ],
      classes: ['dos', 'normal', 'probe', 'r2l', 'u2r'],
      verdict_rules: {
        NORMAL: 'RF predicts Normal AND AE RMSE < threshold',
        ATTACK: 'RF predicts an attack class',
        SUSPICIOUS: 'RF predicts Normal BUT AE RMSE ≥ threshold (potential novel attack)',
      },
      service_status: health.status,
    });
  })
);

module.exports = router;
