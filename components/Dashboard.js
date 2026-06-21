'use client';

import { useState, useEffect } from 'react';
import { loadMeta } from '@/lib/dataProcessor';
import Header from './Header';
import LiveMapTab from './LiveMapTab';
import TrendTab from './TrendTab';
import AttacksMapTab from './AttacksMapTab';
import HeatmapTab from './HeatmapTab';
import DurationTab from './DurationTab';
import AIChatTab from './AIChatTab';

const TABS = [
  { id: 'live-map', label: 'Жива мапа', icon: '🚨' },
  { id: 'trend', label: 'Загальний тренд', icon: '📈' },
  { id: 'attacks-map', label: 'Карта атак та ППО', icon: '🗺️' },
  { id: 'heatmap', label: 'Години та дні', icon: '🔥' },
  { id: 'duration', label: 'Тривалість', icon: '⏱️' },
  { id: 'ai-analyst', label: 'ІІ-Аналітик', icon: '🤖' },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('live-map');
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
        <div className="dashboard-layout" style={{ gridTemplateColumns: '1fr' }}>
          <div className="dashboard-main-content">
            {activeTab === 'live-map' && <LiveMapTab />}
            {activeTab === 'trend' && <TrendTab meta={meta} />}
            {activeTab === 'attacks-map' && <AttacksMapTab meta={meta} />}
            {activeTab === 'heatmap' && <HeatmapTab meta={meta} />}
            {activeTab === 'duration' && <DurationTab meta={meta} />}
            {activeTab === 'ai-analyst' && <AIChatTab meta={meta} />}
          </div>
        </div>
      </main>
    </>
  );
}
