'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend
} from 'recharts';
import { loadDurationData } from '@/lib/dataProcessor';
import { CHART_COLORS, formatDuration, formatMonth } from '@/lib/constants';
import RegionSelector from './RegionSelector';

function DurationTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="custom-tooltip">
      <div className="tooltip-title">{label}</div>
      {payload.map((entry, idx) => (
        <div key={idx} className="tooltip-row">
          <span className="tooltip-dot" style={{ backgroundColor: entry.fill || entry.color || entry.stroke }} />
          <span className="tooltip-label">{entry.name}</span>
          <span className="tooltip-value">
            {typeof entry.value === 'number' && entry.name?.includes('хв')
              ? formatDuration(entry.value)
              : entry.value?.toLocaleString('uk-UA')}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function DurationTab({ meta }) {
  const [durationData, setDurationData] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState(['_total']);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDurationData().then((data) => {
      setDurationData(data);
      setLoading(false);
    });
  }, []);

  const regionKey = selectedRegion[0] || '_total';
  const currentData = durationData?.[regionKey];

  // Distribution bar chart data
  const distributionData = useMemo(() => {
    if (!currentData) return [];
    return Object.entries(currentData.distribution).map(([label, count]) => ({
      bucket: label,
      count,
    }));
  }, [currentData]);

  // Monthly average duration line chart
  const monthlyAvgData = useMemo(() => {
    if (!currentData) return [];
    return Object.entries(currentData.monthly_avg).map(([month, avg]) => ({
      month,
      avg,
    }));
  }, [currentData]);

  // Region comparison data
  const regionComparisonData = useMemo(() => {
    if (!durationData || !meta) return [];
    return meta.oblasts
      .filter((o) => durationData[o])
      .map((o) => ({
        oblast: meta.oblasts_ua[o] || o,
        oblastKey: o,
        avg: durationData[o].stats.avg,
        median: durationData[o].stats.median,
        total: durationData[o].stats.total,
        max: durationData[o].stats.max,
      }))
      .sort((a, b) => b.avg - a.avg);
  }, [durationData, meta]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <div className="loading-text">Завантаження даних тривалості...</div>
      </div>
    );
  }

  if (!currentData) {
    return (
      <div className="no-data">
        <div className="no-data-icon">📊</div>
        <div>Немає даних для обраного регіону</div>
      </div>
    );
  }

  const stats = currentData.stats;
  const regionName = regionKey === '_total'
    ? 'Вся Україна'
    : (meta?.oblasts_ua?.[regionKey] || regionKey);

  return (
    <div className="tab-content">
      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value accent-blue">{formatDuration(stats.avg)}</div>
          <div className="stat-label">Середня тривалість</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatDuration(stats.median)}</div>
          <div className="stat-label">Медіана</div>
        </div>
        <div className="stat-card">
          <div className="stat-value accent-yellow">{formatDuration(stats.max)}</div>
          <div className="stat-label">Максимальна</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatDuration(stats.min)}</div>
          <div className="stat-label">Мінімальна</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatDuration(stats.p25)}</div>
          <div className="stat-label">25-й перцентиль</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{formatDuration(stats.p75)}</div>
          <div className="stat-label">75-й перцентиль</div>
        </div>
      </div>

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

      <div className="charts-grid">
        {/* Distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Розподіл тривалості: {regionName}</div>
              <div className="card-subtitle">Скільки тривог якої тривалості</div>
            </div>
          </div>
          <div className="chart-container" style={{ minHeight: 300 }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={distributionData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis
                  dataKey="bucket"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                />
                <Tooltip content={<DurationTooltip />} />
                <Bar
                  dataKey="count"
                  name="Кількість тривог"
                  fill="var(--accent-orange)"
                  radius={[4, 4, 0, 0]}
                  fillOpacity={0.8}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly avg duration trend */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Середня тривалість по місяцях</div>
              <div className="card-subtitle">Як змінюється тривалість тривог з часом</div>
            </div>
          </div>
          <div className="chart-container" style={{ minHeight: 300 }}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={monthlyAvgData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
                <XAxis
                  dataKey="month"
                  tickFormatter={formatMonth}
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                  interval="preserveStartEnd"
                  minTickGap={40}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  stroke="rgba(148,163,184,0.3)"
                  tickFormatter={(v) => `${Math.round(v)} хв`}
                />
                <Tooltip content={<DurationTooltip />} />
                <Line
                  type="monotone"
                  dataKey="avg"
                  name="Сер. тривалість (хв)"
                  stroke="#facc15"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Region comparison table */}
      <div className="card" style={{ marginTop: 'var(--space-xl)' }}>
        <div className="card-header">
          <div>
            <div className="card-title">Порівняння регіонів за тривалістю</div>
            <div className="card-subtitle">Відсортовано за середньою тривалістю (від найбільшої)</div>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="comparison-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Область</th>
                <th>Середня</th>
                <th>Медіана</th>
                <th>Макс</th>
                <th>Всього тривог</th>
              </tr>
            </thead>
            <tbody>
              {regionComparisonData.map((row, idx) => (
                <tr
                  key={row.oblastKey}
                  onClick={() => setSelectedRegion([row.oblastKey])}
                  style={{ cursor: 'pointer' }}
                >
                  <td className="value-cell">{idx + 1}</td>
                  <td>{row.oblast}</td>
                  <td className="value-cell">{formatDuration(row.avg)}</td>
                  <td className="value-cell">{formatDuration(row.median)}</td>
                  <td className="value-cell">{formatDuration(row.max)}</td>
                  <td className="value-cell">{row.total.toLocaleString('uk-UA')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
