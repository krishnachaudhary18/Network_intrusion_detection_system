/**
 * Polaris NIDS — Sidebar Component
 * Glass-morphism navigation sidebar with active state tracking.
 */

import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Shield, Scan, BarChart3, Brain, Info, Wifi, WifiOff } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Detection', icon: Scan, description: 'Run predictions' },
  { path: '/insights', label: 'Data Insights', icon: BarChart3, description: 'EDA visualizations' },
  { path: '/evaluation', label: 'Model Evaluation', icon: Brain, description: 'RF vs AE metrics' },
  { path: '/about', label: 'About', icon: Info, description: 'Architecture' },
];

export default function Sidebar({ isConnected }) {
  const location = useLocation();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">
            <Shield size={22} color="white" />
          </div>
          <div className="sidebar-logo-text">
            <span className="sidebar-logo-name">Polaris NIDS</span>
            <span className="sidebar-logo-subtitle">Network Defense</span>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''}`
            }
          >
            <Icon className="sidebar-link-icon" size={20} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-status">
          <span className={`status-dot ${isConnected ? 'online' : 'offline'}`} />
          <span>
            {isConnected ? 'Live Stream Active' : 'Stream Disconnected'}
          </span>
          {isConnected ? <Wifi size={12} /> : <WifiOff size={12} />}
        </div>
      </div>
    </aside>
  );
}
