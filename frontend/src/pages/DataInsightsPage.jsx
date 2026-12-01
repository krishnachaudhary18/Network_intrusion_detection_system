/**
 * Polaris NIDS — Data Insights Page
 * Pre-computed EDA visualizations of the NSL-KDD dataset.
 */

import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, ResponsiveContainer, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';

// NSL-KDD class distribution (training set)
const classDistribution = [
  { name: 'Normal', count: 67343, color: '#10b981' },
  { name: 'DoS', count: 45927, color: '#ef4444' },
  { name: 'Probe', count: 11656, color: '#f59e0b' },
  { name: 'R2L', count: 995, color: '#8b5cf6' },
  { name: 'U2R', count: 52, color: '#06b6d4' },
];

// Protocol distribution
const protocolDistribution = [
  { name: 'TCP', count: 102689, color: '#3b82f6' },
  { name: 'UDP', count: 16766, color: '#10b981' },
  { name: 'ICMP', count: 6518, color: '#f59e0b' },
];

// Top services
const topServices = [
  { name: 'http', count: 39880 },
  { name: 'private', count: 22773 },
  { name: 'domain_u', count: 15439 },
  { name: 'smtp', count: 9819 },
  { name: 'ftp_data', count: 8230 },
  { name: 'eco_i', count: 4954 },
  { name: 'other', count: 4564 },
  { name: 'ecr_i', count: 3850 },
  { name: 'ftp', count: 3294 },
  { name: 'finger', count: 2850 },
];

// Top features by importance (from RF training)
const featureImportance = [
  { feature: 'src_bytes', importance: 0.128 },
  { feature: 'dst_bytes', importance: 0.096 },
  { feature: 'logged_in', importance: 0.071 },
  { feature: 'count', importance: 0.065 },
  { feature: 'srv_count', importance: 0.059 },
  { feature: 'dst_host_srv_count', importance: 0.052 },
  { feature: 'same_srv_rate', importance: 0.048 },
  { feature: 'dst_host_same_srv_rate', importance: 0.044 },
  { feature: 'serror_rate', importance: 0.041 },
  { feature: 'hot', importance: 0.037 },
];

// Attack category characteristics
const attackRadar = [
  { feature: 'Duration', Normal: 50, DoS: 10, Probe: 60, R2L: 80, U2R: 90 },
  { feature: 'Bytes Sent', Normal: 40, DoS: 95, Probe: 20, R2L: 50, U2R: 30 },
  { feature: 'Connections', Normal: 30, DoS: 90, Probe: 70, R2L: 15, U2R: 10 },
  { feature: 'Error Rate', Normal: 5, DoS: 85, Probe: 40, R2L: 20, U2R: 15 },
  { feature: 'Login Attempts', Normal: 10, DoS: 5, Probe: 10, R2L: 80, U2R: 90 },
  { feature: 'Privilege', Normal: 5, DoS: 5, Probe: 5, R2L: 30, U2R: 95 },
];

const chartColors = ['#3b82f6', '#ef4444', '#f59e0b', '#8b5cf6', '#06b6d4'];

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
          {p.name}: {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
        </div>
      ))}
    </div>
  );
};

export default function DataInsightsPage() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Data Insights</h1>
        <p className="page-subtitle">
          Exploratory analysis of the NSL-KDD dataset used for training
        </p>
      </div>

      {/* Dataset Overview */}
      <div className="stats-grid">
        <StatCardSimple label="Training Records" value="125,973" color="var(--accent-primary)" />
        <StatCardSimple label="Test Records" value="22,544" color="var(--accent-cyan)" />
        <StatCardSimple label="Features" value="41" color="var(--accent-secondary)" />
        <StatCardSimple label="Attack Types" value="5 categories" color="var(--color-attack)" />
      </div>

      {/* Charts Grid */}
      <div className="grid-2">
        {/* Class Distribution Bar Chart */}
        <div className="card animate-in animate-in-delay-1">
          <div className="card-header">
            <div>
              <div className="card-title">Attack Category Distribution</div>
              <div className="card-subtitle">Training set class breakdown</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={classDistribution} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {classDistribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Protocol Pie Chart */}
        <div className="card animate-in animate-in-delay-2">
          <div className="card-header">
            <div>
              <div className="card-title">Protocol Distribution</div>
              <div className="card-subtitle">TCP, UDP, ICMP breakdown</div>
            </div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={protocolDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  innerRadius={55}
                  dataKey="count"
                  nameKey="name"
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  labelLine={{ stroke: 'var(--text-muted)' }}
                >
                  {protocolDistribution.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Services */}
        <div className="card animate-in animate-in-delay-3">
          <div className="card-header">
            <div>
              <div className="card-title">Top 10 Network Services</div>
              <div className="card-subtitle">Most frequent services in traffic data</div>
            </div>
          </div>
          <div className="chart-container chart-container-lg">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topServices} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 70 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" fill="var(--accent-cyan)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Feature Importance */}
        <div className="card animate-in animate-in-delay-4">
          <div className="card-header">
            <div>
              <div className="card-title">Top Feature Importance</div>
              <div className="card-subtitle">Random Forest feature ranking</div>
            </div>
          </div>
          <div className="chart-container chart-container-lg">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={featureImportance} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 100 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis type="number" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} domain={[0, 0.15]} />
                <YAxis type="category" dataKey="feature" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="importance" radius={[0, 6, 6, 0]}>
                  {featureImportance.map((_, i) => (
                    <Cell key={i} fill={chartColors[i % chartColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Radar Chart - Attack Characteristics */}
      <div className="card animate-in" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card-header">
          <div>
            <div className="card-title">Attack Category Characteristics</div>
            <div className="card-subtitle">Normalized feature profiles per attack type</div>
          </div>
        </div>
        <div className="chart-container chart-container-lg">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={attackRadar} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="var(--border-subtle)" />
              <PolarAngleAxis dataKey="feature" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} />
              <Radar name="Normal" dataKey="Normal" stroke="#10b981" fill="#10b981" fillOpacity={0.1} />
              <Radar name="DoS" dataKey="DoS" stroke="#ef4444" fill="#ef4444" fillOpacity={0.1} />
              <Radar name="Probe" dataKey="Probe" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.1} />
              <Radar name="R2L" dataKey="R2L" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.1} />
              <Radar name="U2R" dataKey="U2R" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.1} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
              <Tooltip content={<CustomTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

/* Simple stat card for this page */
function StatCardSimple({ label, value, color }) {
  return (
    <div className="stat-card animate-in" style={{ '--stat-accent': color }}>
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value" style={{ fontSize: 'var(--text-2xl)' }}>{value}</div>
    </div>
  );
}
