/**
 * Polaris NIDS — Export Utilities
 * Implements UC-006 / BR-009: Export flagged results to CSV and JSON formats.
 */

export function exportAlertsToCSV(alerts, filename = 'polaris_nids_alerts.csv') {
  if (!alerts || !alerts.length) return;

  const headers = [
    'Index', 'Timestamp', 'Verdict', 'Severity', 'RF Prediction',
    'RF Confidence', 'AE RMSE', 'AE Is Anomaly', 'AE Threshold', 'Batch ID'
  ];

  const rows = alerts.map((a, i) => [
    a.record_index != null ? a.record_index + 1 : i + 1,
    `"${a.timestamp || ''}"`,
    `"${a.combined_verdict || ''}"`,
    `"${a.severity || ''}"`,
    `"${a.rf_prediction || ''}"`,
    a.rf_confidence != null ? a.rf_confidence.toFixed(4) : '',
    a.ae_rmse != null ? a.ae_rmse.toFixed(6) : '',
    a.ae_is_anomaly ? 'TRUE' : 'FALSE',
    a.ae_threshold != null ? a.ae_threshold.toFixed(6) : '',
    `"${a.batch_id || ''}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename);
}

export function exportAlertsToJSON(alerts, filename = 'polaris_nids_alerts.json') {
  if (!alerts || !alerts.length) return;
  const jsonContent = JSON.stringify(alerts, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  downloadBlob(blob, filename);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
