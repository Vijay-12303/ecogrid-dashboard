export const FIREBASE_URL =
  'https://ecogrid-12303-default-rtdb.asia-southeast1.firebasedatabase.app';

export const OSRM_BASE_URL = 'https://router.project-osrm.org';

export const POLL_INTERVAL_MS = 3000;

export const DEPOT = {
  id: 'depot',
  name: 'Ashok Nagar Fleet Depot',
  lat: 13.0389,
  lng: 80.2122,
};

export const DISPOSAL_YARD = {
  id: 'dump',
  name: 'Kodungaiyur Disposal Yard',
  lat: 13.1180,
  lng: 80.2590,
};

export const MAPTILER_KEY = 'G1mOpGgQCmYottpIStj3';

export const DEFAULT_BINS = {
  bin_01: {
    id: 'bin_01',
    name: 'Bin 01 — Hardware Node (ESP32)',
    ward: 'Ashok Nagar Central',
    lat: 13.0402,
    lng: 80.2165,
    isHardwareNode: true,
    fill_percent: 3,
    gas_ppm: 153,
    gas_baseline_ppm: 152,
    gas_voltage: 0.30,
    weight_kg: 0,
    dist_a_cm: 38.8,
    dist_b_cm: 38.8,
    source: 'esp32_hardware',
    uptime_ms: 48000,
  },
  bin_02: {
    id: 'bin_02',
    name: 'Bin 02 — Ashok Pillar',
    ward: 'Ashok Pillar',
    lat: 13.0355,
    lng: 80.2124,
    isHardwareNode: false,
    fill_percent: 86,
    gas_ppm: 265,
    gas_baseline_ppm: 180,
    gas_voltage: 0.48,
    weight_kg: 3.4,
    dist_a_cm: 5.5,
    dist_b_cm: 5.8,
    source: 'ward_node',
    uptime_ms: 0,
  },
  bin_03: {
    id: 'bin_03',
    name: 'Bin 03 — West Mambalam',
    ward: 'West Mambalam',
    lat: 13.0382,
    lng: 80.2269,
    isHardwareNode: false,
    fill_percent: 62,
    gas_ppm: 215,
    gas_baseline_ppm: 175,
    gas_voltage: 0.41,
    weight_kg: 2.75,
    dist_a_cm: 15.2,
    dist_b_cm: 14.9,
    source: 'ward_node',
    uptime_ms: 0,
  },
  bin_04: {
    id: 'bin_04',
    name: 'Bin 04 — Vadapalani',
    ward: 'Vadapalani',
    lat: 13.0500,
    lng: 80.2121,
    isHardwareNode: false,
    fill_percent: 22,
    gas_ppm: 145,
    gas_baseline_ppm: 140,
    gas_voltage: 0.28,
    weight_kg: 0.9,
    dist_a_cm: 31.2,
    dist_b_cm: 31.5,
    source: 'ward_node',
    uptime_ms: 0,
  },
  bin_05: {
    id: 'bin_05',
    name: 'Bin 05 — T. Nagar',
    ward: 'T. Nagar',
    lat: 13.0418,
    lng: 80.2341,
    isHardwareNode: false,
    fill_percent: 91,
    gas_ppm: 795,
    gas_baseline_ppm: 190,
    gas_voltage: 1.42,
    weight_kg: 4.35,
    dist_a_cm: 3.6,
    dist_b_cm: 3.8,
    source: 'ward_node',
    uptime_ms: 0,
  },
};

export const SPIKE_PAYLOAD = {
  fill_percent: 88,
  gas_ppm: 820,
  gas_baseline_ppm: 152,
  gas_voltage: 1.54,
  weight_kg: 4.35,
  dist_a_cm: 4.8,
  dist_b_cm: 5.1,
  status: 'RED',
};

export const RESET_BIN_01_PAYLOAD = {
  fill_percent: 3,
  gas_ppm: 153,
  gas_baseline_ppm: 152,
  gas_voltage: 0.30,
  weight_kg: 0,
  dist_a_cm: 38.8,
  dist_b_cm: 38.8,
  status: 'GREEN',
};
