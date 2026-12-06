import React from 'react';
import { MapPin } from 'lucide-react';

export function BinListCard({ bins, routeInfo, onSelectBin }) {
  const stopOrderMap = {};
  routeInfo.orderedStops.forEach((stop, idx) => {
    stopOrderMap[stop.id] = idx + 1;
  });

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-row">
          <MapPin size={16} className="accent-icon" />
          <h2>All Ward Bins</h2>
        </div>
        <span className="card-hint">Click to fly &amp; inspect</span>
      </div>

      <div className="bin-list">
        {Object.values(bins).map((bin) => {
          const stopNumber = stopOrderMap[bin.id];
          return (
            <button
              key={bin.id}
              type="button"
              className="bin-row"
              onClick={() => onSelectBin(bin.id)}
            >
              <div className="bin-row-main">
                <div className="bin-row-title">
                  {stopNumber && (
                    <span className="mini-stop-badge" title={`Stop #${stopNumber}`}>
                      #{stopNumber}
                    </span>
                  )}
                  <span>{bin.name}</span>
                </div>
                <div className="bin-row-meta">
                  Fill {bin.fill_percent}% &bull; Gas {bin.gas_ppm} ppm &bull;{' '}
                  {Number(bin.weight_kg || 0).toFixed(2)} kg
                </div>
              </div>
              <span className={`status-pill status-${bin.status}`}>
                {bin.status}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
