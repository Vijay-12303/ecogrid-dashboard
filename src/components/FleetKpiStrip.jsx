import React from 'react';
import { Activity, AlertOctagon, AlertTriangle, CheckCircle2, Route } from 'lucide-react';

export function FleetKpiStrip({ bins, routeInfo }) {
  const binList = Object.values(bins);
  const redCount = binList.filter((b) => b.status === 'RED').length;
  const orangeCount = binList.filter((b) => b.status === 'ORANGE').length;
  const greenCount = binList.filter((b) => b.status === 'GREEN').length;
  const avgFill =
    binList.length > 0
      ? Math.round(
          binList.reduce((acc, b) => acc + Number(b.fill_percent || 0), 0) /
            binList.length
        )
      : 0;

  return (
    <section className="kpi-strip" aria-label="Fleet Key Performance Indicators">
      <div className="kpi-card kpi-red">
        <div className="kpi-head">
          <span>Urgent (RED)</span>
          <AlertOctagon size={15} />
        </div>
        <div className="kpi-value">{redCount}</div>
      </div>

      <div className="kpi-card kpi-orange">
        <div className="kpi-head">
          <span>Warning (ORANGE)</span>
          <AlertTriangle size={15} />
        </div>
        <div className="kpi-value">{orangeCount}</div>
      </div>

      <div className="kpi-card kpi-green">
        <div className="kpi-head">
          <span>Normal (GREEN)</span>
          <CheckCircle2 size={15} />
        </div>
        <div className="kpi-value">{greenCount}</div>
      </div>

      <div className="kpi-card">
        <div className="kpi-head">
          <span>Fleet Avg Fill</span>
          <Activity size={15} />
        </div>
        <div className="kpi-value">{avgFill}%</div>
      </div>

      <div className="kpi-card kpi-accent">
        <div className="kpi-head">
          <span>Active Route</span>
          <Route size={15} />
        </div>
        <div className="kpi-value">
          {routeInfo.orderedStops.length > 0
            ? `${routeInfo.distanceKm.toFixed(1)} km`
            : 'Standby'}
        </div>
      </div>
    </section>
  );
}
