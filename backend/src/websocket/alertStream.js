/**
 * Polaris NIDS — WebSocket Alert Stream
 * Real-time alert broadcasting to connected dashboard clients.
 */

const WebSocket = require('ws');

/** @type {WebSocket.Server|null} */
let wss = null;

/**
 * Initialize the WebSocket server on an existing HTTP server.
 * @param {import('http').Server} server - HTTP server instance.
 */
function initWebSocketServer(server) {
  wss = new WebSocket.Server({
    server,
    path: '/api/v1/alerts/stream',
  });

  wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    console.log(`[WS] Client connected from ${clientIp} (total: ${wss.clients.size})`);

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to Polaris NIDS alert stream',
      timestamp: new Date().toISOString(),
    }));

    // Handle client messages (ping/pong, subscription filters, etc.)
    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
        }
      } catch (e) {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      console.log(`[WS] Client disconnected (remaining: ${wss.clients.size})`);
    });

    ws.on('error', (err) => {
      console.error(`[WS] Client error: ${err.message}`);
    });
  });

  console.log('[WS] WebSocket server initialized on /api/v1/alerts/stream');
}

/**
 * Broadcast new alerts to all connected clients.
 * @param {object[]} alerts - Array of alert objects to broadcast.
 * @param {object} summary - Batch summary (total, attack_count, etc.)
 */
function broadcastAlerts(alerts, summary) {
  if (!wss) return;

  const message = JSON.stringify({
    type: 'new_alerts',
    alerts,
    summary,
    timestamp: new Date().toISOString(),
  });

  let sent = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
      sent++;
    }
  });

  if (sent > 0) {
    console.log(`[WS] Broadcast ${alerts.length} alerts to ${sent} clients`);
  }
}

/**
 * Get the number of connected clients.
 * @returns {number}
 */
function getClientCount() {
  return wss ? wss.clients.size : 0;
}

module.exports = { initWebSocketServer, broadcastAlerts, getClientCount };
