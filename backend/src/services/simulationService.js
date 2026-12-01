/**
 * Polaris NIDS — Simulation Service
 * Implements UC-002: Simulated Live Traffic Feed.
 * Streams batches of real traffic records through the dual-model ML pipeline
 * and broadcasts alerts via WebSocket in real time.
 */

const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const crypto = require('crypto');

const mlService = require('./mlService');
const alertService = require('./alertService');
const { broadcastAlerts } = require('../websocket/alertStream');

class SimulationService {
  constructor() {
    this.isRunning = false;
    this.intervalId = null;
    this.intervalMs = 1500;
    this.recordsPool = [];
    this.currentIndex = 0;
    this.batchCount = 0;
    this.totalEmitted = 0;

    this._loadPool();
  }

  /**
   * Load traffic records from data/sample_traffic.csv or fallback records.
   */
  _loadPool() {
    try {
      const csvPath = path.resolve(__dirname, '../../../data/sample_traffic.csv');
      if (fs.existsSync(csvPath)) {
        const content = fs.readFileSync(csvPath, 'utf-8');
        const rows = parse(content, { columns: true, skip_empty_lines: true, trim: true });
        this.recordsPool = rows.map((r) => {
          const rec = {};
          for (const key of Object.keys(r)) {
            if (['protocol_type', 'service', 'flag'].includes(key)) {
              rec[key] = String(r[key]);
            } else {
              rec[key] = parseFloat(r[key]) || 0;
            }
          }
          return rec;
        });
        console.log(`[SIMULATION] Loaded ${this.recordsPool.length} records into simulation pool.`);
      }
    } catch (err) {
      console.warn('[SIMULATION] Could not load sample_traffic.csv, using default pool:', err.message);
    }

    if (!this.recordsPool.length) {
      // Fallback synthetic pool if CSV is absent
      this.recordsPool = [
        { duration: 0, protocol_type: 'tcp', service: 'http', flag: 'SF', src_bytes: 215, dst_bytes: 450 },
        { duration: 0, protocol_type: 'tcp', service: 'private', flag: 'S0', src_bytes: 0, dst_bytes: 0, count: 240, srv_count: 18 },
        { duration: 0, protocol_type: 'udp', service: 'domain_u', flag: 'SF', src_bytes: 44, dst_bytes: 130 },
        { duration: 0, protocol_type: 'icmp', service: 'ecr_i', flag: 'SF', src_bytes: 1032, dst_bytes: 0, count: 511 },
        { duration: 1, protocol_type: 'tcp', service: 'telnet', flag: 'SF', src_bytes: 128, dst_bytes: 174, num_failed_logins: 1 },
      ];
    }
  }

  /**
   * Start the simulated live feed.
   * @param {number} [intervalMs=1500] - Emission interval in milliseconds.
   */
  start(intervalMs = 1500) {
    if (this.isRunning) return { status: 'already_running', intervalMs: this.intervalMs };

    this.isRunning = true;
    this.intervalMs = Math.max(500, intervalMs);

    this.intervalId = setInterval(async () => {
      await this._tick();
    }, this.intervalMs);

    console.log(`[SIMULATION] Live traffic feed started (interval: ${this.intervalMs}ms)`);
    return { status: 'started', intervalMs: this.intervalMs };
  }

  /**
   * Stop the simulated live feed.
   */
  stop() {
    if (!this.isRunning) return { status: 'already_stopped' };

    clearInterval(this.intervalId);
    this.intervalId = null;
    this.isRunning = false;

    console.log(`[SIMULATION] Live traffic feed stopped.`);
    return { status: 'stopped', totalEmitted: this.totalEmitted };
  }

  /**
   * Get current simulation state.
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      intervalMs: this.intervalMs,
      batchCount: this.batchCount,
      totalEmitted: this.totalEmitted,
      poolSize: this.recordsPool.length,
    };
  }

  /**
   * Internal tick: take 1-3 records, run ML inference, store and broadcast.
   */
  async _tick() {
    if (!this.isRunning || !this.recordsPool.length) return;

    try {
      // Pick next 1 to 2 records sequentially (wrapping around)
      const count = Math.floor(Math.random() * 2) + 1;
      const records = [];
      for (let i = 0; i < count; i++) {
        records.push(this.recordsPool[this.currentIndex]);
        this.currentIndex = (this.currentIndex + 1) % this.recordsPool.length;
      }

      const predictionResponse = await mlService.predict(records);
      const batchId = `sim_${crypto.randomUUID().slice(0, 8)}`;

      const storedAlerts = alertService.processAndStorePredictions(
        predictionResponse,
        batchId,
        records
      );

      this.batchCount++;
      this.totalEmitted += storedAlerts.length;

      // Broadcast over WebSocket
      broadcastAlerts(storedAlerts, {
        total_records: predictionResponse.total_records,
        attack_count: predictionResponse.attack_count,
        normal_count: predictionResponse.normal_count,
        suspicious_count: predictionResponse.suspicious_count,
        batch_id: batchId,
        source: 'simulated_live_feed',
      });
    } catch (err) {
      console.warn(`[SIMULATION] Feed tick failed: ${err.message}`);
    }
  }
}

// Singleton instance
const simulationService = new SimulationService();

module.exports = simulationService;
