import React from 'react';
import {
  CarFront,
  CheckCircle2,
  Clock,
  Compass,
  KeyRound,
  Layers,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { useMobility } from '../context/MobilityContext';
import { RetrievalPanel } from '../components/RetrievalPanel';
import { RotaryCarousel } from '../components/RotaryCarousel';
import { RotaryInfoPanel } from '../components/RotaryInfoPanel';
import { StatusCard } from '../components/StatusCard';
import { VehicleForm } from '../components/VehicleForm';

export const RotaryParking: React.FC = () => {
  const {
    platforms,
    selectedPlatformId,
    rotationDirection,
    retrievalState,
    rotateClockwise,
    rotateAnticlockwise,
    stopRotation,
    startVehicleRetrieval,
    operationalFeedback,
    pushToast,
  } = useMobility();

  const occupied = platforms.filter((p) => p.status === 'Occupied').length;
  const available = platforms.filter((p) => p.status === 'Available').length;
  const reserved = platforms.filter((p) => p.status === 'Reserved').length;
  const selected = platforms.find((p) => p.id === selectedPlatformId);

  const handleBottomRetrieve = () => {
    if (selected?.status === 'Occupied' && selected.vehiclePlate) {
      startVehicleRetrieval(selected.vehiclePlate);
    } else {
      document.getElementById('retrieve-query-input')?.focus();
      pushToast('Select Parked Vehicle', 'Select an Occupied bay on the wheel or enter a plate on the left.', 'info');
    }
  };

  return (
    <div id="page-rotary-parking" className="flex flex-col gap-3.5">
      {/* Row 1: Compact Industrial Parking Statistics */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        <StatusCard label="Total Platforms" value={12} sublabel="Vertical Ferris Loop" icon={Layers} tone="info" />
        <StatusCard
          label="Vehicles Parked"
          value={`${occupied} / 12`}
          sublabel={`${Math.round((occupied / 12) * 100)}% capacity`}
          icon={CarFront}
          tone="info"
        />
        <StatusCard label="Available Bays" value={available} sublabel={`${reserved} reserved`} icon={CheckCircle2} tone="success" />
        <StatusCard
          label="Carousel Status"
          value={retrievalState.active ? 'Indexing Bay' : rotationDirection}
          sublabel={selectedPlatformId + ' inspected'}
          icon={Compass}
          tone={rotationDirection !== 'IDLE' && rotationDirection !== 'STOPPED' ? 'info' : 'neutral'}
        />
        <StatusCard
          label="Avg Retrieval"
          value="~32 sec"
          sublabel={retrievalState.readyForCollection ? 'Vehicle Ready' : 'Automated cycle'}
          icon={Clock}
          tone={retrievalState.readyForCollection ? 'success' : 'neutral'}
        />
      </div>

      {/* Main 3-Column Visual-First Layout: Left Vehicle Ops | Centre Rotary Carousel | Right Info & Inspector */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-3 flex flex-col gap-3.5">
          <VehicleForm />
          <RetrievalPanel />
        </div>

        <div className="lg:col-span-6">
          <RotaryCarousel />
        </div>

        <div className="lg:col-span-3">
          <RotaryInfoPanel />
        </div>
      </div>

      {/* Bottom Industrial Control Bar */}
      <section
        id="parking-bottom-control-bar"
        aria-label="Rotary Stack Parking Main Controls"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 shadow-sm"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-rotate-cw"
            type="button"
            onClick={rotateClockwise}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--accent-blue)' }}
          >
            <RotateCw className="h-4 w-4" />
            Rotate Clockwise
          </button>

          <button
            id="btn-rotate-ccw"
            type="button"
            onClick={rotateAnticlockwise}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold cursor-pointer"
            style={{
              backgroundColor: rotationDirection === 'ANTICLOCKWISE' ? 'var(--accent-blue)' : 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: rotationDirection === 'ANTICLOCKWISE' ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            <RotateCcw className="h-4 w-4" />
            Rotate Anticlockwise
          </button>

          <button
            id="btn-rotate-stop"
            type="button"
            onClick={stopRotation}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--warning-soft)',
              borderColor: 'var(--warning)',
              color: 'var(--warning)',
            }}
          >
            <Square className="h-4 w-4 fill-current" />
            Stop
          </button>

          <button
            id="btn-bottom-park"
            type="button"
            onClick={() => document.getElementById('park-reg-input')?.focus()}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-3.5 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
            style={{ backgroundColor: '#16A34A' }}
          >
            <CarFront className="h-4 w-4" />
            Park Vehicle
          </button>

          <button
            id="btn-bottom-retrieve"
            type="button"
            onClick={handleBottomRetrieve}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <KeyRound className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
            Retrieve Vehicle
          </button>

          <button
            id="btn-bottom-park-estop"
            type="button"
            onClick={() => {
              stopRotation();
              pushToast('Emergency Stop Triggered (Sim)', 'Carousel rotation halted safely.', 'emergency');
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-3.5 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--emergency)' }}
          >
            <ShieldAlert className="h-4 w-4" />
            Emergency Stop
          </button>
        </div>

        {/* Live Feedback Strip */}
        <div
          className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          aria-live="polite"
        >
          <Compass className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-blue)' }} />
          <span className="truncate">{operationalFeedback}</span>
        </div>
      </section>
    </div>
  );
};
