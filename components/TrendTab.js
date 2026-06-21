'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';
import { loadTrendData, getTrendSeries, mergeSeriesToChartData, getDateRange } from '@/lib/dataProcessor';
import { CHART_COLORS, PERIOD_PRESETS, GROUPING_MODES, formatNumber, formatDate, formatMonth } from '@/lib/constants';
import RegionSelector from './RegionSelector';

function CustomTooltip({ active, payload, label, grouping }) {
  if (!active || !payload?.length) return null;
  const displayDate = grouping === 'month'
    ? formatMonth(label)
    : formatDate(label);

  return (
    <div className="custom-tooltip">
      <div className="tooltip-title">{displayDate}</div>
      {payload.map((entry, idx) => (
        <div key={idx} className="tooltip-row">
          <span className="tooltip-dot" style={{ backgroundColor: entry.color }} />
          <span className="tooltip-label">{entry.name}</span>
          <span className="tooltip-value">{entry.value?.toLocaleString('uk-UA')}</span>
        </div>
      ))}
    </div>
  );
}

export default function TrendTab({ meta }) {
  const [trendData, setTrendData] = useState(null);
  const [selectedRegions, setSelectedRegions] = useState(['_total']);
  const [periodPreset, setPeriodPreset] = useState('6m');
  const [grouping, setGrouping] = useState('day');
  const [loading, setLoading] = useState(true);
  
  const [customStartDate, setCustomStartDate] = useState(() => meta?.date_range?.[0] || '');
  const [customEndDate, setCustomEndDate] = useState(() => meta?.date_range?.[1] || '');

  useEffect(() => {
    loadTrendData().then((data) => {
      setTrendData(data);
      setLoading(false);
    });
  }, []);

  const chartData = useMemo(() => {
    if (!trendData || !meta) return [];

    let startDate, endDate;
    if (periodPreset === 'custom') {
      startDate = customStartDate || meta.date_range[0];
      endDate = customEndDate || meta.date_range[1];
    } else {
      [startDate, endDate] = getDateRange(periodPreset, meta.date_range);
    }
    const series = getTrendSeries(trendData, selectedRegions, startDate, endDate, grouping);
    return mergeSeriesToChartData(series, meta);
  }, [trendData, meta, selectedRegions, periodPreset, grouping, customStartDate, customEndDate]);

  const regionLabels = useMemo(() => {
    return selectedRegions.map((r) =>
      r === '_total' ? 'Вся Україна' : (meta?.oblasts_ua?.[r] || r)
    );
  }, [selectedRegions, meta]);

  // Calculate summary stats
  const summaryStats = useMemo(() => {
    if (!chartData.length || !regionLabels.length) return null;
    const key = regionLabels[0];
    const values = chartData.map((d) => d[key] || 0);
    const total = values.reduce((a, b) => a + b, 0);
    const avg = total / values.length;
    const max = Math.max(...values);
    const maxDate = chartData[values.indexOf(max)]?.date;
    return { total, avg: Math.round(avg), max, maxDate };
  }, [chartData, regionLabels]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <div className="loading-text">Завантаження даних тренду...</div>
      </div>
    );
  }

  const formatXAxis = (value) => {
    if (grouping === 'month') return formatMonth(value);
    if (grouping === 'week') {
      const d = new Date(value);
      return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
    }
    const d = new Date(value);
    return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
  };

  return (
    <div className="tab-content">
      {/* Summary stats */}
      {summaryStats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value accent-blue">{summaryStats.total.toLocaleString('uk-UA')}</div>
            <div className="stat-label">Тривог за період</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{summaryStats.avg.toLocaleString('uk-UA')}</div>
            <div className="stat-label">
              Середня / {grouping === 'day' ? 'день' : grouping === 'week' ? 'тиждень' : 'місяць'}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-value accent-yellow">{summaryStats.max.toLocaleString('uk-UA')}</div>
            <div className="stat-label">Максимум</div>
            {summaryStats.maxDate && (
              <div className="stat-detail">{formatDate(summaryStats.maxDate)}</div>
            )}
          </div>
          <div className="stat-card">
            <div className="stat-value">{chartData.length}</div>
            <div className="stat-label">
              {grouping === 'day' ? 'Днів' : grouping === 'week' ? 'Тижнів' : 'Місяців'}
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="controls-bar">
        <RegionSelector
          oblasts={meta.oblasts}
          oblastsUa={meta.oblasts_ua}
          selected={selectedRegions}
          onChange={setSelectedRegions}
          mode="multi"
        />

        <div className="control-group">
          <label className="control-label">Період</label>
          <div className="btn-group">
            {PERIOD_PRESETS.map((p) => (
              <button
                key={p.value}
                className={`btn-group-item ${periodPreset === p.value ? 'active' : ''}`}
                onClick={() => setPeriodPreset(p.value)}
                type="button"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {periodPreset === 'custom' && (
          <>
            <div className="control-group">
              <label className="control-label">Початок</label>
              <input
                type="date"
                className="control-input"
                value={customStartDate}
                min={meta.date_range[0]}
                max={customEndDate || meta.date_range[1]}
                onChange={(e) => setCustomStartDate(e.target.value)}
              />
            </div>
            <div className="control-group">
              <label className="control-label">Кінець</label>
              <input
                type="date"
                className="control-input"
                value={customEndDate}
                min={customStartDate || meta.date_range[0]}
                max={meta.date_range[1]}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
            </div>
          </>
        )}

        <div className="control-group">
          <label className="control-label">Групування</label>
          <div className="btn-group">
            {GROUPING_MODES.map((g) => (
              <button
                key={g.value}
                className={`btn-group-item ${grouping === g.value ? 'active' : ''}`}
                onClick={() => setGrouping(g.value)}
                type="button"
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Динаміка тривог</div>
            <div className="card-subtitle">
              Кількість тривог за {grouping === 'day' ? 'добу' : grouping === 'week' ? 'тиждень' : 'місяць'}
            </div>
          </div>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height={380}>
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.08)" />
              <XAxis
                dataKey="date"
                tickFormatter={formatXAxis}
                stroke="rgba(148,163,184,0.3)"
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval="preserveStartEnd"
                minTickGap={60}
              />
              <YAxis
                stroke="rgba(148,163,184,0.3)"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(v) => formatNumber(v)}
              />
              <Tooltip content={<CustomTooltip grouping={grouping} />} />
              <Legend
                wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }}
              />
              {regionLabels.map((label, idx) => {
                const regionKey = selectedRegions[idx];
                let strokeColor = CHART_COLORS[idx % CHART_COLORS.length];
                if (regionKey === '_total') {
                  strokeColor = '#ff6200'; // Standard neon orange for All Ukraine
                } else if (meta?.oblasts) {
                  const oblastIdx = meta.oblasts.indexOf(regionKey);
                  if (oblastIdx !== -1) {
                    strokeColor = CHART_COLORS[oblastIdx % CHART_COLORS.length];
                  }
                }
                return (
                  <Line
                    key={label}
                    type="monotone"
                    dataKey={label}
                    stroke={strokeColor}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                    connectNulls
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
