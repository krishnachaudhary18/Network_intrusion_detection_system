/**
 * Polaris NIDS — Alert Service
 * Business logic layer for alert persistence and retrieval.
 */

const { alertStore } = require('../config/database');
const { createAlertFromPrediction } = require('../models/Alert');

/**
 * Process ML prediction response and store alerts.
 * @param {object} predictionResponse - Response from ML service.
 * @param {string} batchId - Unique batch identifier.
 * @param {object[]} [rawRecords] - Original raw CSV records for audit trail.
 * @returns {object[]} Stored alert objects.
 */
function processAndStorePredictions(predictionResponse, batchId, rawRecords = []) {
  const alerts = predictionResponse.predictions.map((prediction, index) => {
    const meta = {
      record_index: index,
      batch_id: batchId,
      raw_features: rawRecords[index] || null,
    };
    return createAlertFromPrediction(prediction, meta);
  });

  return alertStore.createBulk(alerts);
}

/**
 * Get paginated alerts with optional filtering.
 * @param {object} query - Query parameters (verdict, severity, page, limit).
 * @returns {object} Paginated result.
 */
function getAlerts(query = {}) {
  return alertStore.findAll({
    verdict: query.verdict,
    severity: query.severity,
    page: parseInt(query.page, 10) || 1,
    limit: parseInt(query.limit, 10) || 50,
    sortBy: query.sortBy || 'timestamp',
    sortOrder: query.sortOrder || 'desc',
  });
}

/**
 * Get alert by ID.
 * @param {string} id
 * @returns {object|null}
 */
function getAlertById(id) {
  return alertStore.findById(id);
}

/**
 * Get aggregate statistics.
 * @returns {object}
 */
function getStats() {
  return alertStore.getStats();
}

module.exports = { processAndStorePredictions, getAlerts, getAlertById, getStats };
