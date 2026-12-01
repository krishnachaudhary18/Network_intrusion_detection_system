/**
 * Polaris NIDS — About Page
 * Architecture overview, tech stack, design decisions, and limitations.
 */

import React from 'react';
import {
  Shield, Server, Brain, Monitor, Database, Layers,
  GitBranch, AlertTriangle, Target, Zap, Lock, Globe,
} from 'lucide-react';

const techStack = [
  {
    category: 'ML Models',
    items: [
      { name: 'Random Forest', desc: 'Supervised classifier for known attack categories (DoS, Probe, R2L, U2R)', icon: '🌲', color: '#10b981' },
      { name: 'Autoencoder', desc: 'Unsupervised anomaly detector trained on normal traffic only', icon: '🧠', color: '#8b5cf6' },
    ],
  },
  {
    category: 'ML Service',
    items: [
      { name: 'FastAPI', desc: 'High-performance Python inference microservice (port 8000)', icon: '⚡', color: '#06b6d4' },
      { name: 'scikit-learn', desc: 'Random Forest classifier and preprocessing pipeline', icon: '🔬', color: '#f59e0b' },
      { name: 'TensorFlow', desc: 'Autoencoder model inference with Keras', icon: '🔷', color: '#ef4444' },
    ],
  },
  {
    category: 'Backend API',
    items: [
      { name: 'Node.js / Express', desc: 'Public API gateway with CSV upload and alert management (port 3001)', icon: '🟢', color: '#10b981' },
      { name: 'WebSocket', desc: 'Real-time alert streaming to connected dashboard clients', icon: '📡', color: '#3b82f6' },
    ],
  },
  {
    category: 'Frontend',
    items: [
      { name: 'React + Vite', desc: 'SOC analyst dashboard with dark cyber-themed UI (port 5173)', icon: '⚛️', color: '#3b82f6' },
      { name: 'Recharts', desc: 'Interactive data visualizations and evaluation metrics', icon: '📊', color: '#8b5cf6' },
    ],
  },
];

const verdictRules = [
  {
    verdict: 'NORMAL',
    color: 'var(--color-normal)',
    bg: 'var(--color-normal-bg)',
    border: 'var(--color-normal-border)',
    icon: Shield,
    rule: 'RF predicts "normal" AND AE reconstruction error < threshold',
    action: 'No action required. Traffic appears clean.',
  },
  {
    verdict: 'ATTACK',
    color: 'var(--color-attack)',
    bg: 'var(--color-attack-bg)',
    border: 'var(--color-attack-border)',
    icon: AlertTriangle,
    rule: 'RF predicts an attack class (DoS, Probe, R2L, or U2R)',
    action: 'Investigate immediately. Known attack pattern detected.',
  },
  {
    verdict: 'SUSPICIOUS',
    color: 'var(--color-suspicious)',
    bg: 'var(--color-suspicious-bg)',
    border: 'var(--color-suspicious-border)',
    icon: Target,
    rule: 'RF predicts "normal" BUT AE reconstruction error ≥ threshold',
    action: 'Flag for review. Potential novel/zero-day attack the RF hasn\'t seen before.',
  },
];

const limitations = [
  'Models trained on NSL-KDD (1999 dataset) — may not generalize to modern network traffic patterns',
  'Static threshold for autoencoder anomaly detection (95th percentile) may need tuning per deployment',
  'No real-time packet capture — requires pre-collected CSV traffic data for analysis',
  'U2R and R2L classes have limited training samples, resulting in lower detection accuracy',
  'Inference latency increases with batch size due to sequential dual-model processing',
];

const futureWork = [
  'Integrate live packet capture (pcap) with real-time feature extraction',
  'Add adversarial robustness testing against evasion attacks',
  'Implement model retraining pipeline with feedback loop from SOC analysts',
  'Support CICIDS and modern intrusion detection datasets',
  'Add user authentication and role-based access control',
  'Implement alert correlation and automated incident response workflows',
];

export default function AboutPage() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">About Polaris NIDS</h1>
        <p className="page-subtitle">
          Architecture, design decisions, and technical details
        </p>
      </div>

      {/* Architecture Diagram */}
      <div className="card animate-in" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <div className="card-title">System Architecture</div>
        </div>
        <div className="arch-diagram">{`┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   React          │────▶│  Node.js/Express │────▶│  FastAPI         │
│   Dashboard      │◀────│  Backend API     │◀────│  ML Service      │
│   (Port 5173)    │     │  (Port 3001)     │     │  (Port 8000)     │
└─────────────────┘     └──────┬───────────┘     └──────┬──────────┘
                               │                        │
                        ┌──────▼───────────┐     ┌──────▼──────────┐
                        │   Alert Store     │     │  Model Artifacts │
                        │   (In-Memory)     │     │  (RF + AE)       │
                        └──────────────────┘     └─────────────────┘`}</div>
      </div>

      {/* ADR-001: Dual Model Approach */}
      <div className="card animate-in animate-in-delay-1" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <div>
            <div className="card-title">ADR-001: Dual-Model Inference</div>
            <div className="card-subtitle">How the combined verdict is determined</div>
          </div>
        </div>
        <div className="arch-diagram" style={{ marginBottom: 'var(--space-6)', fontSize: 'var(--text-xs)' }}>{`Input → [Preprocessing] → ┬→ [Random Forest] → Classification + Confidence
                           └→ [Autoencoder]   → RMSE Score + Anomaly Flag
                                                       ↓
                                              [Combined Verdict]`}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {verdictRules.map(({ verdict, color, bg, border, icon: Icon, rule, action }) => (
            <div key={verdict} style={{
              display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)',
              padding: 'var(--space-4)', background: bg, border: `1px solid ${border}`,
              borderRadius: 'var(--radius-md)',
            }}>
              <Icon size={24} style={{ color, flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 700, color, marginBottom: 'var(--space-1)' }}>{verdict}</div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-1)' }}>
                  <strong>Rule:</strong> {rule}
                </div>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                  <strong>Action:</strong> {action}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tech Stack */}
      <div className="card animate-in animate-in-delay-2" style={{ marginBottom: 'var(--space-6)' }}>
        <div className="card-header">
          <div className="card-title">Technology Stack</div>
        </div>
        {techStack.map(({ category, items }) => (
          <div key={category} style={{ marginBottom: 'var(--space-6)' }}>
            <h3 style={{
              fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-muted)',
              textTransform: 'uppercase', letterSpacing: '0.08em',
              marginBottom: 'var(--space-3)', paddingBottom: 'var(--space-2)',
              borderBottom: '1px solid var(--border-subtle)',
            }}>
              {category}
            </h3>
            <div className="tech-stack">
              {items.map(({ name, desc, icon, color }) => (
                <div className="tech-item" key={name}>
                  <div className="tech-item-icon" style={{ background: `${color}15`, fontSize: 20 }}>
                    {icon}
                  </div>
                  <div className="tech-item-info">
                    <div className="tech-item-name">{name}</div>
                    <div className="tech-item-desc">{desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Limitations & Future Work */}
      <div className="grid-2">
        <div className="card animate-in animate-in-delay-3">
          <div className="card-header">
            <div className="card-title">⚠️ Known Limitations</div>
          </div>
          <ul style={{
            listStyle: 'none', padding: 0, display: 'flex',
            flexDirection: 'column', gap: 'var(--space-3)',
          }}>
            {limitations.map((item, i) => (
              <li key={i} style={{
                fontSize: 'var(--text-sm)', color: 'var(--text-secondary)',
                padding: 'var(--space-3) var(--space-4)',
                background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)',
                borderLeft: '3px solid var(--color-suspicious)',
              }}>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="card animate-in animate-in-delay-4">
          <div className="card-header">
            <div className="card-title">🚀 Future Work</div>
          </div>
          <ul style={{
            listStyle: 'none', padding: 0, display: 'flex',
            flexDirection: 'column', gap: 'var(--space-3)',
          }}>
            {futureWork.map((item, i) => (
              <li key={i} style={{
                fontSize: 'var(--text-sm)', color: 'var(--text-secondary)',
                padding: 'var(--space-3) var(--space-4)',
                background: 'var(--bg-surface)', borderRadius: 'var(--radius-md)',
                borderLeft: '3px solid var(--accent-primary)',
              }}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Footer */}
      <div style={{
        textAlign: 'center', padding: 'var(--space-8) 0 var(--space-4)',
        color: 'var(--text-muted)', fontSize: 'var(--text-xs)',
      }}>
        Polaris NIDS — Network Intrusion Detection System
        <br />
        Built for educational and research purposes
      </div>
    </div>
  );
}
