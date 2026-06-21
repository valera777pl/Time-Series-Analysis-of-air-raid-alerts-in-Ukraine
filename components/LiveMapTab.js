'use client';

export default function LiveMapTab() {
  return (
    <div className="tab-pane animate-fade-in">
      <div className="card" style={{ paddingBottom: 0, overflow: 'hidden' }}>
        <div className="card-header" style={{ marginBottom: '16px' }}>
          <div>
            <div className="card-title">🚨 Жива мапа тривог</div>
            <div className="card-subtitle">
              Карта повітряних тривог України в реальному часі (оновлюється автоматично)
            </div>
          </div>
        </div>
        <div className="live-map-container" style={{ height: 'calc(100vh - 300px)', minHeight: '620px', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)' }}>
          <iframe
            src="https://alerts.in.ua/?embed"
            title="Мапа повітряних тривог"
            frameBorder="0"
            style={{ width: '100%', height: '100%', border: 'none' }}
          />
        </div>
      </div>
    </div>
  );
}
