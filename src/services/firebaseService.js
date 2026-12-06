import { DEFAULT_BINS, FIREBASE_URL } from '../config/fleetConfig';
import { normalizeBinRecord } from '../utils/statusEngine';

const CLEAN_FIREBASE_URL = FIREBASE_URL.replace(/\/$/, '');

export async function fetchAllBinsFromFirebase(timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${CLEAN_FIREBASE_URL}/bins.json`, {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Firebase HTTP ${response.status}`);
    }

    const data = await response.json();
    const merged = {};

    for (const id of Object.keys(DEFAULT_BINS)) {
      merged[id] = normalizeBinRecord(id, DEFAULT_BINS[id], data?.[id]);
    }

    return {
      bins: merged,
      online: true,
      hasHardwareData: Boolean(data?.bin_01),
      timestamp: Date.now(),
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function patchBinInFirebase(binId, payload, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${CLEAN_FIREBASE_URL}/bins/${binId}.json`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Firebase PATCH HTTP ${response.status}`);
    }

    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Firebase offline' };
  } finally {
    clearTimeout(timer);
  }
}
