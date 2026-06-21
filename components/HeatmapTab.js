'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts';
import { loadHeatmapData } from '@/lib/dataProcessor';
import { CHART_COLORS, DAY_NAMES_SHORT, HOUR_LABELS } from '@/lib/constants';
import RegionSelector from './RegionSelector';

function HeatmapTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-title">{label}</div>
      {payload.map((entry, idx) => (
        <div key={idx} className="tooltip-row">
          <span className="tooltip-dot" style={{ backgroundColor: entry.fill || entry.color }} />
          <span className="tooltip-label">{entry.name}</span>
          <span className="tooltip-value">{entry.value?.toLocaleString('uk-UA')}</span>
        </div>
      ))}
    </div>
  );
}

function HeatmapGrid({ matrix, dayNames }) {
  const maxVal = Math.max(...matrix.flat(), 1);

  const getCellColor = (value) => {
    if (value === 0) return 'rgba(255, 98, 0, 0.03)';
    const intensity = value / maxVal;
    if (intensity < 0.2) return `rgba(255, 98, 0, ${0.08 + intensity * 0.4})`;
    if (intensity < 0.5) return `rgba(255, 98, 0, ${0.15 + intensity * 0.5})`;
    if (intensity < 0.75) return `rgba(255, 60, 0, ${0.3 + intensity * 0.4})`;
    return `rgba(239, 68, 68, ${0.4 + intensity * 0.5})`;
  };

  return (
    <div>
      <div className="heatmap-grid">
        {matrix.map((row, dayIdx) => (
          <div key={dayIdx} className="heatmap-row">
            <span className="heatmap-label">{dayNames[dayIdx]}</span>
            {row.map((value, hourIdx) => (
              <div
                key={hourIdx}
                className="heatmap-cell"
                style={{ backgroundColor: getCellColor(value) }}
                title={`${dayNames[dayIdx]} ${String(hourIdx).padStart(2, '0')}:00 — ${value} тривог`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="heatmap-hour-labels">
        {Array.from({ length: 24 }, (_, i) => (
          <span key={i} className="heatmap-hour-label">
            {i % 3 === 0 ? String(i).padStart(2, '0') : ''}
          </span>
        ))}
      </div>
      <div className="heatmap-legend">
        <span className="heatmap-legend-text">Менше</span>
        <div className="heatmap-legend-bar" />
        <span className="heatmap-legend-text">Більше</span>
      </div>
    </div>
  );
}

export default function HeatmapTab({ meta }) {
  const [heatmapData, setHeatmapData] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState(['_total']);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHeatmapData().then((data) => {
      setHeatmapData(data);
      setLoading(false);
    });
  }, []);

  const regionKey = selectedRegion[0] || '_total';
  const currentData = heatmapData?.[regionKey];

  // Prepare hourly bar chart data
  const hourlyChartData = useMemo(() => {
    if (!currentData) return [];
    return currentData.by_hour.map((count, hour) => ({
      hour: `${String(hour).padStart(2, '0')}:00`,
      count,
    }));
  }, [currentData]);

  // Prepare daily bar chart data
  const dailyChartData = useMemo(() => {
    if (!currentData) return [];
    return currentData.by_day.map((count, day) => ({
      day: DAY_NAMES_SHORT[day],
      count,
    }));
  }, [currentData]);

  // Find peak hours
  const peakStats = useMemo(() => {
    if (!currentData) return null;
    const hourly = currentData.by_hour;
    const maxHour = hourly.indexOf(Math.max(...hourly));
    const minHour = hourly.indexOf(Math.min(...hourly));
    const daily = currentData.by_day;
    const maxDay = daily.indexOf(Math.max(...daily));
    const minDay = daily.indexOf(Math.min(...daily));
    const total = hourly.reduce((a, b) => a + b, 0);

    // Night (22-06) vs Day (06-22) ratio
    const nightCount = hourly.slice(22).reduce((a, b) => a + b, 0) + hourly.slice(0, 6).reduce((a, b) => a + b, 0);
    const dayCount = total - nightCount;

    return {
      peakHour: `${String(maxHour).padStart(2, '0')}:00`,
      quietHour: `${String(minHour).padStart(2, '0')}:00`,
      peakDay: DAY_NAMES_SHORT[maxDay],
      quietDay: DAY_NAMES_SHORT[minDay],
      nightPercent: Math.round((nightCount / total) * 100),
      dayPercent: Math.round((dayCount / total) * 100),
    };
  }, [currentData]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <div className="loading-text">Завантаження теплової карти...</div>
      </div>
    );
  }

  const regionName = regionKey === '_total'
    ? 'Вся Україна'
    : (meta?.oblasts_ua?.[regionKey] || regionKey);

  return (
    <div className="tab-content">
      {/* Stats */}
      {peakStats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value accent-yellow">{peakStats.peakHour}</div>
            <div className="stat-label">Пік тривог (година)</div>
          </div>
          <div className="stat-card">
            <div className="stat-value accent-blue">{peakStats.quietHour}</div>
            <div className="stat-label">Найменше тривог</div>
          </div>
          <div className="stat-card">
            <div className="stat-value accent-yellow">{peakStats.peakDay}</div>
            <div className="stat-label">Найнебезпечніший день</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{peakStats.nightPercent}%</div>
            <div className="stat-label">Нічні тривоги (22-06)</div>
            <div className="stat-detail">{peakStats.dayPercent}% денні</div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="controls-bar">
        <RegionSelector
          oblasts={meta.oblasts}
          oblastsUa={meta.oblasts_ua}
          selected={selectedRegion}
          onChange={setSelectedRegion}
          mode="single"
        />
      </div>

      {/* Heatmap */}
      <div className="card" style={{ marginBottom: 'var(--space-xl)' }}>
        <div className="card-header">
          <div>
            <div className="card-title">🔥 Теплова карта: {regionName}</div>
            <div className="card-subtitle">Розподіл тривог за годинами та днями тижня</div>
          </div>
        </div>
        {currentData && (
          <HeatmapGrid matrix={currentData.matrix} dayNames={DAY_NAMES_SHORT} />
        )}
      </div>

      {/* Charts row */}
      <div className="charts-grid">
        {/* Hourly distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Розподіл за годинами</div>
              <div className="card-subtitle">Коли найчастіше вмикаються сирени</div>
            </div>
          </div>
          <div className="chart-container" style={{ minHeight: 280 }}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={hourlyChartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                  interval={2}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                />
                <Tooltip content={<HeatmapTooltip />} />
                <Bar
                  dataKey="count"
                  name="Тривоги"
                  fill="var(--accent-orange)"
                  radius={[3, 3, 0, 0]}
                  fillOpacity={0.8}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Розподіл за днями тижня</div>
              <div className="card-subtitle">Які дні найнебезпечніші</div>
            </div>
          </div>
          <div className="chart-container" style={{ minHeight: 280 }}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={dailyChartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                />
                <Tooltip content={<HeatmapTooltip />} />
                <Bar
                  dataKey="count"
                  name="Тривоги"
                  fill="#facc15"
                  radius={[3, 3, 0, 0]}
                  fillOpacity={0.8}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
