import React from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Navigation,
  Truck,
  MapPin,
  Play,
  Square,
} from 'lucide-react';
import { DEPOT, DISPOSAL_YARD } from '../config/fleetConfig';
import { buildGoogleMapsStopUrl } from '../utils/routeOptimizer';

export function DriverDispatchView({
  routeInfo,
  onMarkCollected,
  onSelectBin,
  collectingId,
  truckRunState,
  onToggleTruckRun,
}) {
  const { orderedStops, distanceKm, durationMin, engine, fullMapsUrl } =
    routeInfo;

  const isRunning = truckRunState?.active;
  const displayDistance = isRunning
    ? truckRunState.remainingKm
    : orderedStops.length > 0
    ? distanceKm
    : 0;
  const displayEta = isRunning
    ? truckRunState.remainingMin
    : orderedStops.length > 0
    ? durationMin
    : 0;

  return (
    <div className="driver-view">
      <section className="card driver-summary-card">
        <div className="card-header">
          <div className="card-title-row">
            <Truck size={18} className="accent-icon" />
            <h2>Active Collection Route</h2>
          </div>
          <span
            className={`engine-badge ${
              engine === 'OSRM_LIVE'
                ? 'engine-live'
                : engine === 'FALLBACK'
                ? 'engine-fallback'
                : 'engine-idle'
            }`}
          >
            {engine === 'OSRM_LIVE'
              ? 'OSRM Live Road'
              : engine === 'FALLBACK'
              ? 'Fallback Estimate'
              : 'No Active Dispatch'}
          </span>
        </div>

        <div className="driver-metrics">
          <div className="metric-tile">
            <span className="metric-label">
              {isRunning ? 'Remaining Dist' : 'Total Distance'}
            </span>
            <strong className="metric-num tabular-nums">
              {displayDistance.toFixed(1)} km
            </strong>
          </div>
          <div className="metric-tile">
            <span className="metric-label">
              {isRunning ? 'Remaining ETA' : 'Est. Drive Time'}
            </span>
            <strong className="metric-num tabular-nums">{displayEta} min</strong>
          </div>
          <div className="metric-tile">
            <span className="metric-label">Queued Stops</span>
            <strong className="metric-num tabular-nums">
              {orderedStops.length}
            </strong>
          </div>
        </div>

        {isRunning && (
          <div className="live-run-banner" role="status">
            <span>
              Live Simulation: {Math.round(truckRunState.progress * 100)}% complete
            </span>
            <span>
              {truckRunState.remainingKm.toFixed(1)} km &bull;{' '}
              {truckRunState.remainingMin} min left
            </span>
          </div>
        )}

        {orderedStops.length > 0 && (
          <div className="driver-cta-row">
            {fullMapsUrl && (
              <a
                href={fullMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ minHeight: '42px' }}
              >
                <ExternalLink size={16} />
                <span>Open Full Multi-Stop Route in Google Maps</span>
              </a>
            )}
            <button
              type="button"
              className={`btn ${isRunning ? 'btn-danger' : 'btn-outline'}`}
              style={{ minHeight: '42px' }}
              onClick={onToggleTruckRun}
            >
              {isRunning ? <Square size={14} /> : <Play size={14} />}
              <span>{isRunning ? 'Stop Run' : 'Simulate Truck Run'}</span>
            </button>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div className="card-title-row">
            <MapPin size={16} className="accent-icon" />
            <h2>Ordered Pickup Sequence</h2>
          </div>
        </div>

        {orderedStops.length === 0 ? (
          <div className="empty-dispatch">
            <CheckCircle2 size={28} />
            <div>
              <strong>All bins are healthy!</strong>
              <p>
                No RED bins require collection right now. Toggle &ldquo;Include
                Orange Bins&rdquo; or simulate a spike to dispatch a route.
              </p>
            </div>
          </div>
        ) : (
          <div className="stop-timeline">
            <div className="stop-card endpoint-card">
              <div className="stop-card-top">
                <div className="stop-title-group">
                  <span className="stop-badge depot">D</span>
                  <div>
                    <strong>START: {DEPOT.name}</strong>
                    <div className="stop-sub">
                      {DEPOT.lat.toFixed(4)}, {DEPOT.lng.toFixed(4)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {orderedStops.map((stop, idx) => {
              const stopNo = idx + 1;
              const isCollecting = collectingId === stop.id;
              return (
                <div key={stop.id} className="stop-card">
                  <div
                    className="stop-card-top clickable"
                    onClick={() => onSelectBin(stop.id)}
                  >
                    <div className="stop-title-group">
                      <span className="stop-badge">{stopNo}</span>
                      <div>
                        <strong>{stop.name}</strong>
                        <div className="stop-sub">
                          Fill: {stop.fill_percent}% &bull; Gas: {stop.gas_ppm}{' '}
                          ppm &bull; Weight:{' '}
                          {Number(stop.weight_kg || 0).toFixed(2)} kg
                        </div>
                      </div>
                    </div>
                    <span className={`status-pill status-${stop.status}`}>
                      {stop.status}
                    </span>
                  </div>

                  <div className="stop-actions">
                    <a
                      href={buildGoogleMapsStopUrl(stop.lat, stop.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline"
                    >
                      <Navigation size={14} />
                      <span>Open in Google Maps</span>
                    </a>

                    <button
                      type="button"
                      className="btn btn-success"
                      disabled={isCollecting}
                      onClick={() => onMarkCollected(stop.id)}
                    >
                      <CheckCircle2 size={14} />
                      <span>
                        {isCollecting ? 'Updating...' : 'Mark Collected'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}

            <div className="stop-card endpoint-card">
              <div className="stop-card-top">
                <div className="stop-title-group">
                  <span className="stop-badge dump">Y</span>
                  <div>
                    <strong>FINAL STOP: {DISPOSAL_YARD.name}</strong>
                    <div className="stop-sub">
                      {DISPOSAL_YARD.lat.toFixed(4)},{' '}
                      {DISPOSAL_YARD.lng.toFixed(4)}
                    </div>
                  </div>
                </div>
                <a
                  href={buildGoogleMapsStopUrl(
                    DISPOSAL_YARD.lat,
                    DISPOSAL_YARD.lng
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  <Navigation size={14} />
                  <span>Open in Google Maps</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
