'use client';

import { useState, useEffect } from 'react';
import { loadMeta } from '@/lib/dataProcessor';
import Header from './Header';
import TrendTab from './TrendTab';
import HeatmapTab from './HeatmapTab';
import DurationTab from './DurationTab';
import AIChatTab from './AIChatTab';

const TABS = [
  { id: 'trend', label: 'Загальний тренд', icon: '📈' },
  { id: 'heatmap', label: 'Години та дні', icon: '🔥' },
  { id: 'duration', label: 'Тривалість', icon: '⏱️' },
  { id: 'ai-analyst', label: 'ІІ-Аналітик', icon: '🤖' },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('trend');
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
    <>
      <Header meta={meta} />

      <nav className="tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            role="tab"
            aria-selected={activeTab === tab.id}
            type="button"
          >
            <span className="tab-icon">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </nav>

      <main className="dashboard">
        <div className="dashboard-layout">
          <div className="dashboard-main-content">
            {activeTab === 'trend' && <TrendTab meta={meta} />}
            {activeTab === 'heatmap' && <HeatmapTab meta={meta} />}
            {activeTab === 'duration' && <DurationTab meta={meta} />}
            {activeTab === 'ai-analyst' && <AIChatTab meta={meta} />}
          </div>
          
          <div className="dashboard-sidebar">
            <div className="card live-map-card">
              <div className="card-header">
                <div>
                  <div className="card-title">🚨 Жива мапа тривог</div>
                  <div className="card-subtitle">Мапа повітряних тривог України в реальному часі</div>
                </div>
              </div>
              <div className="live-map-container">
                <iframe
                  src="https://alerts.in.ua/?embed"
                  title="Мапа повітряних тривог"
                  frameBorder="0"
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
