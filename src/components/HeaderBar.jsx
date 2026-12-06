import React from 'react';
import { Monitor, Truck, Wifi, WifiOff, Recycle, Sun, Moon } from 'lucide-react';

export function HeaderBar({
  mode,
  onModeChange,
  theme,
  onToggleTheme,
  firebaseOnline,
  hasHardwareData,
  lastUpdated,
}) {
  const formattedTime = lastUpdated
    ? new Date(lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '—';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <div className="brand-icon">
            <Recycle size={19} />
          </div>
          <div>
            <h1>ECOGRID</h1>
            <span className="brand-sub">Smart Waste &amp; Dynamic Fleet Command</span>
          </div>
        </div>

        <nav className="segmented-control" aria-label="View Mode">
          <div
            className={`segmented-thumb ${mode === 'driver' ? 'right' : ''}`}
            aria-hidden="true"
          />
          <button
            type="button"
            className={`segmented-btn ${mode === 'supervisor' ? 'active' : ''}`}
            onClick={() => onModeChange('supervisor')}
          >
            <Monitor size={14} />
            <span>Supervisor Command</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'driver' ? 'active' : ''}`}
            onClick={() => onModeChange('driver')}
          >
            <Truck size={14} />
            <span>Driver Dispatch</span>
          </button>
        </nav>
      </div>

      <div className="topbar-right">
        <span className="sync-time">Sync {formattedTime}</span>

        <button
          type="button"
          className="theme-toggle-pill"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <span
          className={`conn-badge ${firebaseOnline ? 'online' : 'fallback'}`}
          title={
            firebaseOnline
              ? 'Connected to Firebase Realtime Database (3s polling)'
              : 'Using resilient local demo fallback'
          }
        >
          {firebaseOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
          <span>
            {firebaseOnline
              ? hasHardwareData
                ? 'Live Firebase + ESP32'
                : 'Live Firebase (Standby)'
              : 'Demo Fallback'}
          </span>
        </span>
      </div>
    </header>
  );
}
