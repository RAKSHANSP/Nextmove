import React from 'react';
import { ArrowDown, ArrowUp, DoorClosed, DoorOpen, RotateCcw, ShieldAlert } from 'lucide-react';
import { LIFT_FLOORS } from '../data/sampleVehicles';
import { useMobility } from '../context/MobilityContext';
import { EmergencyActionType, FloorId } from '../types/mobility';

const ELEVATOR_GRID_ORDER: FloorId[] = [
  '10', '9', '8',
  '7', '6', '5',
  '4', '3', '2',
  '1', 'G', 'B1',
];

interface FloorSelectorProps {
  onTriggerEmergency: (action: EmergencyActionType) => void;
}

export const FloorSelector: React.FC<FloorSelectorProps> = ({ onTriggerEmergency }) => {
  const {
    lift,
    estimatedJourneySeconds,
    selectLiftFloor,
    clearFloorQueue,
    stepLiftDirection,
    openLiftDoors,
    closeLiftDoors,
  } = useMobility();

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = Math.min(ELEVATOR_GRID_ORDER.length - 1, idx + 1);
    if (e.key === 'ArrowLeft') nextIdx = Math.max(0, idx - 1);
    if (e.key === 'ArrowDown') nextIdx = Math.min(ELEVATOR_GRID_ORDER.length - 1, idx + 3);
    if (e.key === 'ArrowUp') nextIdx = Math.max(0, idx - 3);
    if (nextIdx !== null && nextIdx !== idx) {
      e.preventDefault();
      document.getElementById(`floor-btn-${ELEVATOR_GRID_ORDER[nextIdx]}`)?.focus();
    }
  };

  return (
    <section
      id="left-elevator-control-panel"
      aria-label="Elevator Control Panel"
      className="flex h-full flex-col justify-between rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      <div>
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-sm font-extrabold tracking-wide uppercase" style={{ color: 'var(--navy-deep)' }}>
              Elevator Control Panel
            </h2>
            <p className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Tap floors to start & queue in FIFO order
            </p>
          </div>
          <span
            className="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase"
            style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue-text)' }}
          >
            FIFO Multi-Stop
          </span>
        </div>

        {/* Interactive Floor Buttons Grid: B1, G, 1..10 */}
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Floor buttons B1 through 10">
          {ELEVATOR_GRID_ORDER.map((floorId, idx) => {
            const meta = LIFT_FLOORS.find((f) => f.id === floorId)!;
            const isCurrent = lift.currentFloor === floorId;
            const isActiveTarget = lift.confirmedDestination === floorId;
            const pendingIdx = lift.queuedStops.indexOf(floorId);
            const isQueued = pendingIdx !== -1;
            const isDone = lift.completedStops.includes(floorId) && !isActiveTarget && !isQueued;
            const orderNum = isQueued ? pendingIdx + (lift.confirmedDestination ? 2 : 1) : null;

            return (
              <button
                key={floorId}
                id={`floor-btn-${floorId}`}
                type="button"
                onClick={() => selectLiftFloor(floorId)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                disabled={lift.emergencyActive}
                aria-pressed={isActiveTarget || isQueued}
                aria-label={`${meta.title}, ${meta.zone}${isCurrent ? ', Current Floor' : ''}${
                  isActiveTarget ? ', Active Destination' : isQueued ? `, Queued Stop #${orderNum}` : ''
                }`}
                className="relative flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 transition-all cursor-pointer disabled:opacity-45"
                style={{
                  backgroundColor: isActiveTarget
                    ? '#15803D'
                    : isQueued
                    ? 'var(--accent-blue)'
                    : isCurrent
                    ? 'var(--success-soft)'
                    : isDone
                    ? '#F0FDF4'
                    : 'var(--bg-subtle)',
                  borderColor: isActiveTarget
                    ? '#15803D'
                    : isQueued
                    ? 'var(--accent-blue)'
                    : isCurrent
                    ? '#16A34A'
                    : 'var(--border-strong)',
                  color: isActiveTarget || isQueued ? '#FFFFFF' : 'var(--text-primary)',
                }}
              >
                {orderNum !== null && (
                  <span
                    className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-slate-900 px-1 text-[9px] font-extrabold text-sky-300 shadow"
                    aria-hidden="true"
                  >
                    #{orderNum}
                  </span>
                )}
                <span className="font-display text-base font-extrabold leading-none">{floorId}</span>
                <span
                  className="mt-0.5 text-[9px] font-bold uppercase tracking-tight"
                  style={{
                    color: isActiveTarget || isQueued ? 'rgba(255,255,255,0.92)' : isCurrent ? '#15803D' : 'var(--text-muted)',
                  }}
                >
                  {isActiveTarget
                    ? 'ACTIVE'
                    : isQueued
                    ? `STOP #${orderNum}`
                    : isCurrent
                    ? 'CURRENT'
                    : isDone
                    ? 'DONE ✓'
                    : floorId === 'B1'
                    ? 'Vault'
                    : floorId === 'G'
                    ? 'Lobby'
                    : `FL ${meta.shortLabel}`}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Queue Sequence & Clear Queue Bar (Auto-Starts on Floor Click) */}
        <div
          className="mt-3 rounded-xl border p-2.5 text-xs"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between gap-1">
            <span style={{ color: 'var(--text-secondary)' }}>FIFO Order:</span>
            <strong id="lift-selected-label" className="truncate max-w-[180px]" style={{ color: 'var(--text-primary)' }}>
              {lift.journeySequence.length > 0
                ? `${lift.journeySequence.join(' → ')} (${estimatedJourneySeconds}s)`
                : 'None'}
            </strong>
          </div>
          <div className="mt-2">
            <button
              id="btn-clear-floor"
              type="button"
              onClick={clearFloorQueue}
              disabled={lift.queuedStops.length === 0 && lift.journeySequence.length === 0}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg border text-xs font-bold cursor-pointer disabled:opacity-40"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Queue
            </button>
          </div>
        </div>
      </div>

      {/* Directional, Door & Emergency Panel Controls */}
      <div className="mt-3 space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="grid grid-cols-2 gap-2">
          <button
            id="btn-lift-move-up"
            type="button"
            onClick={() => stepLiftDirection('UP')}
            disabled={lift.emergencyActive || lift.journeyStatus === 'RUNNING'}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-45"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <ArrowUp className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
            Move Up
          </button>
          <button
            id="btn-lift-move-down"
            type="button"
            onClick={() => stepLiftDirection('DOWN')}
            disabled={lift.emergencyActive || lift.journeyStatus === 'RUNNING'}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold cursor-pointer disabled:opacity-45"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <ArrowDown className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
            Move Down
          </button>
          <button
            id="btn-lift-open-door"
            type="button"
            onClick={openLiftDoors}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: lift.doorStatus === 'Open' ? 'var(--success-soft)' : 'var(--bg-subtle)',
              borderColor: lift.doorStatus === 'Open' ? '#16A34A' : 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <DoorOpen className="h-4 w-4" />
            Open Door
          </button>
          <button
            id="btn-lift-close-door"
            type="button"
            onClick={closeLiftDoors}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <DoorClosed className="h-4 w-4" />
            Close Door
          </button>
        </div>

        <button
          id="btn-emg-left"
          type="button"
          onClick={() => onTriggerEmergency('Emergency Help')}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold text-white cursor-pointer"
          style={{ backgroundColor: 'var(--emergency)' }}
        >
          <ShieldAlert className="h-4 w-4" />
          Emergency Assistance (Sim)
        </button>
      </div>
    </section>
  );
};
