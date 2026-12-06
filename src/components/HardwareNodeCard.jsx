import React from 'react';
import { Cpu, Gauge, Wind, Weight, Radio } from 'lucide-react';
import { getTriggerDetails } from '../utils/statusEngine';

function formatUptime(ms) {
  if (!ms || ms <= 0) return 'Standby';
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function HardwareNodeCard({ bin }) {
  if (!bin) return null;
  const details = getTriggerDetails(bin);
  const fillClamped = Math.min(100, Math.max(0, Number(bin.fill_percent || 0)));

  return (
    <section className="card hardware-card">
      <div className="card-header">
        <div className="card-title-row">
          <Cpu size={16} className="accent-icon" />
          <h2>Live Hardware Node (bin_01)</h2>
        </div>
        <span className={`status-pill status-${details.status}`}>
          {details.status}
        </span>
      </div>

      <p className={`trigger-line trigger-${details.status}`}>
        {details.summary}
      </p>

      <div className="sensor-grid">
        <div className="sensor-box">
          <div className="sensor-label">
            <Gauge size={13} />
            <span>Fill Level</span>
          </div>
          <div className="sensor-val tabular-nums">{fillClamped}%</div>
          <div className="segmented-bar" aria-label={`Fill level ${fillClamped}%`}>
            {Array.from({ length: 10 }, (_, idx) => {
              const segStart = idx * 10;
              const segFill = Math.min(10, Math.max(0, fillClamped - segStart)) * 10;
              return (
                <div key={idx} className="segmented-cell">
                  <div
                    className={`segmented-cell-fill fill-${details.status}`}
                    style={{ width: `${segFill}%` }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="sensor-box">
          <div className="sensor-label">
            <Wind size={13} />
            <span>MQ-135 Gas</span>
          </div>
          <div className="sensor-val tabular-nums">{bin.gas_ppm} ppm</div>
          <div className="sensor-sub">
            Baseline {bin.gas_baseline_ppm || 152} ppm &bull;{' '}
            {Number(bin.gas_voltage || 0).toFixed(2)}V
          </div>
        </div>

        <div className="sensor-box">
          <div className="sensor-label">
            <Weight size={13} />
            <span>Load Cell Weight</span>
          </div>
          <div className="sensor-val tabular-nums">
            {Number(bin.weight_kg || 0).toFixed(2)} kg
          </div>
          <div className="sensor-sub">
            Warn &ge; 2.5 kg &bull; Urgent &ge; 4.0 kg
          </div>
        </div>

        <div className="sensor-box">
          <div className="sensor-label">
            <Radio size={13} />
            <span>Dual Ultrasonic</span>
          </div>
          <div className="sensor-val us-split tabular-nums">
            <span>A: {Number(bin.dist_a_cm || 0).toFixed(1)} cm</span>
            <span>B: {Number(bin.dist_b_cm || 0).toFixed(1)} cm</span>
          </div>
          <div className="sensor-sub">
            {bin.source || 'esp32_hardware'} &bull; Up {formatUptime(bin.uptime_ms)}
          </div>
        </div>
      </div>
    </section>
  );
}
