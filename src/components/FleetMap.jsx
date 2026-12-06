import React, { useCallback, useEffect, useRef } from 'react';
import L from 'leaflet';
import { Maximize2, Crosshair } from 'lucide-react';
import { DEPOT, DISPOSAL_YARD } from '../config/fleetConfig';

const CARTO_API_KEY = import.meta.env.VITE_CARTO_API_KEY?.trim();
const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

function getTileConfig(theme) {
  if (CARTO_API_KEY) {
    const variant = theme === 'light' ? 'light_all' : 'dark_all';
    return {
      mode: 'carto',
      url: `https://{s}.basemaps.cartocdn.com/${variant}/{z}/{x}/{y}{r}.png?api_key=${encodeURIComponent(CARTO_API_KEY)}`,
      options: {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 20,
      },
    };
  }

  return {
    mode: 'osm',
    url: OSM_TILE_URL,
    options: {
      attribution: '&copy; OpenStreetMap contributors',
      subdomains: 'abc',
      maxZoom: 19,
    },
  };
}

const STATUS_COLORS = {
  dark: {
    GREEN: '#30d158',
    ORANGE: '#ff9f0a',
    RED: '#ff453a',
    bg: '#111827',
    track: 'rgba(255,255,255,0.16)',
    text: '#f5f5f7',
  },
  light: {
    GREEN: '#28cd41',
    ORANGE: '#ff9500',
    RED: '#ff3b30',
    bg: '#ffffff',
    track: 'rgba(0,0,0,0.12)',
    text: '#1d1d1f',
  },
};

function createSmartBinIcon(bin, stopNumber, theme) {
  const palette = STATUS_COLORS[theme] || STATUS_COLORS.dark;
  const ringColor = palette[bin.status] || palette.GREEN;
  const fillPct = Math.min(100, Math.max(0, Number(bin.fill_percent || 0)));
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - fillPct / 100);
  const centerLabel = stopNumber
    ? String(stopNumber)
    : bin.id.replace('bin_', '');
  const isRed = bin.status === 'RED';

  return L.divIcon({
    className: '',
    html: `
      <div class="bin-pin-wrap">
        ${isRed ? '<span class="bin-pin-halo"></span>' : ''}
        <svg width="42" height="42" viewBox="0 0 42 42" style="filter:drop-shadow(0 4px 10px rgba(0,0,0,0.35));">
          <circle cx="21" cy="21" r="19" fill="${palette.bg}" stroke="${ringColor}" stroke-width="2" />
          <circle cx="21" cy="21" r="${radius}" fill="none" stroke="${palette.track}" stroke-width="3.2" />
          <circle
            cx="21"
            cy="21"
            r="${radius}"
            fill="none"
            stroke="${ringColor}"
            stroke-width="3.2"
            stroke-linecap="round"
            stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${dashOffset.toFixed(2)}"
            transform="rotate(-90 21 21)"
          />
          <text
            x="21"
            y="25"
            text-anchor="middle"
            fill="${stopNumber ? ringColor : palette.text}"
            font-size="${stopNumber ? '13' : '11'}"
            font-weight="800"
            font-family="-apple-system, BlinkMacSystemFont, Inter, sans-serif"
          >${centerLabel}</text>
        </svg>
        ${bin.isHardwareNode ? '<span class="bin-esp-chip">ESP32</span>' : ''}
      </div>
    `,
    iconSize: [42, bin.isHardwareNode ? 52 : 42],
    iconAnchor: [21, 21],
    popupAnchor: [0, -22],
  });
}

function createTruckIcon() {
  return L.divIcon({
    className: '',
    html: `
      <div class="truck-pin" title="Collection Truck">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/>
          <path d="M15 18H9"/>
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/>
          <circle cx="17" cy="18" r="2"/>
          <circle cx="7" cy="18" r="2"/>
        </svg>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}

export function FleetMap({
  bins,
  routeInfo,
  selectedBinRequest,
  mode,
  theme,
  truckPosition,
  onFocusBin01,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const markersRef = useRef({});
  const routeHaloLayerRef = useRef(null);
  const routeCoreLayerRef = useRef(null);
  const truckMarkerRef = useRef(null);
  const lastSeqRef = useRef(0);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: true,
    }).setView([13.05, 80.228], 12);

    const tileConfig = getTileConfig(theme);
    const tileLayer = L.tileLayer(tileConfig.url, tileConfig.options).addTo(map);
    tileLayerRef.current = tileLayer;

    const depotIcon = L.divIcon({
      className: '',
      html: `<div class="geo-pin geo-pin-depot" title="${DEPOT.name}">D</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -18],
    });

    const dumpIcon = L.divIcon({
      className: '',
      html: `<div class="geo-pin geo-pin-dump" title="${DISPOSAL_YARD.name}">Y</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -18],
    });

    L.marker([DEPOT.lat, DEPOT.lng], { icon: depotIcon })
      .addTo(map)
      .bindPopup(
        `<div class="map-popup"><strong>START: ${DEPOT.name}</strong><div class="map-popup-sub">${DEPOT.lat.toFixed(4)}, ${DEPOT.lng.toFixed(4)}</div></div>`
      );

    L.marker([DISPOSAL_YARD.lat, DISPOSAL_YARD.lng], { icon: dumpIcon })
      .addTo(map)
      .bindPopup(
        `<div class="map-popup"><strong>END: ${DISPOSAL_YARD.name}</strong><div class="map-popup-sub">${DISPOSAL_YARD.lat.toFixed(4)}, ${DISPOSAL_YARD.lng.toFixed(4)}</div></div>`
      );

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersRef.current = {};
      routeHaloLayerRef.current = null;
      routeCoreLayerRef.current = null;
      truckMarkerRef.current = null;
    };
  }, []);

  // Swap CARTO tile layer seamlessly when Dark/Light theme changes (when CARTO key is configured)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !tileLayerRef.current) return;

    const tileConfig = getTileConfig(theme);
    if (tileConfig.mode === 'carto') {
      tileLayerRef.current.setUrl(tileConfig.url);
    }
  }, [theme]);

  // Invalidate map size when switching layout modes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const id = setTimeout(() => map.invalidateSize(), 140);
    return () => clearTimeout(id);
  }, [mode]);

  // Sync custom SVG smart bin pins & themed popups
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const stopMap = {};
    routeInfo.orderedStops.forEach((stop, idx) => {
      stopMap[stop.id] = idx + 1;
    });

    const palette = STATUS_COLORS[theme] || STATUS_COLORS.dark;

    Object.values(bins).forEach((b) => {
      const statusColor = palette[b.status] || palette.GREEN;
      const stopNo = stopMap[b.id];
      const icon = createSmartBinIcon(b, stopNo, theme);

      const popupHtml = `
        <div class="map-popup">
          <strong>${b.name}</strong>
          <div class="map-popup-sub">${b.ward}${stopNo ? ` &bull; Stop #${stopNo}` : ''}</div>
          <div class="map-popup-metrics">
            <span>Fill: <b>${b.fill_percent}%</b></span>
            <span>Gas: <b>${b.gas_ppm} ppm</b></span>
            <span>Weight: <b>${Number(b.weight_kg ?? 0).toFixed(2)} kg</b></span>
            <span>Status: <b style="color:${statusColor}">${b.status}</b></span>
          </div>
        </div>
      `;

      if (!markersRef.current[b.id]) {
        const marker = L.marker([b.lat, b.lng], { icon }).addTo(map);
        marker.bindPopup(popupHtml);
        markersRef.current[b.id] = marker;
      } else {
        const marker = markersRef.current[b.id];
        marker.setIcon(icon);
        marker.setPopupContent(popupHtml);
      }
    });
  }, [bins, routeInfo.orderedStops, theme]);

  const handleFitRoute = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeCoreLayerRef.current) {
      try {
        map.fitBounds(routeCoreLayerRef.current.getBounds(), {
          padding: [48, 48],
          animate: true,
        });
        return;
      } catch {
        // Fall through to fleet bounds
      }
    }

    const points = [
      [DEPOT.lat, DEPOT.lng],
      [DISPOSAL_YARD.lat, DISPOSAL_YARD.lng],
      ...Object.values(bins).map((b) => [b.lat, b.lng]),
    ];
    map.fitBounds(points, { padding: [48, 48], animate: true });
  }, [bins]);

  // Draw dual-layer glowing OSRM polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (routeHaloLayerRef.current) {
      map.removeLayer(routeHaloLayerRef.current);
      routeHaloLayerRef.current = null;
    }
    if (routeCoreLayerRef.current) {
      map.removeLayer(routeCoreLayerRef.current);
      routeCoreLayerRef.current = null;
    }

    if (routeInfo.geometry) {
      const isFallback = routeInfo.engine === 'FALLBACK';
      const routeColor = theme === 'light' ? '#0071e3' : '#38bdf8';

      routeHaloLayerRef.current = L.geoJSON(routeInfo.geometry, {
        style: {
          color: routeColor,
          weight: 12,
          opacity: theme === 'light' ? 0.22 : 0.28,
          lineCap: 'round',
          lineJoin: 'round',
        },
      }).addTo(map);

      routeCoreLayerRef.current = L.geoJSON(routeInfo.geometry, {
        style: {
          color: routeColor,
          weight: isFallback ? 3.5 : 4.5,
          opacity: 0.96,
          lineCap: 'round',
          lineJoin: 'round',
          dashArray: isFallback ? '8, 8' : undefined,
        },
      }).addTo(map);

      try {
        map.fitBounds(routeCoreLayerRef.current.getBounds(), {
          padding: [48, 48],
        });
      } catch {
        // Ignore bounds errors if map container is collapsing
      }
    }
  }, [routeInfo, theme]);

  // Animate truck marker during Simulate Truck Run
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!truckPosition) {
      if (truckMarkerRef.current) {
        map.removeLayer(truckMarkerRef.current);
        truckMarkerRef.current = null;
      }
      return;
    }

    if (!truckMarkerRef.current) {
      truckMarkerRef.current = L.marker([truckPosition.lat, truckPosition.lng], {
        icon: createTruckIcon(),
        zIndexOffset: 900,
      }).addTo(map);
    } else {
      truckMarkerRef.current.setLatLng([truckPosition.lat, truckPosition.lng]);
    }
  }, [truckPosition]);

  // Smooth flyTo + open themed popup when selecting a bin
  useEffect(() => {
    const map = mapRef.current;
    if (
      !map ||
      !selectedBinRequest ||
      selectedBinRequest.seq === lastSeqRef.current
    ) {
      return;
    }
    lastSeqRef.current = selectedBinRequest.seq;

    const target = bins[selectedBinRequest.id];
    const marker = markersRef.current[selectedBinRequest.id];
    if (target && marker) {
      map.flyTo([target.lat, target.lng], 15, { duration: 0.85 });
      marker.openPopup();
    }
  }, [selectedBinRequest, bins]);

  return (
    <div
      className="map-wrapper"
      data-tile-mode={CARTO_API_KEY ? 'carto' : 'osm'}
    >
      <div ref={containerRef} className="leaflet-canvas" />

      <div className="map-floating-controls">
        <button
          type="button"
          className="map-glass-btn"
          onClick={handleFitRoute}
          title="Fit full route in view"
        >
          <Maximize2 size={13} />
          <span>Fit Route</span>
        </button>
        <button
          type="button"
          className="map-glass-btn"
          onClick={onFocusBin01}
          title="Fly to Live ESP32 Node (Bin 01)"
        >
          <Crosshair size={13} />
          <span>Focus Bin 01</span>
        </button>
      </div>

      <div className="map-legend">
        <span className="legend-item">
          <i className="dot dot-depot" /> Depot
        </span>
        <span className="legend-item">
          <i className="dot dot-dump" /> Yard
        </span>
        <span className="legend-item">
          <i className="dot dot-red" /> Urgent
        </span>
        <span className="legend-item">
          <i className="dot dot-orange" /> Warning
        </span>
        <span className="legend-item">
          <i className="dot dot-green" /> Normal
        </span>
      </div>
    </div>
  );
}
