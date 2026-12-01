/**
 * Polaris NIDS — StatCard Component
 * Animated metric card with accent color strip and icon.
 */

import React, { useEffect, useState } from 'react';

export default function StatCard({ label, value, icon: Icon, accentColor, subtitle }) {
  const [displayed, setDisplayed] = useState(0);

  // Animate counter
  useEffect(() => {
    const num = typeof value === 'number' ? value : parseInt(value, 10);
    if (isNaN(num)) {
      setDisplayed(value);
      return;
    }

    const duration = 600;
    const steps = 30;
    const increment = num / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current = Math.min(Math.round(increment * step), num);
      setDisplayed(current);
      if (step >= steps) clearInterval(timer);
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  return (
    <div
      className="stat-card animate-in"
      style={{ '--stat-accent': accentColor || 'var(--accent-primary)' }}
    >
      <div className="stat-card-header">
        <span className="stat-card-label">{label}</span>
        {Icon && (
          <div className="stat-card-icon" style={{ background: `${accentColor}15`, color: accentColor }}>
            <Icon size={18} />
          </div>
        )}
      </div>
      <div className="stat-card-value">
        {typeof displayed === 'number' ? displayed.toLocaleString() : displayed}
      </div>
      {subtitle && <div className="stat-card-change">{subtitle}</div>}
    </div>
  );
}
