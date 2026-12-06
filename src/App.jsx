import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_BINS,
  POLL_INTERVAL_MS,
  RESET_BIN_01_PAYLOAD,
  SPIKE_PAYLOAD,
} from './config/fleetConfig';
import {
  fetchAllBinsFromFirebase,
  patchBinInFirebase,
} from './services/firebaseService';
import { haversineKm, optimizeFleetRoute } from './utils/routeOptimizer';
import { computeBinStatus, normalizeBinRecord } from './utils/statusEngine';
import { HeaderBar } from './components/HeaderBar';
import { AlertBanner } from './components/AlertBanner';
import { DemoControlBar } from './components/DemoControlBar';
import { FleetKpiStrip } from './components/FleetKpiStrip';
import { FleetMap } from './components/FleetMap';
import { HardwareNodeCard } from './components/HardwareNodeCard';
import { TelemetryChart } from './components/TelemetryChart';
import { RouteEfficiencyCard } from './components/RouteEfficiencyCard';
import { BinListCard } from './components/BinListCard';
import { DriverDispatchView } from './components/DriverDispatchView';

const THEME_STORAGE_KEY = 'ecogrid_theme';

function buildInitialBins() {
  const result = {};
  for (const id of Object.keys(DEFAULT_BINS)) {
    result[id] = normalizeBinRecord(id, DEFAULT_BINS[id], null);
  }
  return result;
}

function getInitialMode() {
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') === 'driver' ? 'driver' : 'supervisor';
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function interpolateAlongPath(coords, progress) {
  if (!coords || coords.length === 0) return null;
  if (coords.length === 1) {
    return { lat: coords[0][1], lng: coords[0][0] };
  }

  const segLengths = [];
  let totalLength = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const len = haversineKm(
      { lat: coords[i][1], lng: coords[i][0] },
      { lat: coords[i + 1][1], lng: coords[i + 1][0] }
    );
    segLengths.push(len);
    totalLength += len;
  }

  if (totalLength === 0) {
    return { lat: coords[0][1], lng: coords[0][0] };
  }

  const targetDist = Math.min(1, Math.max(0, progress)) * totalLength;
  let traversed = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (traversed + segLen >= targetDist || i === segLengths.length - 1) {
      const ratio = segLen > 0 ? (targetDist - traversed) / segLen : 0;
      const clampedRatio = Math.min(1, Math.max(0, ratio));
      const [lng1, lat1] = coords[i];
      const [lng2, lat2] = coords[i + 1];
      return {
        lat: lat1 + (lat2 - lat1) * clampedRatio,
        lng: lng1 + (lng2 - lng1) * clampedRatio,
      };
    }
    traversed += segLen;
  }

  const last = coords[coords.length - 1];
  return { lat: last[1], lng: last[0] };
}

export default function App() {
  const [mode, setMode] = useState(getInitialMode);
  const [theme, setTheme] = useState(getInitialTheme);
  const [bins, setBins] = useState(buildInitialBins);
  const [includeOrange, setIncludeOrange] = useState(false);
  const [firebaseOnline, setFirebaseOnline] = useState(false);
  const [hasHardwareData, setHasHardwareData] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(Date.now());
  const [isRouting, setIsRouting] = useState(false);
  const [isBusyPatching, setIsBusyPatching] = useState(false);
  const [collectingId, setCollectingId] = useState(null);
  const [selectedBinRequest, setSelectedBinRequest] = useState(null);
  const [alertDismissedSig, setAlertDismissedSig] = useState(null);
  const [toast, setToast] = useState(null);

  const [truckRunState, setTruckRunState] = useState({
    active: false,
    progress: 0,
    remainingKm: 0,
    remainingMin: 0,
    position: null,
  });

  const [history, setHistory] = useState(() => {
    const b1 = DEFAULT_BINS.bin_01;
    return [
      {
        ts: Date.now(),
        fill_percent: b1.fill_percent,
        gas_ppm: b1.gas_ppm,
        weight_kg: b1.weight_kg,
      },
    ];
  });

  const [routeInfo, setRouteInfo] = useState({
    orderedStops: [],
    distanceKm: 0,
    durationMin: 0,
    staticDistanceKm: 0,
    distanceSavedKm: 0,
    savedPercent: 0,
    geometry: null,
    engine: 'IDLE',
    fullMapsUrl: '',
  });

  const overrideUntilRef = useRef({});
  const lastHistoryPushRef = useRef(Date.now());
  const binsRef = useRef(bins);
  binsRef.current = bins;

  const showToast = useCallback((message, tone = 'info') => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleModeChange = useCallback((nextMode) => {
    setMode(nextMode);
    const url = new URL(window.location.href);
    if (nextMode === 'driver') {
      url.searchParams.set('mode', 'driver');
    } else {
      url.searchParams.delete('mode');
    }
    window.history.replaceState({}, '', url.toString());
  }, []);

  const recordBin01Sample = useCallback((bin01, force = false) => {
    if (!bin01) return;
    const now = Date.now();
    setHistory((prev) => {
      const last = prev[prev.length - 1];
      const changed =
        !last ||
        last.fill_percent !== bin01.fill_percent ||
        last.gas_ppm !== bin01.gas_ppm ||
        Number(last.weight_kg) !== Number(bin01.weight_kg);

      if (!changed && !force && now - lastHistoryPushRef.current < 9000) {
        return prev;
      }
      lastHistoryPushRef.current = now;
      const next = [
        ...prev,
        {
          ts: now,
          fill_percent: bin01.fill_percent,
          gas_ppm: bin01.gas_ppm,
          weight_kg: Number(bin01.weight_kg || 0),
        },
      ];
      return next.slice(-24);
    });
  }, []);

  // Poll Firebase Realtime Database every 3 seconds with cache: "no-store"
  useEffect(() => {
    let active = true;

    async function poll() {
      try {
        const result = await fetchAllBinsFromFirebase();
        if (!active) return;

        setFirebaseOnline(true);
        setHasHardwareData(result.hasHardwareData);
        setLastUpdated(result.timestamp);

        const now = Date.now();
        setBins((prev) => {
          const next = { ...result.bins };
          for (const id of Object.keys(overrideUntilRef.current)) {
            if (overrideUntilRef.current[id] > now && prev[id]) {
              next[id] = prev[id];
            }
          }
          recordBin01Sample(next.bin_01);
          return next;
        });
      } catch {
        if (!active) return;
        setFirebaseOnline(false);
        setHasHardwareData(false);
        setLastUpdated(Date.now());
        recordBin01Sample(binsRef.current.bin_01);
      }
    }

    poll();
    const intervalId = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(intervalId);
    };
  }, [recordBin01Sample]);

  // Compute signature of urgent RED bins for dismissible alert banner
  const redSignature = useMemo(() => {
    return Object.values(bins)
      .filter((b) => b.status === 'RED')
      .map((b) => b.id)
      .sort()
      .join(',');
  }, [bins]);

  const isAlertDismissed = Boolean(
    redSignature && alertDismissedSig === redSignature
  );

  useEffect(() => {
    if (alertDismissedSig !== null && alertDismissedSig !== redSignature) {
      setAlertDismissedSig(null);
    }
  }, [redSignature, alertDismissedSig]);

  // Compute a signature of eligible routing stops so OSRM only re-queries when needed
  const routingSignature = useMemo(() => {
    const statuses = Object.values(bins)
      .map((b) => `${b.id}:${b.status}`)
      .join('|');
    return `${includeOrange ? 'INC_ORANGE' : 'RED_ONLY'}::${statuses}`;
  }, [bins, includeOrange]);

  const runOptimization = useCallback(async (currentBins, withOrange) => {
    setIsRouting(true);
    try {
      const nextRoute = await optimizeFleetRoute(currentBins, withOrange);
      setRouteInfo(nextRoute);
    } finally {
      setIsRouting(false);
    }
  }, []);

  useEffect(() => {
    runOptimization(binsRef.current, includeOrange);
  }, [routingSignature, includeOrange, runOptimization]);

  // Stop active truck simulation if route stops change
  useEffect(() => {
    setTruckRunState({
      active: false,
      progress: 0,
      remainingKm: 0,
      remainingMin: 0,
      position: null,
    });
  }, [routeInfo.orderedStops]);

  // Animate truck smoothly along OSRM route coordinates
  useEffect(() => {
    if (!truckRunState.active || !routeInfo.geometry?.coordinates?.length) {
      return;
    }

    const coords = routeInfo.geometry.coordinates;
    const totalDurationMs = 10000;
    const startTime = performance.now();
    let rafId = null;

    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalDurationMs);
      const pos = interpolateAlongPath(coords, progress);
      const remainingKm = Math.max(0, routeInfo.distanceKm * (1 - progress));
      const remainingMin = Math.max(
        0,
        Math.ceil(routeInfo.durationMin * (1 - progress))
      );

      if (progress >= 1) {
        setTruckRunState({
          active: false,
          progress: 1,
          remainingKm: 0,
          remainingMin: 0,
          position: null,
        });
        showToast('Simulated truck run completed at Disposal Yard', 'success');
        return;
      }

      setTruckRunState({
        active: true,
        progress,
        remainingKm,
        remainingMin,
        position: pos,
      });

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    truckRunState.active,
    routeInfo.geometry,
    routeInfo.distanceKm,
    routeInfo.durationMin,
    showToast,
  ]);

  const handleToggleTruckRun = useCallback(() => {
    if (!routeInfo.geometry?.coordinates?.length) return;
    setTruckRunState((prev) => {
      if (prev.active) {
        return {
          active: false,
          progress: 0,
          remainingKm: 0,
          remainingMin: 0,
          position: null,
        };
      }
      const startCoord = routeInfo.geometry.coordinates[0];
      return {
        active: true,
        progress: 0,
        remainingKm: routeInfo.distanceKm,
        remainingMin: routeInfo.durationMin,
        position: { lat: startCoord[1], lng: startCoord[0] },
      };
    });
  }, [routeInfo]);

  const applyBinUpdate = useCallback(
    async (binId, patchPayload, toastMsg) => {
      overrideUntilRef.current[binId] = Date.now() + 5000;

      setBins((prev) => {
        const existing = prev[binId] || DEFAULT_BINS[binId];
        const merged = {
          ...existing,
          ...patchPayload,
        };
        merged.status = computeBinStatus(merged);
        const updated = { ...prev, [binId]: merged };
        if (binId === 'bin_01') {
          recordBin01Sample(merged, true);
        }
        return updated;
      });

      const res = await patchBinInFirebase(binId, patchPayload);
      if (res.ok) {
        setFirebaseOnline(true);
        showToast(`${toastMsg} (Synced to Firebase)`, 'success');
      } else {
        overrideUntilRef.current[binId] = Date.now() + 20000;
        showToast(`${toastMsg} (Applied locally — offline fallback)`, 'warn');
      }
    },
    [recordBin01Sample, showToast]
  );

  const handleSimulateSpike = useCallback(async () => {
    setIsBusyPatching(true);
    try {
      await applyBinUpdate(
        'bin_01',
        SPIKE_PAYLOAD,
        'Bin 01 spike simulated (88% fill, 820 ppm, 4.35 kg)'
      );
    } finally {
      setIsBusyPatching(false);
    }
  }, [applyBinUpdate]);

  const handleResetBin = useCallback(async () => {
    setIsBusyPatching(true);
    try {
      await applyBinUpdate(
        'bin_01',
        RESET_BIN_01_PAYLOAD,
        'Bin 01 reset to healthy baseline'
      );
    } finally {
      setIsBusyPatching(false);
    }
  }, [applyBinUpdate]);

  const handleMarkCollected = useCallback(
    async (binId) => {
      setCollectingId(binId);
      try {
        const target = binsRef.current[binId];
        const baselineGas = Number(target?.gas_baseline_ppm || 152);
        const collectedPayload = {
          fill_percent: 0,
          weight_kg: 0,
          gas_ppm: baselineGas,
          dist_a_cm: 40.0,
          dist_b_cm: 40.0,
          status: 'GREEN',
        };
        await applyBinUpdate(
          binId,
          collectedPayload,
          `${target?.ward || binId} marked collected`
        );
      } finally {
        setCollectingId(null);
      }
    },
    [applyBinUpdate]
  );

  const handleSelectBin = useCallback((binId) => {
    setSelectedBinRequest({ id: binId, seq: Date.now() });
  }, []);

  return (
    <div className="app-shell" data-theme={theme}>
      <HeaderBar
        mode={mode}
        onModeChange={handleModeChange}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        firebaseOnline={firebaseOnline}
        hasHardwareData={hasHardwareData}
        lastUpdated={lastUpdated}
      />

      <AlertBanner
        bins={bins}
        mode={mode}
        dismissed={isAlertDismissed}
        onDismiss={() => setAlertDismissedSig(redSignature)}
        onSwitchToDriver={() => handleModeChange('driver')}
      />

      <DemoControlBar
        includeOrange={includeOrange}
        onToggleOrange={setIncludeOrange}
        onSimulateSpike={handleSimulateSpike}
        onResetBin={handleResetBin}
        onReoptimize={() => runOptimization(bins, includeOrange)}
        isRouting={isRouting}
        isBusyPatching={isBusyPatching}
      />

      {mode === 'supervisor' && (
        <FleetKpiStrip bins={bins} routeInfo={routeInfo} />
      )}

      <main className={`workspace-grid ${mode === 'driver' ? 'driver-mode' : ''}`}>
        <section className="map-pane" aria-label="Fleet Map">
          <FleetMap
            bins={bins}
            routeInfo={routeInfo}
            selectedBinRequest={selectedBinRequest}
            mode={mode}
            theme={theme}
            truckPosition={truckRunState.position}
            onFocusBin01={() => handleSelectBin('bin_01')}
          />
        </section>

        <aside className="side-pane" aria-label="Telemetry and Dispatch Panel">
          {mode === 'supervisor' ? (
            <div className="supervisor-stack">
              <HardwareNodeCard bin={bins.bin_01} />
              <TelemetryChart history={history} />
              <RouteEfficiencyCard
                routeInfo={routeInfo}
                includeOrange={includeOrange}
              />
              <BinListCard
                bins={bins}
                routeInfo={routeInfo}
                onSelectBin={handleSelectBin}
              />
            </div>
          ) : (
            <DriverDispatchView
              routeInfo={routeInfo}
              onMarkCollected={handleMarkCollected}
              onSelectBin={handleSelectBin}
              collectingId={collectingId}
              truckRunState={truckRunState}
              onToggleTruckRun={handleToggleTruckRun}
            />
          )}
        </aside>
      </main>

      {toast && (
        <div className={`toast toast-${toast.tone}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
