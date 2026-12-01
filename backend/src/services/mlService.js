/**
 * Polaris NIDS — ML Service HTTP Client
 * Communicates with the FastAPI ML service for predictions and health checks.
 */

const axios = require('axios');
const env = require('../config/env');

const mlClient = axios.create({
  baseURL: env.ML_SERVICE_URL,
  timeout: 60000, // 60s timeout for large batch predictions
  headers: { 'Content-Type': 'application/json' },
});

/**
 * Send traffic records to the ML service for prediction.
 * @param {object[]} records - Array of traffic feature objects.
 * @returns {Promise<object>} Prediction response with predictions array and summary.
 */
async function predict(records) {
  try {
    const response = await mlClient.post('/predict', { records });
    return response.data;
  } catch (error) {
    if (error.response) {
      const detail = error.response.data?.detail || error.response.statusText;
      const err = new Error(`ML Service error (${error.response.status}): ${detail}`);
      err.statusCode = error.response.status === 503 ? 503 : 502;
      throw err;
    }
    const err = new Error(`ML Service unreachable: ${error.message}`);
    err.statusCode = 503;
    throw err;
  }
}

/**
 * Check ML service health status.
 * @returns {Promise<object>} Health response with model load status.
 */
async function checkHealth() {
  try {
    const response = await mlClient.get('/health');
    return response.data;
  } catch (error) {
    return {
      status: 'unreachable',
      models_loaded: false,
      rf_model: 'unknown',
      ae_model: 'unknown',
      error: error.message,
    };
  }
}

module.exports = { predict, checkHealth };
