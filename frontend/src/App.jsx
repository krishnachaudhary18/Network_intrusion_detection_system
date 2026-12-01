/**
 * Polaris NIDS — App Root Component
 * Layout with sidebar navigation and React Router page routing.
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import Sidebar from './components/Sidebar';
import DetectionPage from './pages/DetectionPage';
import DataInsightsPage from './pages/DataInsightsPage';
import ModelEvaluationPage from './pages/ModelEvaluationPage';
import AboutPage from './pages/AboutPage';
import { useWebSocket } from './hooks/useWebSocket';

export default function App() {
  const { alerts: liveAlerts, isConnected, clearAlerts } = useWebSocket();

  return (
    <Router>
      <div className="app-layout">
        <Sidebar isConnected={isConnected} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<DetectionPage liveAlerts={liveAlerts} />} />
            <Route path="/insights" element={<DataInsightsPage />} />
            <Route path="/evaluation" element={<ModelEvaluationPage />} />
            <Route path="/about" element={<AboutPage />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
