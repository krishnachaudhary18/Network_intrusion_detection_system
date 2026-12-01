/**
 * Polaris NIDS — AlertTable Component
 * Data table for displaying detection results with filtering, sorting,
 * expandable telemetry inspection, and CSV/JSON export (BR-009).
 */

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Download,
  Filter,
  Info
} from 'lucide-react';
import { exportAlertsToCSV, exportAlertsToJSON } from '../utils/exportUtils';

const verdictConfig = {
  NORMAL: { className: 'badge-normal', icon: ShieldCheck, label: 'Normal' },
  ATTACK: { className: 'badge-attack', icon: ShieldAlert, label: 'Attack' },
  SUSPICIOUS: { className: 'badge-suspicious', icon: AlertTriangle, label: 'Suspicious' },
};

const severityConfig = {
  LOW: 'badge-severity-low',
  MEDIUM: 'badge-severity-medium',
  HIGH: 'badge-severity-high',
  CRITICAL: 'badge-severity-critical',
};

export default function AlertTable({ alerts = [], showTimestamp = true, title = 'Detection Alerts' }) {
  const [sortField, setSortField] = useState('timestamp');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedRow, setExpandedRow] = useState(null);
  const [verdictFilter, setVerdictFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  // Filter
  const filtered = alerts.filter((a) => {
    if (verdictFilter !== 'ALL' && a.combined_verdict !== verdictFilter) return false;
    if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
    return true;
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (!sortField) return 0;
    const aVal = a[sortField] ?? '';
    const bVal = b[sortField] ?? '';
    const cmp = aVal < bVal ? -1 : aVal > bVal ? 1 : 0;
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  };

  const handleExportCSV = () => {
    exportAlertsToCSV(sorted, `polaris_alerts_${Date.now()}.csv`);
  };

  const handleExportJSON = () => {
    exportAlertsToJSON(sorted, `polaris_alerts_${Date.now()}.json`);
  };

  if (alerts.length === 0) {
    return (
      <div className="empty-state">
        <ShieldCheck className="empty-state-icon" size={64} />
        <div className="empty-state-title">No alerts yet</div>
        <div className="empty-state-text">
          Upload a CSV file or start the simulated live feed to analyze network traffic and detect intrusions.
        </div>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: 'var(--space-4)' }}>
      {/* Controls Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 'var(--space-3)',
        marginBottom: 'var(--space-4)',
        paddingBottom: 'var(--space-3)',
        borderBottom: '1px solid var(--border-subtle)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
            {title} ({sorted.length} of {alerts.length})
          </span>

          {/* Verdict Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)' }}>
            <Filter size={14} style={{ color: 'var(--text-muted)' }} />
            <select
              value={verdictFilter}
              onChange={(e) => setVerdictFilter(e.target.value)}
              className="form-select"
              style={{
                background: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: 'var(--space-1) var(--space-2)',
                fontSize: 'var(--text-xs)',
              }}
            >
              <option value="ALL">All Verdicts</option>
              <option value="ATTACK">Attacks</option>
              <option value="SUSPICIOUS">Suspicious</option>
              <option value="NORMAL">Normal</option>
            </select>
          </div>

          {/* Severity Filter */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="form-select"
            style={{
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
              padding: 'var(--space-1) var(--space-2)',
              fontSize: 'var(--text-xs)',
            }}
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {/* Export Buttons */}
        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <button
            className="btn btn-outline btn-sm"
            onClick={handleExportCSV}
            title="Export filtered alerts to CSV (BR-009)"
            id="export-csv-btn"
          >
            <Download size={13} />
            Export CSV
          </button>
          <button
            className="btn btn-outline btn-sm"
            onClick={handleExportJSON}
            title="Export filtered alerts to JSON report"
            id="export-json-btn"
          >
            <Download size={13} />
            Export JSON
          </button>
        </div>
      </div>

      <div className="table-container">
        <table className="data-table" id="alerts-table">
          <thead>
            <tr>
              <th>#</th>
              {showTimestamp && (
                <th onClick={() => handleSort('timestamp')} style={{ cursor: 'pointer' }}>
                  Time <SortIcon field="timestamp" />
                </th>
              )}
              <th onClick={() => handleSort('combined_verdict')} style={{ cursor: 'pointer' }}>
                Verdict <SortIcon field="combined_verdict" />
              </th>
              <th onClick={() => handleSort('severity')} style={{ cursor: 'pointer' }}>
                Severity <SortIcon field="severity" />
              </th>
              <th onClick={() => handleSort('rf_prediction')} style={{ cursor: 'pointer' }}>
                RF Classification <SortIcon field="rf_prediction" />
              </th>
              <th onClick={() => handleSort('rf_confidence')} style={{ cursor: 'pointer' }}>
                Confidence <SortIcon field="rf_confidence" />
              </th>
              <th onClick={() => handleSort('ae_rmse')} style={{ cursor: 'pointer' }}>
                AE RMSE <SortIcon field="ae_rmse" />
              </th>
              <th>AE Anomaly</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((alert, idx) => {
              const verdict = verdictConfig[alert.combined_verdict] || verdictConfig.NORMAL;
              const VerdictIcon = verdict.icon;
              const isExpanded = expandedRow === idx;

              return (
                <React.Fragment key={alert.id || idx}>
                  <tr
                    onClick={() => setExpandedRow(isExpanded ? null : idx)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' }}>
                      {alert.record_index != null ? alert.record_index + 1 : idx + 1}
                    </td>
                    {showTimestamp && (
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                        {alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : '—'}
                      </td>
                    )}
                    <td>
                      <span className={`badge ${verdict.className}`}>
                        <VerdictIcon size={12} />
                        {verdict.label}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${severityConfig[alert.severity] || ''}`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {alert.rf_prediction}
                    </td>
                    <td>
                      <span style={{
                        fontFamily: 'var(--font-mono)',
                        color: alert.rf_confidence >= 0.9 ? 'var(--color-normal)' :
                               alert.rf_confidence >= 0.7 ? 'var(--color-suspicious)' :
                               'var(--color-attack)',
                      }}>
                        {alert.rf_confidence != null ? `${(alert.rf_confidence * 100).toFixed(1)}%` : '—'}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>
                      {alert.ae_rmse != null ? alert.ae_rmse.toFixed(4) : '—'}
                    </td>
                    <td>
                      <span className={`badge ${alert.ae_is_anomaly ? 'badge-attack' : 'badge-normal'}`}>
                        {alert.ae_is_anomaly ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td>
                      <span style={{ color: 'var(--accent-primary)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 'var(--text-xs)' }}>
                        <Info size={13} />
                        {isExpanded ? 'Hide' : 'Inspect'}
                      </span>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr>
                      <td colSpan={showTimestamp ? 9 : 8} style={{ padding: 'var(--space-4)', background: 'var(--bg-surface)' }}>
                        <div style={{ fontSize: 'var(--text-xs)', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                          <div style={{ marginBottom: 'var(--space-2)' }}>
                            <strong style={{ color: 'var(--text-primary)' }}>Random Forest Class Probabilities:</strong>
                            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginTop: 'var(--space-1)' }}>
                              {alert.rf_probabilities && Object.entries(alert.rf_probabilities).map(([k, v]) => (
                                <span key={k} style={{
                                  padding: '2px 6px',
                                  background: 'var(--bg-card)',
                                  borderRadius: 'var(--radius-sm)',
                                  border: '1px solid var(--border-subtle)',
                                  color: k === alert.rf_prediction ? 'var(--accent-primary)' : 'var(--text-secondary)'
                                }}>
                                  {k}: {(v * 100).toFixed(1)}%
                                </span>
                              ))}
                            </div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                            <div>
                              <strong style={{ color: 'var(--text-primary)' }}>AE Reconstruction RMSE:</strong> {alert.ae_rmse?.toFixed(6)}
                            </div>
                            <div>
                              <strong style={{ color: 'var(--text-primary)' }}>Anomaly Threshold:</strong> {alert.ae_threshold?.toFixed(6)}
                            </div>
                            <div>
                              <strong style={{ color: 'var(--text-primary)' }}>Severity Level:</strong> {alert.severity}
                            </div>
                            {alert.batch_id && (
                              <div>
                                <strong style={{ color: 'var(--text-primary)' }}>Batch ID:</strong> {alert.batch_id}
                              </div>
                            )}
                          </div>

                          {/* Raw Connection Telemetry */}
                          {alert.raw_features && (
                            <div style={{ marginTop: 'var(--space-3)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--space-2)' }}>
                              <strong style={{ color: 'var(--text-primary)' }}>Connection Telemetry:</strong>
                              <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', marginTop: 'var(--space-1)' }}>
                                <span>Protocol: <strong>{alert.raw_features.protocol_type}</strong></span>
                                <span>Service: <strong>{alert.raw_features.service}</strong></span>
                                <span>Flag: <strong>{alert.raw_features.flag}</strong></span>
                                <span>Src Bytes: <strong>{alert.raw_features.src_bytes}</strong></span>
                                <span>Dst Bytes: <strong>{alert.raw_features.dst_bytes}</strong></span>
                                <span>Duration: <strong>{alert.raw_features.duration}s</strong></span>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
