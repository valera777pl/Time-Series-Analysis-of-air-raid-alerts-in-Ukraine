export default function Header({ meta }) {
  return (
    <header className="header">
      <div className="header-logo">
        <div className="header-logo-icon">🛡️</div>
        <div>
          <div className="header-title">Air Raid Alert Analytics</div>
          <div className="header-subtitle">Аналітика повітряних тривог України</div>
        </div>
      </div>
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
