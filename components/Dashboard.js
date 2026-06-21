'use client';

import { useState, useEffect } from 'react';
import { loadMeta } from '@/lib/dataProcessor';
import Header from './Header';
import HomeTab from './HomeTab';
import LiveMapTab from './LiveMapTab';
import TrendTab from './TrendTab';
import AttacksMapTab from './AttacksMapTab';
import HeatmapTab from './HeatmapTab';
import DurationTab from './DurationTab';
import AIChatTab from './AIChatTab';

const TABS = [
  { id: 'home', label: 'Головна', icon: '🏠' },
  { id: 'live-map', label: 'Жива мапа', icon: '🚨' },
  { id: 'trend', label: 'Загальний тренд', icon: '📈' },
  { id: 'attacks-map', label: 'Карта атак та ППО', icon: '🗺️' },
  { id: 'heatmap', label: 'Години та дні', icon: '🔥' },
  { id: 'duration', label: 'Тривалість', icon: '⏱️' },
  { id: 'ai-analyst', label: 'ІІ-Аналітик', icon: '🤖' },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('home');
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMeta().then((data) => {
      setMeta(data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="loading-container" style={{ minHeight: '100vh' }}>
        <div className="loading-spinner" />
        <div className="loading-text">Завантаження даних тривог...</div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Left Sidebar */}
      <aside className="sidebar-nav">
        <div className="sidebar-brand">
          <span className="brand-logo-icon">📡</span>
          <div className="brand-text">
            <span className="brand-title">UA ALERTS</span>
            <span className="brand-subtitle">Control & Analytics</span>
          </div>
        </div>

        <nav className="nav-menu" role="tablist">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
              role="tab"
              aria-selected={activeTab === tab.id}
              type="button"
            >
              <span className="nav-icon">{tab.icon}</span>
              <span className="nav-label">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <div className="connection-status">
            <span className="status-indicator active"></span>
            <span>SYSTEM ACTIVE</span>
          </div>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="main-viewport">
        <Header meta={meta} />

        <main className="dashboard-content">
          {activeTab === 'home' && <HomeTab meta={meta} setActiveTab={setActiveTab} />}
          {activeTab === 'live-map' && <LiveMapTab />}
          {activeTab === 'trend' && <TrendTab meta={meta} />}
          {activeTab === 'attacks-map' && <AttacksMapTab meta={meta} />}
          {activeTab === 'heatmap' && <HeatmapTab meta={meta} />}
          {activeTab === 'duration' && <DurationTab meta={meta} />}
          {activeTab === 'ai-analyst' && <AIChatTab meta={meta} />}
        </main>
      </div>
    </div>
  );
}
