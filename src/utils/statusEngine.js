/**
 * Strict dynamic status calculation.
 * Never trusts stale `status` labels from Firebase or local payloads;
 * always derives RED / ORANGE / GREEN directly from numeric telemetry.
 */
export function computeBinStatus(bin) {
  const fill = Number(bin?.fill_percent ?? 0);
  const gas = Number(bin?.gas_ppm ?? 0);
  const baseline = Number(bin?.gas_baseline_ppm || 500);
  const weight = Number(bin?.weight_kg ?? 0);

  const redGasLimit = Math.max(750, baseline + 250);
  const orangeGasLimit = Math.max(620, baseline + 120);

  if (fill >= 80 || gas >= redGasLimit || weight >= 4.0) {
    return 'RED';
  }
  if (fill >= 50 || gas >= orangeGasLimit || weight >= 2.5) {
    return 'ORANGE';
  }
  return 'GREEN';
}

export function getStatusThresholds(bin) {
  const baseline = Number(bin?.gas_baseline_ppm || 500);
  return {
    redFill: 80,
    orangeFill: 50,
    redGas: Math.max(750, baseline + 250),
    orangeGas: Math.max(620, baseline + 120),
    redWeight: 4.0,
    orangeWeight: 2.5,
  };
}

export function getTriggerDetails(bin) {
  const fill = Number(bin?.fill_percent ?? 0);
  const gas = Number(bin?.gas_ppm ?? 0);
  const weight = Number(bin?.weight_kg ?? 0);
  const status = computeBinStatus(bin);
  const limits = getStatusThresholds(bin);

  const reasons = [];
  if (fill >= limits.redFill) {
    reasons.push(`Fill ${fill}% (≥ ${limits.redFill}%)`);
  } else if (fill >= limits.orangeFill) {
    reasons.push(`Fill ${fill}% (≥ ${limits.orangeFill}%)`);
  }

  if (gas >= limits.redGas) {
    reasons.push(`Gas ${gas} ppm (≥ ${limits.redGas} ppm)`);
  } else if (gas >= limits.orangeGas) {
    reasons.push(`Gas ${gas} ppm (≥ ${limits.orangeGas} ppm)`);
  }

  if (weight >= limits.redWeight) {
    reasons.push(`Weight ${weight.toFixed(2)} kg (≥ ${limits.redWeight.toFixed(1)} kg)`);
  } else if (weight >= limits.orangeWeight) {
    reasons.push(`Weight ${weight.toFixed(2)} kg (≥ ${limits.orangeWeight.toFixed(1)} kg)`);
  }

  let summary = 'Normal operating levels';
  if (status === 'RED') {
    summary = `URGENT DISPATCH: ${reasons.join(' + ')}`;
  } else if (status === 'ORANGE') {
    summary = `WARNING: ${reasons.join(' + ')}`;
  }

  return { status, reasons, summary, limits };
}

export function shouldRouteBin(bin, includeOrange) {
  const status = computeBinStatus(bin);
  if (status === 'RED') return true;
  if (includeOrange && status === 'ORANGE') return true;
  return false;
}

export function normalizeBinRecord(id, baseBin, remoteBin) {
  const merged = {
    ...baseBin,
    ...(remoteBin || {}),
    id,
    fill_percent: Number(remoteBin?.fill_percent ?? baseBin.fill_percent ?? 0),
    gas_ppm: Number(remoteBin?.gas_ppm ?? baseBin.gas_ppm ?? 0),
    gas_baseline_ppm: Number(
      remoteBin?.gas_baseline_ppm ?? baseBin.gas_baseline_ppm ?? 152
    ),
    gas_voltage: Number(remoteBin?.gas_voltage ?? baseBin.gas_voltage ?? 0),
    weight_kg: Number(remoteBin?.weight_kg ?? baseBin.weight_kg ?? 0),
    dist_a_cm: Number(remoteBin?.dist_a_cm ?? baseBin.dist_a_cm ?? 40),
    dist_b_cm: Number(remoteBin?.dist_b_cm ?? baseBin.dist_b_cm ?? 40),
  };

  merged.status = computeBinStatus(merged);
  return merged;
}
