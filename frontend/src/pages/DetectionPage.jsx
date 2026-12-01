/**
 * Polaris NIDS — Detection Page
 * CSV upload, pre-packaged demo packets, continuous simulated live feed (UC-002),
 * and live alert streaming with expandable telemetry and CSV/JSON export.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Scan,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Activity,
  Zap,
  PlayCircle,
  Radio,
  Square,
  RefreshCw
} from 'lucide-react';
import FileUpload from '../components/FileUpload';
import AlertTable from '../components/AlertTable';
import StatCard from '../components/StatCard';
import { detectCSV, detectJSON, startLiveFeed, stopLiveFeed, getFeedStatus } from '../services/api';
import { DEMO_TRAFFIC_RECORDS } from '../data/demoTraffic';

export default function DetectionPage({ liveAlerts = [] }) {
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('results'); // 'results' | 'live'
  const [isFeedRunning, setIsFeedRunning] = useState(false);
  const [feedStats, setFeedStats] = useState(null);

  // Poll or check feed status
  useEffect(() => {
    let mounted = true;
    async function checkStatus() {
      try {
        const status = await getFeedStatus();
        if (mounted) {
          setIsFeedRunning(status.isRunning);
          setFeedStats(status);
        }
      } catch (err) {
        // Non-blocking if backend is restarting
      }
    }
    checkStatus();
    const interval = setInterval(checkStatus, 3000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleFileSelect = useCallback((selectedFile) => {
    setFile(selectedFile);
    setError(null);
  }, []);

  const handleDetect = async () => {
    if (!file) return;

    setIsLoading(true);
    setError(null);
    setProgress(0);

    try {
      const data = await detectCSV(file, setProgress);
      setResults(data);
      setViewMode('results');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  };

  const handleDemoTraffic = async () => {
    setIsLoading(true);
    setError(null);
    setProgress(20);

    try {
      const data = await detectJSON(DEMO_TRAFFIC_RECORDS);
      setResults(data);
      setViewMode('results');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  };

  const handleToggleFeed = async () => {
    try {
      if (isFeedRunning) {
        const res = await stopLiveFeed();
        setIsFeedRunning(false);
        setFeedStats((prev) => ({ ...prev, isRunning: false }));
      } else {
        const res = await startLiveFeed(1500);
        setIsFeedRunning(true);
        setViewMode('live');
        setFeedStats((prev) => ({ ...prev, isRunning: true }));
      }
    } catch (err) {
      setError(`Failed to toggle simulation feed: ${err.message}`);
    }
  };

  const handleClear = () => {
    setFile(null);
    setResults(null);
    setError(null);
  };

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
        <div>
          <h1 className="page-title">Intrusion Detection</h1>
          <p className="page-subtitle">
            Upload traffic CSV, analyze demo packets, or run the continuous simulated live feed (UC-002)
          </p>
        </div>

        {/* Live Simulation Feed Badge & Toggle */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-3)',
          background: 'var(--bg-card)',
          padding: 'var(--space-2) var(--space-4)',
          borderRadius: 'var(--radius-md)',
          border: `1px solid ${isFeedRunning ? 'var(--color-attack)' : 'var(--border-subtle)'}`
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="live-indicator">
              <span className={`live-dot ${isFeedRunning ? '' : 'offline'}`} style={{
                background: isFeedRunning ? 'var(--color-attack)' : 'var(--text-muted)'
              }} />
            </span>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: isFeedRunning ? 'var(--color-attack)' : 'var(--text-muted)' }}>
              {isFeedRunning ? 'SIMULATION FEED RUNNING' : 'FEED IDLE'}
            </span>
          </div>

          <button
            className={`btn btn-sm ${isFeedRunning ? 'btn-danger' : 'btn-primary'}`}
            onClick={handleToggleFeed}
            id="toggle-feed-btn"
          >
            {isFeedRunning ? <><Square size={13} /> Stop Feed</> : <><Radio size={13} /> Start Live Feed</>}
          </button>
        </div>
      </div>

      {/* Upload & Manual Controls Section */}
      <div className="card animate-in" style={{ marginBottom: 'var(--space-6)' }}>
        <FileUpload
          onFileSelect={handleFileSelect}
          isLoading={isLoading}
          progress={progress}
        />

        <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleDetect}
            disabled={!file || isLoading}
            id="run-detection-btn"
          >
            <Zap size={18} />
            {isLoading ? 'Analyzing...' : 'Run Detection on Uploaded CSV'}
          </button>
          <button
            className="btn btn-secondary btn-lg"
            onClick={handleDemoTraffic}
            disabled={isLoading}
            id="run-demo-btn"
            title="Analyze 10 representative network connections across DoS, Probe, R2L, U2R, and Normal traffic"
          >
            <PlayCircle size={18} />
            Try Demo Traffic (10 Packets)
          </button>
          {results && (
            <button className="btn btn-outline" onClick={handleClear}>
              Clear Results
            </button>
          )}
        </div>

        {error && (
          <div style={{
            marginTop: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-attack-bg)',
            border: '1px solid var(--color-attack-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-attack)',
            fontSize: 'var(--text-sm)',
          }}>
            ⚠️ {error}
          </div>
        )}
      </div>

      {/* Results Summary */}
      {results && (
        <>
          <div className="stats-grid">
            <StatCard
              label="Total Records"
              value={results.total_records}
              icon={Activity}
              accentColor="var(--accent-primary)"
              subtitle="Analyzed in this batch"
            />
            <StatCard
              label="Normal Traffic"
              value={results.normal_count}
              icon={ShieldCheck}
              accentColor="var(--color-normal)"
              subtitle={`${((results.normal_count / (results.total_records || 1)) * 100).toFixed(1)}% of total`}
            />
            <StatCard
              label="Confirmed Attacks"
              value={results.attack_count}
              icon={ShieldAlert}
              accentColor="var(--color-attack)"
              subtitle={`${((results.attack_count / (results.total_records || 1)) * 100).toFixed(1)}% of total`}
            />
            <StatCard
              label="Suspicious (Novel)"
              value={results.suspicious_count}
              icon={AlertTriangle}
              accentColor="var(--color-suspicious)"
              subtitle="Autoencoder anomaly flag"
            />
          </div>

          {/* Verdict breakdown card */}
          <div className="card animate-in" style={{ marginBottom: 'var(--space-6)' }}>
            <div className="card-header">
              <div className="card-title">Verdict Distribution</div>
              <span className="card-subtitle">Dual-Model Combination (ADR-001)</span>
            </div>
            <div className="verdict-grid">
              <div className="verdict-item" style={{ borderColor: 'var(--color-normal-border)' }}>
                <div className="verdict-item-count" style={{ color: 'var(--color-normal)' }}>
                  {results.normal_count}
                </div>
                <div className="verdict-item-label">Normal</div>
              </div>
              <div className="verdict-item" style={{ borderColor: 'var(--color-attack-border)' }}>
                <div className="verdict-item-count" style={{ color: 'var(--color-attack)' }}>
                  {results.attack_count}
                </div>
                <div className="verdict-item-label">Attack</div>
              </div>
              <div className="verdict-item" style={{ borderColor: 'var(--color-suspicious-border)' }}>
                <div className="verdict-item-count" style={{ color: 'var(--color-suspicious)' }}>
                  {results.suspicious_count}
                </div>
                <div className="verdict-item-label">Suspicious</div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* View Toggle */}
      {(results || liveAlerts?.length > 0 || isFeedRunning) && (
        <div className="controls-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button
              className={`btn ${viewMode === 'results' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('results')}
              disabled={!results}
            >
              <Scan size={16} /> Batch Results ({results?.alerts?.length || 0})
            </button>
            <button
              className={`btn ${viewMode === 'live' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('live')}
            >
              <Activity size={16} /> Live Alert Feed ({liveAlerts?.length || 0})
              {liveAlerts?.length > 0 && (
                <span className="live-indicator" style={{ marginLeft: 'var(--space-2)' }}>
                  <span className="live-dot" />
                  LIVE
                </span>
              )}
            </button>
          </div>

          {viewMode === 'live' && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
              {isFeedRunning ? '⚡ Streaming traffic packets in real-time...' : 'Listening for WebSocket broadcast alerts'}
            </span>
          )}
        </div>
      )}

      {/* Alert Table */}
      <div className="animate-in">
        <AlertTable
          alerts={viewMode === 'live' ? (liveAlerts || []) : (results?.alerts || [])}
          showTimestamp={viewMode === 'live'}
          title={viewMode === 'live' ? 'Live Stream Alerts' : 'Batch Detection Results'}
        />
      </div>
    </div>
  );
}
