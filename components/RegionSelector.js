'use client';

import { useState, useRef, useEffect } from 'react';
import { CHART_COLORS } from '@/lib/constants';

export default function RegionSelector({ oblasts, oblastsUa, selected, onChange, mode = 'multi' }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (mode === 'single') {
    return (
      <div className="control-group">
        <label className="control-label">Регіон</label>
        <select
          className="control-select"
          value={selected[0] || '_total'}
          onChange={(e) => onChange([e.target.value])}
        >
          <option value="_total">🇺🇦 Вся Україна</option>
          {oblasts.map((o) => (
            <option key={o} value={o}>
              {oblastsUa[o] || o}
            </option>
          ))}
        </select>
      </div>
    );
  }

  const toggleRegion = (oblast) => {
    if (selected.includes(oblast)) {
      if (selected.length === 1) return; // keep at least one
      onChange(selected.filter((s) => s !== oblast));
    } else {
      if (selected.length >= 6) return; // max 6 for comparison
      onChange([...selected, oblast]);
    }
  };

  const selectAll = () => onChange(['_total']);
  const clearToTotal = () => onChange(['_total']);

  const getDisplayText = () => {
    if (selected.length === 1 && selected[0] === '_total') return '🇺🇦 Вся Україна';
    if (selected.length === 1) return oblastsUa[selected[0]] || selected[0];
    return `${selected.length} регіонів обрано`;
  };

  return (
    <div className="control-group">
      <label className="control-label">Регіони (макс. 6)</label>
      <div className="multi-select-container" ref={containerRef}>
        <button
          className={`multi-select-trigger ${isOpen ? 'open' : ''}`}
          onClick={() => setIsOpen(!isOpen)}
          type="button"
        >
          <span>{getDisplayText()}</span>
          <span style={{ fontSize: '10px', opacity: 0.5 }}>{isOpen ? '▲' : '▼'}</span>
        </button>

        {isOpen && (
          <div className="multi-select-dropdown">
            <div
              className={`multi-select-option ${selected.includes('_total') ? 'selected' : ''}`}
              onClick={() => {
                onChange(['_total']);
                setIsOpen(false);
              }}
            >
              <div className="multi-select-checkbox">
                {selected.includes('_total') && '✓'}
              </div>
              <span>🇺🇦 Вся Україна</span>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', margin: '4px 0' }} />

            {oblasts.map((oblast, idx) => (
              <div
                key={oblast}
                className={`multi-select-option ${selected.includes(oblast) ? 'selected' : ''}`}
                onClick={() => {
                  // Remove _total when selecting specific regions
                  const newSelected = selected.filter(s => s !== '_total');
                  if (newSelected.includes(oblast)) {
                    const filtered = newSelected.filter(s => s !== oblast);
                    onChange(filtered.length === 0 ? ['_total'] : filtered);
                  } else {
                    if (newSelected.length >= 6) return;
                    onChange([...newSelected, oblast]);
                  }
                }}
              >
                <div className="multi-select-checkbox">
                  {selected.includes(oblast) && '✓'}
                </div>
                <span
                  className="chip-dot"
                  style={{
                    display: 'inline-block',
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    marginRight: 6,
                    flexShrink: 0,
                  }}
                />
                <span>{oblastsUa[oblast] || oblast}</span>
              </div>
            ))}

            <div className="multi-select-actions">
              <button className="multi-select-action-btn" onClick={clearToTotal} type="button">
                Скинути
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
