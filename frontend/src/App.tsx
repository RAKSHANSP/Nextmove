import React, { useState } from 'react';
import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { AccessibilityDrawer } from './components/AccessibilityDrawer';
import { Header } from './components/Header';
import { ToastOverlay } from './components/NotificationPanel';
import { MobilityProvider, useMobility } from './context/MobilityContext';
import { LiftManagement } from './pages/LiftManagement';
import { RotaryParking } from './pages/RotaryParking';

const HmiShell: React.FC = () => {
  const { activeModule, apiStatus, apiError, reconnectBackend } = useMobility();
  const [a11yOpen, setA11yOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <Header onOpenAccessibility={() => setA11yOpen(true)} />

      {/* Backend API Disconnected / Loading State Banner */}
      {apiStatus === 'disconnected' && (
        <div
          id="backend-offline-banner"
          role="alert"
          className="mx-auto mt-3 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-xs font-bold shadow-sm"
          style={{
            backgroundColor: 'var(--emergency-soft)',
            borderColor: 'var(--emergency)',
            color: 'var(--emergency)',
          }}
        >
          <span className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>
              Backend API Disconnected: {apiError || 'Ensure backend Express server is running on port 5000.'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => void reconnectBackend()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--emergency)' }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Connection
          </button>
        </div>
      )}

      {apiStatus === 'loading' && (
        <div
          id="backend-loading-banner"
          className="mx-auto mt-3 flex w-full max-w-[1440px] items-center justify-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold"
          style={{ backgroundColor: 'var(--accent-blue-soft)', borderColor: 'var(--accent-blue)', color: 'var(--accent-blue-text)' }}
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Synchronizing live state with NEXMOVE backend API...</span>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[1480px] flex-1 flex-col p-3.5 sm:p-5">
        {activeModule === 'lift' ? <LiftManagement /> : <RotaryParking />}
      </main>

      <footer
        className="border-t px-4 py-2 text-center text-[11px] font-semibold"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        NEXMOVE · Smart Mobility Management System · Separated React + Vite + Express + SQLite Simulation (No Hardware Control)
      </footer>

      <AccessibilityDrawer open={a11yOpen} onClose={() => setA11yOpen(false)} />
      <ToastOverlay />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <MobilityProvider>
      <HmiShell />
    </MobilityProvider>
  );
};

export default App;
