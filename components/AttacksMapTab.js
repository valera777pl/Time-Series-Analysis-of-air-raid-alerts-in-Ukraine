'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { loadAttacksData, getDateRange } from '@/lib/dataProcessor';
import { PERIOD_PRESETS, formatDate, formatNumber } from '@/lib/constants';
import { UKRAINE_SVG_PATHS } from '@/lib/ukrainePaths';

// Local mapping for Ukrainian oblast names
const REGIONS_UA = {
  'cherkasy': 'Черкаська область',
  'chernihiv': 'Чернігівська область',
  'chernivtsi': 'Чернівецька область',
  'crimea': 'АР Крим',
  'dnipropetrovsk': 'Дніпропетровська область',
  'donetsk': 'Донецька область',
  'ivano-frankivsk': 'Івано-Франківська область',
  'kharkiv': 'Харківська область',
  'kherson': 'Херсонська область',
  'khmelnytskyi': 'Хмельницька область',
  'kirovohrad': 'Кіровоградська область',
  'kyiv': 'Київська область',
  'kyiv-city': 'м. Київ',
  'luhansk': 'Луганська область',
  'lviv': 'Львівська область',
  'mykolaiv': 'Миколаївська область',
  'odessa': 'Одеська область',
  'poltava': 'Полтавська область',
  'rivne': 'Рівненська область',
  'sumy': 'Сумська область',
  'ternopil': 'Тернопільська область',
  'vinnytsia': 'Вінницька область',
  'volyn': 'Волинська область',
  'zakarpattia': 'Закарпатська область',
  'zaporizhia': 'Запорізька область',
  'zhytomyr': 'Житомирська область',
};

export default function AttacksMapTab({ meta }) {
  const [attacksData, setAttacksData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [periodPreset, setPeriodPreset] = useState('6m');
  const [weaponType, setWeaponType] = useState('all'); // all, drone, missile
  
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  // Actual available date range for attacks data
  const attackDateRange = useMemo(() => {
    if (!attacksData?.daily_data) return { min: '2022-09-28', max: '2026-06-20' };
    const dates = Object.keys(attacksData.daily_data).sort();
    return {
      min: dates[0] || '2022-09-28',
      max: dates[dates.length - 1] || '2026-06-20'
    };
  }, [attacksData]);

  // Set initial custom date states when attacksData loads
  useEffect(() => {
    if (attacksData?.daily_data) {
      const dates = Object.keys(attacksData.daily_data).sort();
      const minDate = dates[0] || '2022-09-28';
      const maxDate = dates[dates.length - 1] || '2026-06-20';
      setCustomStartDate(minDate);
      setCustomEndDate(maxDate);
    }
  }, [attacksData]);

  // Hover and select states
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const [selectedRegions, setSelectedRegions] = useState([]);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const handleRegionToggle = (regId) => {
    setSelectedRegions((prev) => {
      if (prev.includes(regId)) {
        return prev.filter((id) => id !== regId);
      } else {
        return [...prev, regId];
      }
    });
  };

  const mapContainerRef = useRef(null);

  useEffect(() => {
    loadAttacksData().then((data) => {
      setAttacksData(data);
      setLoading(false);
    });
  }, []);

  // Filter and aggregate data for selected period
  const aggregatedData = useMemo(() => {
    if (!attacksData || !meta) return null;

    let startDate, endDate;
    if (periodPreset === 'custom') {
      startDate = customStartDate || attackDateRange.min;
      endDate = customEndDate || attackDateRange.max;
    } else {
      [startDate, endDate] = getDateRange(periodPreset, meta.date_range);
    }

    const regionStats = {};
    const allRegionKeys = [...Object.keys(UKRAINE_SVG_PATHS), '_unresolved', '_total'];
    for (const key of allRegionKeys) {
      regionStats[key] = { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
    }

    // Sum up daily counts within the date range
    for (const [date, dayData] of Object.entries(attacksData.daily_data)) {
      if (date >= startDate && date <= endDate) {
        for (const [regId, stats] of Object.entries(dayData)) {
          if (!regionStats[regId]) {
            regionStats[regId] = { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
          }
          regionStats[regId].d_l += stats.d_l || 0;
          regionStats[regId].d_d += stats.d_d || 0;
          regionStats[regId].m_l += stats.m_l || 0;
          regionStats[regId].m_d += stats.m_d || 0;
        }
      }
    }

    return { regionStats, startDate, endDate };
  }, [attacksData, meta, periodPreset, customStartDate, customEndDate]);

  // Find max value in a region to normalize the map colors
  const maxIntensity = useMemo(() => {
    if (!aggregatedData) return 1;
    let maxVal = 0;
    for (const [regId, stats] of Object.entries(aggregatedData.regionStats)) {
      if (regId === '_total' || regId === '_unresolved') continue;
      let val = 0;
      if (weaponType === 'all') val = stats.d_l + stats.m_l;
      else if (weaponType === 'drone') val = stats.d_l;
      else if (weaponType === 'missile') val = stats.m_l;

      if (val > maxVal) maxVal = val;
    }
    return maxVal || 1;
  }, [aggregatedData, weaponType]);

  // Helper to color regions
  const getRegionColor = (regId) => {
    if (!aggregatedData) return 'rgba(255, 255, 255, 0.05)';
    const stats = aggregatedData.regionStats[regId];
    if (!stats) return 'rgba(255, 255, 255, 0.05)';

    let val = 0;
    if (weaponType === 'all') val = stats.d_l + stats.m_l;
    else if (weaponType === 'drone') val = stats.d_l;
    else if (weaponType === 'missile') val = stats.m_l;

    if (val === 0) return 'rgba(30, 41, 59, 0.35)'; // Dark empty slate for no attacks

    const ratio = val / maxIntensity; // 0 = least, 1 = most
    // Map to a beautiful military orange-red gradient (opacity 0.15 to 0.9)
    const opacity = 0.15 + ratio * 0.75;
    return `rgba(239, 68, 68, ${opacity})`;
  };

  const handleMouseMove = (e) => {
    if (mapContainerRef.current) {
      const rect = mapContainerRef.current.getBoundingClientRect();
      // Position tooltip relative to container or absolute screen
      setTooltipPos({
        x: e.clientX - rect.left + 15,
        y: e.clientY - rect.top + 15
      });
    }
  };

  // Get ranked list of regions for the ranking sidebar
  const rankedRegions = useMemo(() => {
    if (!aggregatedData) return [];
    
    return Object.entries(UKRAINE_SVG_PATHS)
      .map(([id, info]) => {
        const stats = aggregatedData.regionStats[id] || { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
        const total = stats.d_l + stats.m_l;
        const destroyed = stats.d_d + stats.m_d;
        
        let sortValue = total;
        if (weaponType === 'drone') sortValue = stats.d_l;
        else if (weaponType === 'missile') sortValue = stats.m_l;

        return {
          id,
          name: REGIONS_UA[id] || info.name,
          stats,
          sortValue
        };
      })
      .filter(item => item.sortValue > 0)
      .sort((a, b) => b.sortValue - a.sortValue);
  }, [aggregatedData, weaponType]);

  if (loading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner" />
        <div className="loading-text">Завантаження карти атак...</div>
      </div>
    );
  }

  // Active details shown in the info box (either selected regions, hovered region, or whole Ukraine)
  const hasSelection = selectedRegions.length > 0;
  
  let displayStats = { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
  let displayTitle = '';

  if (hasSelection) {
    selectedRegions.forEach((regId) => {
      const stats = aggregatedData.regionStats[regId];
      if (stats) {
        displayStats.d_l += stats.d_l || 0;
        displayStats.d_d += stats.d_d || 0;
        displayStats.m_l += stats.m_l || 0;
        displayStats.m_d += stats.m_d || 0;
      }
    });

    if (selectedRegions.length === 1) {
      displayTitle = REGIONS_UA[selectedRegions[0]] || selectedRegions[0];
    } else if (selectedRegions.length <= 3) {
      displayTitle = selectedRegions.map((r) => REGIONS_UA[r] || r).join(', ');
    } else {
      displayTitle = `Вибрано областей: ${selectedRegions.length}`;
    }
  } else if (hoveredRegion) {
    displayStats = aggregatedData.regionStats[hoveredRegion] || { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
    displayTitle = REGIONS_UA[hoveredRegion] || hoveredRegion;
  } else {
    displayStats = aggregatedData.regionStats['_total'] || { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
    displayTitle = 'Вся Україна';
  }

  const showRegionDetails = hasSelection || (hoveredRegion && hoveredRegion !== '_total');

  // Overall totals for calculate shot down rate
  const totalDronesL = displayStats.d_l;
  const totalDronesD = displayStats.d_d;
  const dronesPct = totalDronesL > 0 ? Math.round((totalDronesD / totalDronesL) * 100) : 0;

  const totalMissilesL = displayStats.m_l;
  const totalMissilesD = displayStats.m_d;
  const missilesPct = totalMissilesL > 0 ? Math.round((totalMissilesD / totalMissilesL) * 100) : 0;

  let grandTotalL = 0;
  let grandTotalD = 0;
  if (weaponType === 'all') {
    grandTotalL = totalDronesL + totalMissilesL;
    grandTotalD = totalDronesD + totalMissilesD;
  } else if (weaponType === 'drone') {
    grandTotalL = totalDronesL;
    grandTotalD = totalDronesD;
  } else if (weaponType === 'missile') {
    grandTotalL = totalMissilesL;
    grandTotalD = totalMissilesD;
  }
  const totalPct = grandTotalL > 0 ? Math.round((grandTotalD / grandTotalL) * 100) : 0;

  // Unresolved counts (if viewing nationwide)
  const unresolvedStats = aggregatedData.regionStats['_unresolved'] || { d_l: 0, d_d: 0, m_l: 0, m_d: 0 };
  const hasUnresolved = !showRegionDetails && (unresolvedStats.d_l > 0 || unresolvedStats.m_l > 0);

  return (
    <div className="tab-pane">
      {/* Control bar */}
      <div className="controls-card card">
        <div className="controls-row">
          {/* Preset Buttons */}
          <div className="control-group">
            <label className="control-label">Період</label>
            <div className="btn-group">
              {PERIOD_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  className={`btn-group-item ${periodPreset === preset.value ? 'active' : ''}`}
                  onClick={() => setPeriodPreset(preset.value)}
                  type="button"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Weapon Type Filter */}
          <div className="control-group">
            <label className="control-label">Тип озброєння</label>
            <div className="btn-group">
              <button
                className={`btn-group-item ${weaponType === 'all' ? 'active' : ''}`}
                onClick={() => setWeaponType('all')}
                type="button"
              >
                🎯 Все разом
              </button>
              <button
                className={`btn-group-item ${weaponType === 'missile' ? 'active' : ''}`}
                onClick={() => setWeaponType('missile')}
                type="button"
              >
                🚀 Ракети
              </button>
              <button
                className={`btn-group-item ${weaponType === 'drone' ? 'active' : ''}`}
                onClick={() => setWeaponType('drone')}
                type="button"
              >
                🛸 Шахеди/БПЛА
              </button>
            </div>
          </div>
        </div>

        {/* Custom date range selects */}
        {periodPreset === 'custom' && (
          <div className="controls-row date-range-row animate-fade-in" style={{ marginTop: '16px' }}>
            <div className="control-group">
              <label className="control-label">Початок періоду</label>
              <input
                type="date"
                className="control-input"
                value={customStartDate}
                min={attackDateRange.min}
                max={customEndDate || attackDateRange.max}
                onChange={(e) => setCustomStartDate(e.target.value)}
              />
            </div>
            <div className="control-group">
              <label className="control-label">Кінець періоду</label>
              <input
                type="date"
                className="control-input"
                value={customEndDate}
                min={customStartDate || attackDateRange.min}
                max={attackDateRange.max}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="period-legend" style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div>
            📊 Дані за період: <strong>{formatDate(aggregatedData.startDate)}</strong> — <strong>{formatDate(aggregatedData.endDate)}</strong>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: '11px', fontStyle: 'italic' }}>
            ℹ️ Детальні дані про ракетні та дронові обстріли доступні з <strong>{attackDateRange.min ? new Date(attackDateRange.min).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }) : '28 вересня 2022 року'}</strong> по <strong>{attackDateRange.max ? new Date(attackDateRange.max).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }) : '20 червня 2026 року'}</strong>.
          </div>
        </div>
      </div>

      {/* Main Grid: Map & Stats */}
      <div className="map-dashboard-grid">
        {/* Left Side: SVG Map */}
        <div className="card map-card">
          <div className="card-header">
            <div>
              <div className="card-title">🗺️ Інтерактивна карта обстрілів</div>
              <div className="card-subtitle">
                Наведіть на область для перегляду статистики атак. Округляється розподіл цілей у групових обстрілах.
              </div>
            </div>
          </div>

          <div className="map-view-container" ref={mapContainerRef} onMouseMove={handleMouseMove}>
            <svg
              className="ukraine-svg-map"
              viewBox="0 0 1000 670"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g>
                {Object.entries(UKRAINE_SVG_PATHS).map(([id, region]) => {
                  const isHovered = hoveredRegion === id;
                  const isSelected = selectedRegions.includes(id);
                  
                  return (
                    <path
                      key={id}
                      d={region.d}
                      id={id}
                      name={region.name}
                      fill={getRegionColor(id)}
                      className={`map-region-path ${isHovered ? 'hovered' : ''} ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleRegionToggle(id)}
                      onMouseEnter={() => setHoveredRegion(id)}
                      onMouseLeave={() => setHoveredRegion(null)}
                    />
                  );
                })}
              </g>
            </svg>



            {/* Hover Tooltip */}
            {hoveredRegion && (
              <div
                className="map-tooltip custom-tooltip"
                style={{
                  position: 'absolute',
                  left: `${tooltipPos.x}px`,
                  top: `${tooltipPos.y}px`,
                  pointerEvents: 'none',
                  zIndex: 100,
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div className="tooltip-title" style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>
                  📍 {REGIONS_UA[hoveredRegion] || hoveredRegion}
                </div>
                {/* Total Stats */}
                <div className="tooltip-row" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '6px', marginBottom: '6px' }}>
                  <span className="tooltip-label" style={{ fontWeight: '500' }}>
                    {weaponType === 'all' && 'Всього запущено:'}
                    {weaponType === 'drone' && 'Запущено БПЛА:'}
                    {weaponType === 'missile' && 'Запущено ракет:'}
                  </span>
                  <span className="tooltip-value" style={{ color: '#fff', fontWeight: 'bold' }}>
                    {weaponType === 'all' && Math.round((aggregatedData.regionStats[hoveredRegion]?.d_l || 0) + (aggregatedData.regionStats[hoveredRegion]?.m_l || 0))}
                    {weaponType === 'drone' && Math.round(aggregatedData.regionStats[hoveredRegion]?.d_l || 0)}
                    {weaponType === 'missile' && Math.round(aggregatedData.regionStats[hoveredRegion]?.m_l || 0)}
                  </span>
                </div>
                {/* Drone Stats */}
                {(weaponType === 'all' || weaponType === 'drone') && (
                  <div className="tooltip-row" style={{ fontSize: '12px' }}>
                    <span className="tooltip-dot" style={{ backgroundColor: '#2dd4bf' }} />
                    <span className="tooltip-label">Шахеди/БПЛА:</span>
                    <span className="tooltip-value">
                      {Math.round(aggregatedData.regionStats[hoveredRegion]?.d_l || 0)} / збито {Math.round(aggregatedData.regionStats[hoveredRegion]?.d_d || 0)}
                    </span>
                  </div>
                )}
                {/* Missile Stats */}
                {(weaponType === 'all' || weaponType === 'missile') && (
                  <div className="tooltip-row" style={{ fontSize: '12px' }}>
                    <span className="tooltip-dot" style={{ backgroundColor: '#3b82f6' }} />
                    <span className="tooltip-label">Ракети:</span>
                    <span className="tooltip-value">
                      {Math.round(aggregatedData.regionStats[hoveredRegion]?.m_l || 0)} / збито {Math.round(aggregatedData.regionStats[hoveredRegion]?.m_d || 0)}
                    </span>
                  </div>
                )}
                <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                  *Натисніть на область для фіксації
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Detailed Stats Panel */}
        <div className="map-stats-panel">
          {/* Card 1: Focus Region Summary */}
          <div className="card stats-detail-card">
            <div className="card-header" style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '12px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                <div>
                  <div className="card-title" style={{ fontSize: '18px', color: 'var(--accent-glow)' }}>
                    {displayTitle}
                  </div>
                  <div className="card-subtitle">Детальна статистика ППО</div>
                </div>
                {hasSelection && (
                  <button 
                    className="reset-selection-btn"
                    onClick={() => setSelectedRegions([])}
                    type="button"
                  >
                    Скинути всі ✕
                  </button>
                )}
              </div>
            </div>

            {/* Total Efficiency Block */}
            <div className="efficiency-giant-display">
              <div className="efficiency-value-circle">
                <span className="eff-pct">{totalPct}%</span>
                <span className="eff-label">Збито загалом</span>
              </div>
              <div className="efficiency-counts">
                <div className="eff-stat-item">
                  <div className="eff-stat-num">{Math.round(grandTotalL)}</div>
                  <div className="eff-stat-lbl">Запущено цілей</div>
                </div>
                <div className="eff-stat-item">
                  <div className="eff-stat-num" style={{ color: 'var(--success-color)' }}>{Math.round(grandTotalD)}</div>
                  <div className="eff-stat-lbl">Збито силами ПВО</div>
                </div>
              </div>
            </div>

            {/* Weapon Type Progress Bars */}
            <div className="stats-breakdown-list" style={{ marginTop: '24px' }}>
              {/* Drones */}
              {(weaponType === 'all' || weaponType === 'drone') && (
                <div className="breakdown-item">
                  <div className="breakdown-item-header">
                    <span style={{ fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🛸 БПЛА / Шахеди
                    </span>
                    <span style={{ fontWeight: 'bold' }}>{dronesPct}% ({Math.round(totalDronesD)}/{Math.round(totalDronesL)})</span>
                  </div>
                  <div className="breakdown-progress-bar">
                     <div className="progress-fill" style={{ width: `${dronesPct}%`, backgroundColor: '#2dd4bf' }} />
                  </div>
                </div>
              )}

              {/* Missiles */}
              {(weaponType === 'all' || weaponType === 'missile') && (
                <div className="breakdown-item" style={{ marginTop: weaponType === 'all' ? '16px' : '0px' }}>
                  <div className="breakdown-item-header">
                    <span style={{ fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      🚀 Ракети
                    </span>
                    <span style={{ fontWeight: 'bold' }}>{missilesPct}% ({Math.round(totalMissilesD)}/{Math.round(totalMissilesL)})</span>
                  </div>
                  <div className="breakdown-progress-bar">
                    <div className="progress-fill" style={{ width: `${missilesPct}%`, backgroundColor: '#3b82f6' }} />
                  </div>
                </div>
              )}
            </div>

            {/* Unresolved / General Alerts Explanation (only on Nationwide view) */}
            {hasUnresolved && (
              <div className="unresolved-info-box" style={{ marginTop: '20px', padding: '12px', borderRadius: '6px', backgroundColor: 'rgba(255,255,255,0.02)', border: '1px dashed rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                  ℹ️ Загальнонаціональні цілі
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                  З них <strong>{Math.round(unresolvedStats.d_l + unresolvedStats.m_l)}</strong> цілей (
                  {Math.round(unresolvedStats.m_l)} ракет та {Math.round(unresolvedStats.d_l)} БПЛА
                  ) було запущено по загальних напрямках (напр., «Україна», «Південь») без точної локалізації у сводках Воздушних Сил.
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Leaderboard / Ranked List */}
          <div className="card rank-list-card" style={{ marginTop: '16px', maxHeight: '350px', display: 'flex', flexDirection: 'column' }}>
            <div className="card-header" style={{ paddingBottom: '8px' }}>
              <div className="card-title" style={{ fontSize: '15px' }}>🏆 Рейтинг областей за атаками</div>
              <div className="card-subtitle">Регіони, що зазнали найбільше обстрілів за вибраний період</div>
            </div>
            
            <div className="rank-list-scrollable" style={{ overflowY: 'auto', flex: 1, paddingRight: '4px', marginTop: '12px' }}>
              {rankedRegions.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px 0', fontSize: '13px' }}>
                  Немає даних за цей період
                </div>
              ) : (
                rankedRegions.map((item, idx) => {
                  const val = item.sortValue;
                  const d_l = item.stats.d_l;
                  const m_l = item.stats.m_l;
                  const isSelected = selectedRegions.includes(item.id);
                  
                  return (
                    <div
                      key={item.id}
                      className={`rank-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleRegionToggle(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderBottom: '1px solid rgba(255,255,255,0.03)',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s',
                        backgroundColor: isSelected ? 'rgba(239, 68, 68, 0.08)' : 'transparent',
                        marginBottom: '4px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-secondary)', width: '20px' }}>
                          {idx + 1}.
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: isSelected ? 'bold' : 'normal' }}>
                          {item.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textAlign: 'right' }}>
                          {weaponType === 'all' && `🛸${Math.round(d_l)}  🚀${Math.round(m_l)}`}
                          {weaponType === 'drone' && `🛸 ${Math.round(d_l)}`}
                          {weaponType === 'missile' && `🚀 ${Math.round(m_l)}`}
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--accent-glow)' }}>
                          {Math.round(val)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
