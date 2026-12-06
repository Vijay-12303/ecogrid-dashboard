import React from 'react';
import { Flame, RotateCcw, RefreshCw, SlidersHorizontal } from 'lucide-react';

export function DemoControlBar({
  includeOrange,
  onToggleOrange,
  onSimulateSpike,
  onResetBin,
  onReoptimize,
  isRouting,
  isBusyPatching,
}) {
  return (
    <div className="control-bar">
      <div className="control-group">
        <span className="control-label">
          <SlidersHorizontal size={14} />
          <span>Stage &amp; Dispatch Controls</span>
        </span>

        <button
          type="button"
          className="btn btn-danger"
          onClick={onSimulateSpike}
          disabled={isBusyPatching}
          title="Injects 88% fill, 820 ppm gas spike, and 4.35 kg load on Bin 01"
        >
          <Flame size={15} />
          <span>Simulate Spike</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={onResetBin}
          disabled={isBusyPatching}
          title="Resets Bin 01 back to healthy baseline telemetry"
        >
          <RotateCcw size={15} />
          <span>Reset Bin</span>
        </button>
      </div>

      <div className="control-group">
        <label className="toggle-pill">
          <input
            type="checkbox"
            checked={includeOrange}
            onChange={(e) => onToggleOrange(e.target.checked)}
          />
          <span>Include Orange Bins</span>
        </label>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onReoptimize}
          disabled={isRouting}
        >
          <RefreshCw size={14} className={isRouting ? 'spin' : ''} />
          <span>{isRouting ? 'Optimizing...' : 'Re-Optimize'}</span>
        </button>
      </div>
    </div>
  );
}
