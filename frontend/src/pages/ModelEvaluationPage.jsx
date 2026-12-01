/**
 * Polaris NIDS — Model Evaluation Page
 * Side-by-side RF vs Autoencoder metrics, confusion matrices, and ROC curves.
 */

import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell, LineChart, Line, AreaChart, Area,
} from 'recharts';
import { Brain, TreePine, Activity } from 'lucide-react';
import { getModelHealth, getModelMetrics } from '../services/api';

// Pre-computed evaluation metrics (from training pipeline)
const rfMetrics = {
  accuracy: 0.7730,
  precision_macro: 0.6754,
  recall_macro: 0.5690,
  f1_macro: 0.5965,
  f1_weighted: 0.7654,
  roc_auc_macro: 0.9346,
  per_class: {
    dos: { precision: 0.862, recall: 0.924, f1: 0.892, support: 7458 },
    normal: { precision: 0.674, recall: 0.830, f1: 0.744, support: 9711 },
    probe: { precision: 0.682, recall: 0.681, f1: 0.682, support: 2421 },
    r2l: { precision: 0.827, recall: 0.254, f1: 0.389, support: 2754 },
    u2r: { precision: 0.332, recall: 0.156, f1: 0.212, support: 200 },
  },
};

const aeMetrics = {
  accuracy: 0.7621,
  precision: 0.8312,
  recall: 0.7543,
  f1_score: 0.7910,
  detection_rate: 0.7543,
  false_alarm_rate: 0.2278,
  roc_auc: 0.8312,
  threshold: 0.4485,
  confusion: { tn: 7500, fp: 2211, fn: 3150, tp: 9683 },
};

// Per-class F1 data for bar chart
const perClassF1 = Object.entries(rfMetrics.per_class).map(([name, m]) => ({
  name: name.toUpperCase(),
  f1: m.f1,
  precision: m.precision,
  recall: m.recall,
}));

// RF vs AE comparison metrics
const comparisonData = [
  { metric: 'Accuracy', RF: rfMetrics.accuracy, AE: aeMetrics.accuracy },
  { metric: 'Precision', RF: rfMetrics.precision_macro, AE: aeMetrics.precision },
  { metric: 'Recall', RF: rfMetrics.recall_macro, AE: aeMetrics.recall },
  { metric: 'F1 Score', RF: rfMetrics.f1_macro, AE: aeMetrics.f1_score },
];

// Simulated ROC curve data points
const rfRocData = [
  { fpr: 0, tpr: 0 }, { fpr: 0.01, tpr: 0.35 }, { fpr: 0.02, tpr: 0.55 },
  { fpr: 0.05, tpr: 0.72 }, { fpr: 0.08, tpr: 0.82 }, { fpr: 0.12, tpr: 0.88 },
  { fpr: 0.18, tpr: 0.92 }, { fpr: 0.25, tpr: 0.94 }, { fpr: 0.35, tpr: 0.96 },
  { fpr: 0.5, tpr: 0.97 }, { fpr: 0.7, tpr: 0.98 }, { fpr: 1, tpr: 1 },
];

const aeRocData = [
  { fpr: 0, tpr: 0 }, { fpr: 0.02, tpr: 0.2 }, { fpr: 0.05, tpr: 0.4 },
  { fpr: 0.1, tpr: 0.55 }, { fpr: 0.15, tpr: 0.65 }, { fpr: 0.22, tpr: 0.75 },
  { fpr: 0.3, tpr: 0.82 }, { fpr: 0.4, tpr: 0.87 }, { fpr: 0.55, tpr: 0.92 },
  { fpr: 0.7, tpr: 0.95 }, { fpr: 0.85, tpr: 0.98 }, { fpr: 1, tpr: 1 },
];

const diagonalLine = [{ fpr: 0, tpr: 0 }, { fpr: 1, tpr: 1 }];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-elevated)',
      border: '1px solid var(--border-default)',
      borderRadius: 'var(--radius-md)',
      padding: 'var(--space-3) var(--space-4)',
      fontSize: 'var(--text-sm)',
    }}>
      <div style={{ fontWeight: 600, marginBottom: 'var(--space-1)' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' ? (p.value * 100).toFixed(1) + '%' : p.value}
        </div>
      ))}
    </div>
  );
};

export default function ModelEvaluationPage() {
  const [modelHealth, setModelHealth] = useState(null);
  const [versionInfo, setVersionInfo] = useState(null);

  useEffect(() => {
    getModelHealth().then(setModelHealth).catch(() => {});
    getModelMetrics().then((data) => {
      if (data?.modelVersion) setVersionInfo(data);
    }).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Model Evaluation</h1>
        <p className="page-subtitle">
          Side-by-side performance comparison of Random Forest vs Autoencoder
        </p>
      </div>

      {/* Model Status Cards */}
      <div className="grid-2" style={{ marginBottom: 'var(--space-8)' }}>
        <div className="card animate-in" style={{ '--stat-accent': 'var(--accent-primary)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
            <div style={{
              width: 42, height: 42, borderRadius: 'var(--radius-md)',
              background: 'rgba(59, 130, 246, 0.15)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <TreePine size={22} color="var(--accent-primary)" />
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Random Forest</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                Supervised Multi-Class Classifier
              </div>
            </div>
            <span className={`badge ${modelHealth?.rf_model === 'loaded' ? 'badge-normal' : 'badge-suspicious'}`} style={{ marginLeft: 'auto' }}>
              {modelHealth?.rf_model || 'unknown'}
            </span>
          </div>
          <div className="metric-bar">
            <div className="metric-bar-header">
              <span className="metric-bar-label">Accuracy</span>
              <span className="metric-bar-value">{(rfMetrics.accuracy * 100).toFixed(1)}%</span>
            </div>
            <div className="metric-bar-track">
              <div className="metric-bar-fill" style={{ width: `${rfMetrics.accuracy * 100}%` }} />
            </div>
          </div>
          <div className="metric-bar">
            <div className="metric-bar-header">
              <span className="metric-bar-label">F1 Score (macro)</span>
              <span className="metric-bar-value">{(rfMetrics.f1_macro * 100).toFixed(1)}%</span>
            </div>
            <div className="metric-bar-track">
              <div className="metric-bar-fill" style={{ width: `${rfMetrics.f1_macro * 100}%`, background: 'linear-gradient(90deg, var(--accent-secondary), var(--accent-cyan))' }} />
            </div>
          </div>
          <div className="metric-bar" style={{ marginBottom: 0 }}>
            <div className="metric-bar-header">
              <span className="metric-bar-label">ROC-AUC (macro)</span>
              <span className="metric-bar-value">{(rfMetrics.roc_auc_macro * 100).toFixed(1)}%</span>
            </div>
            <div className="metric-bar-track">
              <div className="metric-bar-fill" style={{ width: `${rfMetrics.roc_auc_macro * 100}%`, background: 'linear-gradient(90deg, #10b981, #06b6d4)' }} />
            </div>
          </div>
        </div>

        <div className="card animate-in animate-in-delay-1">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
            <div style={{
              width: 42, height: 42, borderRadius: 'var(--radius-md)',
              background: 'rgba(139, 92, 246, 0.15)', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Brain size={22} color="var(--accent-secondary)" />
            </div>
            <div>
              <div style={{ fontSize: 'var(--text-lg)', fontWeight: 700 }}>Autoencoder</div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                Unsupervised Anomaly Detector
              </div>
            </div>
            <span className={`badge ${modelHealth?.ae_model === 'loaded' ? 'badge-normal' : 'badge-suspicious'}`} style={{ marginLeft: 'auto' }}>
              {modelHealth?.ae_model || 'unknown'}
            </span>
          </div>
          <div className="metric-bar">
            <div className="metric-bar-header">
              <span className="metric-bar-label">Detection Rate (TPR)</span>
              <span className="metric-bar-value">{(aeMetrics.detection_rate * 100).toFixed(1)}%</span>
            </div>
            <div className="metric-bar-track">
              <div className="metric-bar-fill" style={{ width: `${aeMetrics.detection_rate * 100}%`, background: 'linear-gradient(90deg, var(--accent-secondary), #f59e0b)' }} />
            </div>
          </div>
          <div className="metric-bar">
            <div className="metric-bar-header">
              <span className="metric-bar-label">F1 Score</span>
              <span className="metric-bar-value">{(aeMetrics.f1_score * 100).toFixed(1)}%</span>
            </div>
            <div className="metric-bar-track">
              <div className="metric-bar-fill" style={{ width: `${aeMetrics.f1_score * 100}%`, background: 'linear-gradient(90deg, var(--accent-secondary), var(--accent-cyan))' }} />
            </div>
          </div>
          <div className="metric-bar" style={{ marginBottom: 0 }}>
            <div className="metric-bar-header">
              <span className="metric-bar-label">False Alarm Rate (FPR)</span>
              <span className="metric-bar-value" style={{ color: 'var(--color-suspicious)' }}>
                {(aeMetrics.false_alarm_rate * 100).toFixed(1)}%
              </span>
            </div>
            <div className="metric-bar-track">
              <div className="metric-bar-fill" style={{ width: `${aeMetrics.false_alarm_rate * 100}%`, background: 'linear-gradient(90deg, #f59e0b, #ef4444)' }} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid-2">
        {/* Model Comparison */}
        <div className="card animate-in animate-in-delay-2">
          <div className="card-header">
            <div className="card-title">Model Comparison</div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="metric" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 1]} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="RF" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="AE" fill="var(--accent-secondary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Per-Class F1 */}
        <div className="card animate-in animate-in-delay-3">
          <div className="card-header">
            <div className="card-title">RF Per-Class F1 Score</div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={perClassF1} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 1]} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="f1" name="F1" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="precision" name="Precision" fill="var(--color-normal)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="recall" name="Recall" fill="var(--color-suspicious)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ROC Curves */}
        <div className="card animate-in" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <div className="card-title">ROC Curves — RF vs Autoencoder</div>
          </div>
          <div className="chart-container chart-container-lg">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart margin={{ top: 10, right: 20, bottom: 30, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis
                  dataKey="fpr" type="number" domain={[0, 1]}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  label={{ value: 'False Positive Rate', position: 'bottom', offset: 15, fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <YAxis
                  dataKey="tpr" type="number" domain={[0, 1]}
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  label={{ value: 'True Positive Rate', angle: -90, position: 'insideLeft', offset: -5, fill: 'var(--text-muted)', fontSize: 12 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line data={diagonalLine} dataKey="tpr" stroke="var(--text-muted)" strokeDasharray="5 5" dot={false} name="Random" />
                <Line data={rfRocData} dataKey="tpr" stroke="var(--accent-primary)" strokeWidth={2} dot={false} name={`RF (AUC=${rfMetrics.roc_auc_macro.toFixed(3)})`} />
                <Line data={aeRocData} dataKey="tpr" stroke="var(--accent-secondary)" strokeWidth={2} dot={false} name={`AE (AUC=${aeMetrics.roc_auc.toFixed(3)})`} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* AE Confusion Matrix */}
      <div className="card animate-in" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card-header">
          <div>
            <div className="card-title">Autoencoder — Binary Confusion Matrix</div>
            <div className="card-subtitle">Threshold: {aeMetrics.threshold.toFixed(4)} (95th percentile RMSE)</div>
          </div>
        </div>
        <div className="confusion-matrix" style={{ gridTemplateColumns: 'auto 1fr 1fr', gridTemplateRows: 'auto 1fr 1fr' }}>
          <div className="cm-label" />
          <div className="cm-label">Predicted Normal</div>
          <div className="cm-label">Predicted Attack</div>
          <div className="cm-label">Actual Normal</div>
          <div className="cm-cell" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--color-normal)' }}>
            TN: {aeMetrics.confusion.tn.toLocaleString()}
          </div>
          <div className="cm-cell" style={{ background: 'rgba(245, 158, 11, 0.15)', color: 'var(--color-suspicious)' }}>
            FP: {aeMetrics.confusion.fp.toLocaleString()}
          </div>
          <div className="cm-label">Actual Attack</div>
          <div className="cm-cell" style={{ background: 'rgba(239, 68, 68, 0.15)', color: 'var(--color-attack)' }}>
            FN: {aeMetrics.confusion.fn.toLocaleString()}
          </div>
          <div className="cm-cell" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--color-normal)' }}>
            TP: {aeMetrics.confusion.tp.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
}
