import { DEPOT, DISPOSAL_YARD, OSRM_BASE_URL } from '../config/fleetConfig';
import { shouldRouteBin } from './statusEngine';

export function haversineKm(a, b) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function nearestNeighborIndices(startIdx, targetIndices, costMatrix) {
  const unvisited = new Set(targetIndices);
  const ordered = [];
  let current = startIdx;

  while (unvisited.size > 0) {
    let bestCandidate = null;
    let bestCost = Infinity;

    for (const candidate of unvisited) {
      const cost = costMatrix?.[current]?.[candidate];
      const numericCost = typeof cost === 'number' && Number.isFinite(cost) ? cost : Infinity;
      if (numericCost < bestCost) {
        bestCost = numericCost;
        bestCandidate = candidate;
      }
    }

    if (bestCandidate === null) {
      bestCandidate = unvisited.values().next().value;
    }

    ordered.push(bestCandidate);
    unvisited.delete(bestCandidate);
    current = bestCandidate;
  }

  return ordered;
}

function nearestNeighborHaversine(origin, bins) {
  const unvisited = [...bins];
  const ordered = [];
  let current = origin;

  while (unvisited.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < unvisited.length; i++) {
      const dist = haversineKm(current, unvisited[i]);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    const [next] = unvisited.splice(bestIdx, 1);
    ordered.push(next);
    current = next;
  }

  return ordered;
}

export function buildGoogleMapsFullRouteUrl(orderedStops) {
  if (!orderedStops || orderedStops.length === 0) return '';
  const waypoints = orderedStops.map((b) => `${b.lat},${b.lng}`).join('|');
  return `https://www.google.com/maps/dir/?api=1&origin=${DEPOT.lat},${DEPOT.lng}&destination=${DISPOSAL_YARD.lat},${DISPOSAL_YARD.lng}&waypoints=${encodeURIComponent(waypoints)}&travelmode=driving`;
}

export function buildGoogleMapsStopUrl(lat, lng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
}

async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function optimizeFleetRoute(binsMap, includeOrange) {
  const allBins = Object.values(binsMap);
  const eligibleBins = allBins.filter((b) => shouldRouteBin(b, includeOrange));

  if (eligibleBins.length === 0) {
    // Compute static full-fleet route distance if possible, or estimate
    let staticDistanceKm = 0;
    const staticSeq = [DEPOT, ...allBins, DISPOSAL_YARD];
    for (let i = 0; i < staticSeq.length - 1; i++) {
      staticDistanceKm += haversineKm(staticSeq[i], staticSeq[i + 1]) * 1.3;
    }

    return {
      orderedStops: [],
      distanceKm: 0,
      durationMin: 0,
      staticDistanceKm,
      distanceSavedKm: staticDistanceKm,
      savedPercent: 100,
      geometry: null,
      engine: 'IDLE',
      fullMapsUrl: '',
    };
  }

  const nodes = [DEPOT, ...allBins, DISPOSAL_YARD];
  const dumpIdx = nodes.length - 1;
  const urgentIndices = eligibleBins.map((ub) =>
    nodes.findIndex((n) => n.id === ub.id)
  );

  try {
    const coordsStr = nodes.map((n) => `${n.lng},${n.lat}`).join(';');
    const tableUrl = `${OSRM_BASE_URL}/table/v1/driving/${coordsStr}?annotations=duration,distance`;
    const tableData = await fetchJsonWithTimeout(tableUrl, 6000);
    if (tableData.code !== 'Ok') {
      throw new Error('OSRM table error');
    }

    const durMatrix = tableData.durations;
    const distMatrix = tableData.distances;

    const orderedIdx = nearestNeighborIndices(0, urgentIndices, durMatrix);
    const orderedStops = orderedIdx.map((idx) => nodes[idx]);

    // Static milk-run baseline across all ward bins
    let staticMeters = distMatrix[0][1] || 0;
    for (let i = 1; i < allBins.length; i++) {
      staticMeters += distMatrix[i][i + 1] || 0;
    }
    staticMeters += distMatrix[allBins.length][dumpIdx] || 0;
    const staticDistanceKm = staticMeters / 1000;

    const fullSeq = [DEPOT, ...orderedStops, DISPOSAL_YARD];
    const routeCoords = fullSeq.map((n) => `${n.lng},${n.lat}`).join(';');
    const routeUrl = `${OSRM_BASE_URL}/route/v1/driving/${routeCoords}?overview=full&geometries=geojson`;
    const routeData = await fetchJsonWithTimeout(routeUrl, 6000);
    if (routeData.code !== 'Ok' || !routeData.routes?.[0]) {
      throw new Error('OSRM route error');
    }

    const bestRoute = routeData.routes[0];
    const distanceKm = bestRoute.distance / 1000;
    const durationMin = Math.max(1, Math.round(bestRoute.duration / 60));
    const distanceSavedKm = Math.max(0, staticDistanceKm - distanceKm);
    const savedPercent =
      staticDistanceKm > 0
        ? Math.max(0, Math.round((distanceSavedKm / staticDistanceKm) * 100))
        : 0;

    return {
      orderedStops,
      distanceKm,
      durationMin,
      staticDistanceKm,
      distanceSavedKm,
      savedPercent,
      geometry: bestRoute.geometry,
      engine: 'OSRM_LIVE',
      fullMapsUrl: buildGoogleMapsFullRouteUrl(orderedStops),
    };
  } catch {
    // Graceful Haversine fallback when OSRM is slow or offline
    const orderedStops = nearestNeighborHaversine(DEPOT, eligibleBins);
    const fullSeq = [DEPOT, ...orderedStops, DISPOSAL_YARD];

    let distanceKm = 0;
    for (let i = 0; i < fullSeq.length - 1; i++) {
      distanceKm += haversineKm(fullSeq[i], fullSeq[i + 1]) * 1.3;
    }

    const staticSeq = [DEPOT, ...allBins, DISPOSAL_YARD];
    let staticDistanceKm = 0;
    for (let i = 0; i < staticSeq.length - 1; i++) {
      staticDistanceKm += haversineKm(staticSeq[i], staticSeq[i + 1]) * 1.3;
    }

    const durationMin = Math.max(1, Math.round((distanceKm / 25) * 60));
    const distanceSavedKm = Math.max(0, staticDistanceKm - distanceKm);
    const savedPercent =
      staticDistanceKm > 0
        ? Math.max(0, Math.round((distanceSavedKm / staticDistanceKm) * 100))
        : 0;

    return {
      orderedStops,
      distanceKm,
      durationMin,
      staticDistanceKm,
      distanceSavedKm,
      savedPercent,
      geometry: {
        type: 'LineString',
        coordinates: fullSeq.map((n) => [n.lng, n.lat]),
      },
      engine: 'FALLBACK',
      fullMapsUrl: buildGoogleMapsFullRouteUrl(orderedStops),
    };
  }
}
