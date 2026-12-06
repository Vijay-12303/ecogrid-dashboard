import React from 'react';
import { TrendingUp } from 'lucide-react';

function buildPolylinePoints(samples, accessor, maxValue, width, height, pad) {
  if (samples.length === 0) return '';
  if (samples.length === 1) {
    const val = Math.min(maxValue, Math.max(0, accessor(samples[0])));
    const y = height - pad - (val / maxValue) * (height - pad * 2);
    return `${pad},${y.toFixed(1)} ${width - pad},${y.toFixed(1)}`;
  }

  const usableW = width - pad * 2;
  const usableH = height - pad * 2;

  return samples
    .map((sample, idx) => {
      const x = pad + (idx / (samples.length - 1)) * usableW;
      const val = Math.min(maxValue, Math.max(0, accessor(sample)));
      const y = height - pad - (val / maxValue) * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function TelemetryChart({ history }) {
  const width = 420;
  const height = 132;
  const pad = 12;

  const maxGas = Math.max(
    900,
    ...history.map((h) => Number(h.gas_ppm || 0) + 50)
  );
  const maxWeight = 6.0;

  const fillPoints = buildPolylinePoints(
    history,
    (d) => d.fill_percent,
    100,
    width,
    height,
    pad
  );
  const gasPoints = buildPolylinePoints(
    history,
    (d) => d.gas_ppm,
    maxGas,
    width,
    height,
    pad
  );
  const weightPoints = buildPolylinePoints(
    history,
    (d) => d.weight_kg,
    maxWeight,
    width,
    height,
    pad
  );

  const latest = history[history.length - 1];

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-row">
          <TrendingUp size={16} className="accent-icon" />
          <h2>Telemetry Trend (bin_01)</h2>
        </div>
        <span className="chart-samples">{history.length} samples</span>
      </div>

      <div className="chart-legend">
        <span className="legend-pill fill-series">
          Fill: {latest ? `${latest.fill_percent}%` : '—'}
        </span>
        <span className="legend-pill gas-series">
          Gas: {latest ? `${latest.gas_ppm} ppm` : '—'}
        </span>
        <span className="legend-pill weight-series">
          Weight: {latest ? `${Number(latest.weight_kg).toFixed(2)} kg` : '—'}
        </span>
      </div>

      <div className="chart-container">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="telemetry-svg"
          role="img"
          aria-label="Live Bin 01 Telemetry History"
        >
          {[0.25, 0.5, 0.75].map((ratio) => {
            const y = pad + ratio * (height - pad * 2);
            return (
              <line
                key={ratio}
                x1={pad}
                y1={y}
                x2={width - pad}
                y2={y}
                stroke="var(--chart-grid)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
            );
          })}

          {fillPoints && (
            <polyline
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={fillPoints}
            />
          )}
          {gasPoints && (
            <polyline
              fill="none"
              stroke="var(--orange)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={gasPoints}
            />
          )}
          {weightPoints && (
            <polyline
              fill="none"
              stroke="#af52de"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={weightPoints}
            />
          )}
        </svg>
      </div>
    </section>
  );
}
