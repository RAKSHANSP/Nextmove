import React from 'react';
import { Accessibility, ArrowUpDown, CarFront, Clock, RefreshCw, ShieldCheck, WifiOff } from 'lucide-react';
import { useMobility } from '../context/MobilityContext';

interface HeaderProps {
  onOpenAccessibility: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenAccessibility }) => {
  const { activeModule, setActiveModule, currentTime, prefs, apiStatus, reconnectBackend } = useMobility();

  const timeText = currentTime.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const dateText = currentTime.toLocaleDateString([], {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });

  const isConnected = apiStatus === 'connected';
  const isDisconnected = apiStatus === 'disconnected';

  return (
    <header
      className="sticky top-0 z-30 border-b shadow-xs"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand + Industrial Identity */}
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 shadow-xs"
            aria-hidden="true"
          >
            <svg viewBox="0 0 32 32" className="h-6 w-6">
              <circle cx="16" cy="16" r="11" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="52 14" />
              <path d="M11 21V11L21 21V11" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="24.5" cy="10.5" r="2" fill="#22C55E" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-extrabold tracking-tight sm:text-lg" style={{ color: 'var(--navy-deep)' }}>
                NEXMOVE
              </span>
              <span
                className="rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                Full-Stack Sim
              </span>
            </div>
            <p className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Smart Mobility Management System
            </p>
          </div>
        </div>

        {/* Two Main Operational Screen Tabs */}
        <nav
          aria-label="Primary Operational Dashboards"
          className="flex items-center gap-1.5 rounded-xl border p-1"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
        >
          <button
            id="tab-lift-ops"
            type="button"
            onClick={() => setActiveModule('lift')}
            aria-current={activeModule === 'lift' ? 'page' : undefined}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 text-xs font-extrabold tracking-wide transition-colors cursor-pointer sm:text-sm"
            style={{
              backgroundColor: activeModule === 'lift' ? 'var(--accent-blue)' : 'transparent',
              color: activeModule === 'lift' ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            <ArrowUpDown className="h-4 w-4" />
            <span>LIFT OPERATIONS</span>
          </button>

          <button
            id="tab-parking-ops"
            type="button"
            onClick={() => setActiveModule('parking')}
            aria-current={activeModule === 'parking' ? 'page' : undefined}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-3.5 text-xs font-extrabold tracking-wide transition-colors cursor-pointer sm:text-sm"
            style={{
              backgroundColor: activeModule === 'parking' ? 'var(--accent-blue)' : 'transparent',
              color: activeModule === 'parking' ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            <CarFront className="h-4 w-4" />
            <span>ROTARY STACK PARKING</span>
          </button>
        </nav>

        {/* System Online / API Connection Badge + Clock + Accessibility Trigger */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            id="api-connection-badge"
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold"
            style={{
              backgroundColor: isDisconnected ? 'var(--emergency-soft)' : isConnected ? 'var(--success-soft)' : 'var(--warning-soft)',
              borderColor: isDisconnected ? 'var(--emergency)' : isConnected ? '#16A34A' : 'var(--warning)',
              color: isDisconnected ? 'var(--emergency)' : isConnected ? '#166534' : 'var(--warning)',
            }}
          >
            {isDisconnected ? (
              <WifiOff className="h-3.5 w-3.5" />
            ) : (
              <span className={`h-2.5 w-2.5 rounded-full ${isConnected ? 'bg-green-600 animate-pulse' : 'bg-amber-500 animate-ping'}`} />
            )}
            <span>
              {isConnected ? 'SYSTEM ONLINE · API LIVE' : isDisconnected ? 'SERVER DISCONNECTED' : 'CONNECTING API...'}
            </span>
          </div>

          {isDisconnected && (
            <button
              id="btn-api-reconnect"
              type="button"
              onClick={() => void reconnectBackend()}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3 text-xs font-extrabold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-blue)' }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reconnect
            </button>
          )}

          <div
            id="header-clock"
            className="hidden sm:flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            <Clock className="h-3.5 w-3.5" style={{ color: 'var(--accent-blue)' }} />
            <span>{dateText}</span>
            <span className="font-mono">{timeText}</span>
          </div>

          <button
            id="btn-open-a11y"
            type="button"
            onClick={onOpenAccessibility}
            aria-label="Open Accessibility and Voice Settings"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: prefs.highContrast || prefs.largeText ? 'var(--accent-blue-soft)' : 'var(--bg-subtle)',
              borderColor: prefs.highContrast || prefs.largeText ? 'var(--accent-blue)' : 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <Accessibility className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
            <span className="hidden md:inline">Accessibility</span>
            <ShieldCheck className="h-3.5 w-3.5 md:hidden" />
          </button>
        </div>
      </div>
    </header>
  );
};
