/**
 * Polaris NIDS — API Client
 * Axios client for communicating with the Express backend.
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000, // 2 min for large CSV uploads
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.error?.message
      || error.response?.data?.detail
      || error.message
      || 'An unexpected error occurred';
    console.error('[API Error]', message);
    return Promise.reject(new Error(message));
  }
);

/**
 * Upload CSV file for intrusion detection.
 * @param {File} file - CSV file to analyze.
 * @param {Function} [onProgress] - Upload progress callback.
 * @returns {Promise<object>} Detection results.
 */
export async function detectCSV(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await api.post('/detect', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: onProgress
      ? (e) => onProgress(Math.round((e.loaded * 100) / (e.total || 1)))
      : undefined,
  });
  return response.data;
}

/**
 * Submit records as JSON for detection.
 * @param {object[]} records - Traffic feature records.
 * @returns {Promise<object>} Detection results.
 */
export async function detectJSON(records) {
  const response = await api.post('/detect/json', { records });
  return response.data;
}

/**
 * Get paginated alert history.
 * @param {object} params - Query params (verdict, severity, page, limit).
 * @returns {Promise<object>} Paginated alerts.
 */
export async function getAlerts(params = {}) {
  const response = await api.get('/alerts', { params });
  return response.data;
}

/**
 * Get aggregate alert statistics.
 * @returns {Promise<object>} Alert stats.
 */
export async function getAlertStats() {
  const response = await api.get('/alerts/stats');
  return response.data;
}

/**
 * Get ML model health status.
 * @returns {Promise<object>} Health response.
 */
export async function getModelHealth() {
  const response = await api.get('/models/health');
  return response.data;
}

/**
 * Get ML model info.
 * @returns {Promise<object>} Model metadata.
 */
export async function getModelInfo() {
  const response = await api.get('/models/info');
  return response.data;
}

/**
 * Start simulated live traffic feed (UC-002).
 * @param {number} [intervalMs=1500] - Interval between packet bursts.
 * @returns {Promise<object>}
 */
export async function startLiveFeed(intervalMs = 1500) {
  const response = await api.post('/feed/start', { intervalMs });
  return response.data;
}

/**
 * Stop simulated live traffic feed.
 * @returns {Promise<object>}
 */
export async function stopLiveFeed() {
  const response = await api.post('/feed/stop');
  return response.data;
}

/**
 * Get current simulation status.
 * @returns {Promise<object>}
 */
export async function getFeedStatus() {
  const response = await api.get('/feed/status');
  return response.data;
}

/**
 * Get evaluation metrics for both models (BR-007).
 * @returns {Promise<object>}
 */
export async function getModelMetrics() {
  const response = await api.get('/model-metrics');
  return response.data;
}

export default api;
