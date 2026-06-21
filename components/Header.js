'use client';

import { useState, useEffect } from 'react';

export default function Header({ meta }) {
  const [liveData, setLiveData] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchLiveAlerts() {
      try {
        const res = await fetch('/api/live-alerts');
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (active) {
          setLiveData(data);
        }
      } catch (err) {
        console.error('Failed to load live status:', err);
      }
    }

    fetchLiveAlerts();
    const interval = setInterval(fetchLiveAlerts, 15000); // refresh every 15 seconds

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  const getAlertStatus = (oblastKey, states) => {
    if (!states || !meta) return { active: false, changed: null };
    const uaName = meta.oblasts_ua[oblastKey];
    if (!uaName) return { active: false, changed: null };

    // Crimea and Sevastopol are permanently under air raid alert status on official trackers
    if (oblastKey === 'Autonomous Republic of Crimea' || oblastKey === 'Sevastopol City') {
      return { active: true, changed: '2022-12-11 00:00:00' };
    }

    const apiName = uaName === 'м. Київ' ? 'м. Київ' : `${uaName} oblast`; // fallback or match
    // Find matching key case-insensitively or by substring to ensure robust matching
    const matchingKey = Object.keys(states).find(k => {
      if (uaName === 'м. Київ') return k === 'м. Київ';
      return k.startsWith(uaName);
    });
    
    const stateInfo = matchingKey ? states[matchingKey] : null;
    return {
      active: stateInfo?.alertnow || false,
      changed: stateInfo?.changed || null,
    };
  };

  const getActiveAlertsCount = () => {
    if (!liveData?.states || !meta) return 0;
    let count = 0;
    meta.oblasts.forEach((o) => {
      const status = getAlertStatus(o, liveData.states);
      if (status.active) count++;
    });
    return count;
  };

  const activeCount = getActiveAlertsCount();
  const anyActive = activeCount > 0;

  return (
    <header className="header">
      <div className="header-logo">
        <div className="header-logo-icon">🛡️</div>
        <div>
          <div className="header-title">Air Raid Alert Analytics</div>
          <div className="header-subtitle">Аналітика повітряних тривог України</div>
        </div>
      </div>

      {meta && (
        <div className="live-monitor">
          <div className="live-monitor-title">
            <span className={`live-pulse-dot ${anyActive ? 'active' : ''}`} />
            <span className="live-monitor-text">
              {anyActive ? `🚨 АКТИВНІ ТРИВОГИ: ${activeCount}` : '🟢 Активних тривог немає'}
            </span>
          </div>
          <div className="live-monitor-grid">
            {meta.oblasts.map((o) => {
              const status = getAlertStatus(o, liveData?.states);
              const name = meta.oblasts_ua[o] || o;
              const formattedTime = status.changed
                ? status.changed.split(' ')[1]?.substring(0, 5) || ''
                : '';
              const tooltip = `${name}: ${status.active ? '🔴 ТРИВОГА' : '🟢 ВІДБІЙ'}${
                formattedTime ? ` (з ${formattedTime})` : ''
              }`;

              return (
                <div key={o} className="live-dot-wrapper">
                  <div className={`live-dot ${status.active ? 'active' : ''}`} />
                  <span className="live-tooltip">{tooltip}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="header-meta">
        <div className="header-stat">
          <div className="header-stat-value">
            {meta ? meta.total_alerts.toLocaleString('uk-UA') : '—'}
          </div>
          <div className="header-stat-label">Тривог</div>
        </div>
        <div className="header-stat">
          <div className="header-stat-value">
            {meta ? meta.oblasts.length : '—'}
          </div>
          <div className="header-stat-label">Областей</div>
        </div>
        <div className="header-stat">
          <div className="header-stat-value" style={{ fontSize: '0.85rem' }}>
            {meta ? meta.date_range[0].split('-').reverse().join('.') : '—'}
            {' → '}
            {meta ? meta.date_range[1].split('-').reverse().join('.') : '—'}
          </div>
          <div className="header-stat-label">Період</div>
        </div>
      </div>
    </header>
  );
}
