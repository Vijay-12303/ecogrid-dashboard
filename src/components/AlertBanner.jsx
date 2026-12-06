import React from 'react';
import { AlertTriangle, ArrowRight, X } from 'lucide-react';
import { getTriggerDetails } from '../utils/statusEngine';

export function AlertBanner({
  bins,
  mode,
  dismissed,
  onDismiss,
  onSwitchToDriver,
}) {
  const allBins = Object.values(bins);
  const redBins = allBins.filter((b) => b.status === 'RED');
  if (redBins.length === 0 || dismissed) return null;

  const bin01 = bins.bin_01;
  const bin01Details = bin01 ? getTriggerDetails(bin01) : null;

  const message =
    bin01?.status === 'RED' && bin01Details
      ? `Bin 01 Alert — ${bin01Details.reasons.join(', ')} (${redBins.length} urgent bin${redBins.length > 1 ? 's' : ''} queued)`
      : `${redBins.length} urgent RED bin${redBins.length > 1 ? 's' : ''} queued (${redBins.map((b) => b.ward).join(', ')})`;

  return (
    <div className="alert-banner" role="alert">
      <div className="alert-content">
        <AlertTriangle size={15} />
        <span>{message}</span>
      </div>
      <div className="alert-actions">
        {mode !== 'driver' && (
          <button
            type="button"
            className="alert-cta"
            onClick={onSwitchToDriver}
          >
            <span>Driver Dispatch</span>
            <ArrowRight size={13} />
          </button>
        )}
        <button
          type="button"
          className="alert-dismiss"
          onClick={onDismiss}
          aria-label="Dismiss alert banner"
          title="Dismiss alert"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
