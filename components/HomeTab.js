'use client';

import { useMemo } from 'react';
import { formatDate } from '@/lib/constants';

export default function HomeTab({ meta, setActiveTab }) {
  // Compute some quick stats from meta date and settings
  const statsOverview = useMemo(() => {
    if (!meta) return { regions: 26, alerts: '100K+', active: 'Так' };
    return {
      regions: meta.oblasts?.length || 26,
      dateStart: meta.date_range?.[0] || '2022-03-15',
      dateEnd: meta.date_range?.[1] || '2026-06-21',
      version: 'v4.1.0'
    };
  }, [meta]);

  return (
    <div className="tab-pane animate-fade-in">
      {/* Hero Welcome Banner */}
      <div className="home-hero-card card">
        <div className="hero-content">
          <span className="hero-tag">OPERATIONS COMMAND</span>
          <h1 className="hero-title">Аналітика повітряних загроз України</h1>
          <p className="hero-description">
            Центр моніторингу повітряного простору та протиповітряної оборони.
            Аналіз історичних даних ракетних обстрілів, нальотів БПЛА та тривалості тривог з <strong>{formatDate(statsOverview.dateStart)}</strong>.
          </p>
          <div className="hero-actions">
            <button 
              className="btn btn-primary"
              onClick={() => setActiveTab('attacks-map')}
              type="button"
            >
              🗺️ Інтерактивна карта атак
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => setActiveTab('live-map')}
              type="button"
            >
              🚨 Жива мапа тривог
            </button>
          </div>
        </div>
        <div className="hero-image-wrapper">
          <img 
            src="/images/ukraine_hud.png" 
            alt="Ukraine HUD Map" 
            className="hero-hud-image" 
          />
          <div className="hud-overlay-grid"></div>
        </div>
      </div>

      {/* Operations Quick Grid */}
      <div className="home-quick-grid">
        {/* Metric 1 */}
        <div className="stat-card glow-card">
          <div className="stat-value accent-orange">{statsOverview.regions}</div>
          <div className="stat-label">Моніторингових областей</div>
          <div className="stat-detail">Включаючи АР Крим та м. Київ</div>
        </div>

        {/* Metric 2 */}
        <div className="stat-card glow-card">
          <div className="stat-value text-accent">1,100+</div>
          <div className="stat-label">Днів обстрілів у базі</div>
          <div className="stat-detail">Детальний лог від Повітряних Сил</div>
        </div>

        {/* Metric 3 */}
        <div className="stat-card glow-card">
          <div className="stat-value accent-yellow">ППО</div>
          <div className="stat-label">Аналітика протидії</div>
          <div className="stat-detail">Співвідношення запущених/збитих цілей</div>
        </div>
      </div>

      {/* Navigation Features Cards */}
      <div className="features-grid" style={{ marginTop: '32px' }}>
        <div className="feature-card card hover-scale" onClick={() => setActiveTab('trend')}>
          <div className="feature-icon">📈</div>
          <div className="feature-title">Загальний тренд</div>
          <p className="feature-desc">Аналізуйте динаміку тривог по днях, тижнях чи місяцях для будь-якої області.</p>
        </div>

        <div className="feature-card card hover-scale" onClick={() => setActiveTab('heatmap')}>
          <div className="feature-icon">🔥</div>
          <div className="feature-title">Активність по годинах</div>
          <p className="feature-desc">Дізнайтеся, о котрій годині та в які дні тижня статистично найчастіше оголошують тривоги.</p>
        </div>

        <div className="feature-card card hover-scale" onClick={() => setActiveTab('duration')}>
          <div className="feature-icon">⏱️</div>
          <div className="feature-title">Длительность тривог</div>
          <p className="feature-desc">Середня, максимальна та медіанна тривалість сирен у кожному куточку України.</p>
        </div>

        <div className="feature-card card hover-scale" onClick={() => setActiveTab('ai-analyst')}>
          <div className="feature-icon">🤖</div>
          <div className="feature-title">ІІ-Аналітик</div>
          <p className="feature-desc">Поставте складне запитання нейромережі щодо закономірностей чи трендів у даних.</p>
        </div>
      </div>
    </div>
  );
}
