import React from 'react';
import { BarChart3, Fuel, Leaf } from 'lucide-react';

const DIESEL_LITERS_PER_KM = 0.35;
const CO2_KG_PER_LITER = 2.68;

export function RouteEfficiencyCard({ routeInfo, includeOrange }) {
  const engineLabel =
    routeInfo.engine === 'OSRM_LIVE'
      ? 'OSRM Live Road'
      : routeInfo.engine === 'FALLBACK'
      ? 'Haversine Fallback'
      : 'Standby (All Healthy)';

  const engineClass =
    routeInfo.engine === 'OSRM_LIVE'
      ? 'engine-live'
      : routeInfo.engine === 'FALLBACK'
      ? 'engine-fallback'
      : 'engine-idle';

  const fuelSavedL = routeInfo.distanceSavedKm * DIESEL_LITERS_PER_KM;
  const co2ReducedKg = fuelSavedL * CO2_KG_PER_LITER;

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title-row">
          <BarChart3 size={16} className="accent-icon" />
          <h2>Dynamic vs. Static Route</h2>
        </div>
        <span className={`engine-badge ${engineClass}`}>{engineLabel}</span>
      </div>

      <div className="efficiency-grid">
        <div className="metric-tile">
          <span className="metric-label">Dynamic Route</span>
          <strong className="metric-num tabular-nums">
            {routeInfo.orderedStops.length > 0
              ? `${routeInfo.distanceKm.toFixed(1)} km`
              : '0.0 km'}
          </strong>
          <span className="metric-sub">
            {routeInfo.orderedStops.length} stop
            {routeInfo.orderedStops.length === 1 ? '' : 's'} &bull;{' '}
            {routeInfo.durationMin} min ETA
          </span>
        </div>

        <div className="metric-tile">
          <span className="metric-label">Static Milk-Run</span>
          <strong className="metric-num muted tabular-nums">
            {routeInfo.staticDistanceKm.toFixed(1)} km
          </strong>
          <span className="metric-sub">All 5 ward bins fixed</span>
        </div>

        <div className="metric-tile savings-tile">
          <span className="metric-label">Distance Saved</span>
          <strong className="metric-num savings-num tabular-nums">
            {routeInfo.savedPercent}%
          </strong>
          <span className="metric-sub">
            -{routeInfo.distanceSavedKm.toFixed(1)} km avoided
          </span>
        </div>
      </div>

      <div className="eco-savings-row">
        <div className="metric-tile savings-tile">
          <span className="metric-label">
            <Fuel size={12} />
            <span>Fuel Saved</span>
          </span>
          <strong className="metric-num savings-num tabular-nums">
            {fuelSavedL.toFixed(2)} L
          </strong>
          <span className="metric-sub">Diesel @ 0.35 L/km</span>
        </div>

        <div className="metric-tile savings-tile">
          <span className="metric-label">
            <Leaf size={12} />
            <span>CO₂ Reduced</span>
          </span>
          <strong className="metric-num savings-num tabular-nums">
            {co2ReducedKg.toFixed(2)} kg
          </strong>
          <span className="metric-sub">Emissions @ 2.68 kg/L</span>
        </div>
      </div>

      <div className="route-policy-note">
        Routing filter:{' '}
        <strong>
          {includeOrange ? 'RED + ORANGE bins' : 'RED bins only'}
        </strong>{' '}
        (GREEN bins always skipped).
      </div>
    </section>
  );
}
