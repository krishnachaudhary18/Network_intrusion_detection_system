/**
 * Polaris NIDS — In-Memory Alert Store
 * Simple in-memory data store for alerts (no PostgreSQL dependency).
 * Designed with the same interface as a DB adapter for easy migration.
 */

const crypto = require('crypto');

class AlertStore {
  constructor() {
    /** @type {Map<string, object>} */
    this.alerts = new Map();
    this._idCounter = 0;
  }

  /**
   * Generate a unique alert ID.
   * @returns {string}
   */
  _generateId() {
    this._idCounter++;
    return `alert_${Date.now()}_${this._idCounter}`;
  }

  /**
   * Create and store a new alert.
   * @param {object} alertData - Alert data to store.
   * @returns {object} The created alert with id and timestamp.
   */
  create(alertData) {
    const id = this._generateId();
    const alert = {
      id,
      timestamp: new Date().toISOString(),
      ...alertData,
    };
    this.alerts.set(id, alert);
    return alert;
  }

  /**
   * Create multiple alerts in bulk.
   * @param {object[]} alertsData - Array of alert data objects.
   * @returns {object[]} Created alerts.
   */
  createBulk(alertsData) {
    return alertsData.map((data) => this.create(data));
  }

  /**
   * Find alert by ID.
   * @param {string} id
   * @returns {object|null}
   */
  findById(id) {
    return this.alerts.get(id) || null;
  }

  /**
   * Find all alerts with optional filtering and pagination.
   * @param {object} options
   * @param {string} [options.verdict] - Filter by combined_verdict.
   * @param {string} [options.severity] - Filter by severity.
   * @param {number} [options.page=1] - Page number.
   * @param {number} [options.limit=50] - Items per page.
   * @param {string} [options.sortBy='timestamp'] - Sort field.
   * @param {string} [options.sortOrder='desc'] - Sort order.
   * @returns {{ alerts: object[], total: number, page: number, limit: number, totalPages: number }}
   */
  findAll({ verdict, severity, page = 1, limit = 50, sortBy = 'timestamp', sortOrder = 'desc' } = {}) {
    let results = Array.from(this.alerts.values());

    // Filter
    if (verdict) {
      results = results.filter((a) => a.combined_verdict === verdict);
    }
    if (severity) {
      results = results.filter((a) => a.severity === severity);
    }

    // Sort
    results.sort((a, b) => {
      const aVal = a[sortBy] || '';
      const bVal = b[sortBy] || '';
      if (sortOrder === 'desc') return aVal > bVal ? -1 : aVal < bVal ? 1 : 0;
      return aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    });

    // Paginate
    const total = results.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const paged = results.slice(offset, offset + limit);

    return { alerts: paged, total, page, limit, totalPages };
  }

  /**
   * Get aggregate statistics.
   * @returns {object}
   */
  getStats() {
    const all = Array.from(this.alerts.values());
    const total = all.length;

    const byVerdict = { NORMAL: 0, ATTACK: 0, SUSPICIOUS: 0 };
    const bySeverity = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    const byCategory = {};

    // Timeline: last 24h in 1-hour buckets
    const now = Date.now();
    const timeline = [];
    for (let i = 23; i >= 0; i--) {
      const hourStart = now - (i + 1) * 3600000;
      const hourEnd = now - i * 3600000;
      const hourLabel = new Date(hourEnd).toISOString().slice(11, 16);
      const count = all.filter((a) => {
        const t = new Date(a.timestamp).getTime();
        return t >= hourStart && t < hourEnd;
      }).length;
      timeline.push({ time: hourLabel, count });
    }

    for (const alert of all) {
      byVerdict[alert.combined_verdict] = (byVerdict[alert.combined_verdict] || 0) + 1;
      bySeverity[alert.severity] = (bySeverity[alert.severity] || 0) + 1;
      if (alert.rf_prediction) {
        byCategory[alert.rf_prediction] = (byCategory[alert.rf_prediction] || 0) + 1;
      }
    }

    return { total, byVerdict, bySeverity, byCategory, timeline };
  }

  /**
   * Clear all alerts.
   */
  clear() {
    this.alerts.clear();
    this._idCounter = 0;
  }
}

// Singleton instance
const alertStore = new AlertStore();

module.exports = { AlertStore, alertStore };
