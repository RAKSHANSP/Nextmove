import React, { useState } from 'react';
import {
  CheckCircle2,
  ListOrdered,
  Pause,
  Plus,
  ShieldAlert,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { FLOOR_ORDER_ASC, LIFT_FLOORS } from '../data/sampleVehicles';
import { useMobility } from '../context/MobilityContext';
import { FloorId } from '../types/mobility';

export const FIFOQueuePanel: React.FC = () => {
  const {
    lift,
    estimatedJourneySeconds,
    addFloorToQueue,
    removeFloorFromQueue,
    clearFloorQueue,
    pauseQueueJourney,
    resumeQueueJourney,
    cancelQueueJourney,
  } = useMobility();

  const [pickerFloor, setPickerFloor] = useState<FloorId>('5');
  const [removeTarget, setRemoveTarget] = useState<FloorId | ''>('');

  const totalSequence = lift.journeySequence.length;
  const completedCount = lift.completedStops.length;
  const progressPct = totalSequence > 0 ? Math.round((completedCount / totalSequence) * 100) : 0;

  // Keep removeTarget synchronized with valid queued stops
  const activeRemoveFloor: FloorId | '' =
    removeTarget && lift.queuedStops.includes(removeTarget)
      ? removeTarget
      : lift.queuedStops[lift.queuedStops.length - 1] ?? '';

  const currentFloorTitle = (f: FloorId | null) => {
    if (!f) return 'Standby';
    if (f === 'B1' || f === 'G') return `Floor ${f}`;
    return `Floor ${f}`;
  };

  return (
    <section
      id="fifo-queue-panel"
      aria-label="Multiple Floor Selection and Sequential FIFO Queue Management"
      className="rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      {/* Header Row + Quick Add/Remove Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: 'var(--navy-deep)' }}
          >
            <ListOrdered className="h-4 w-4 text-sky-400" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-extrabold tracking-wide uppercase" style={{ color: 'var(--navy-deep)' }}>
                Sequential Destination Queue (FIFO Order)
              </h2>
              <span
                id="fifo-status-pill"
                className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                style={{
                  backgroundColor:
                    lift.journeyStatus === 'RUNNING'
                      ? 'var(--accent-blue-soft)'
                      : lift.journeyStatus === 'PAUSED'
                      ? 'var(--warning-soft)'
                      : lift.journeyStatus === 'COMPLETED'
                      ? 'var(--success-soft)'
                      : 'var(--bg-subtle)',
                  color:
                    lift.journeyStatus === 'RUNNING'
                      ? 'var(--accent-blue-text)'
                      : lift.journeyStatus === 'PAUSED'
                      ? 'var(--warning)'
                      : lift.journeyStatus === 'COMPLETED'
                      ? '#15803D'
                      : 'var(--text-secondary)',
                }}
              >
                {lift.journeyStatus}
              </span>
            </div>
            <p className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Stops execute in exact selection order (no automatic ascending or descending sorting)
            </p>
          </div>
        </div>

        {/* Add Floor / Remove Floor / Clear Queue Control Group */}
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            id="queue-add-select"
            aria-label="Choose floor to add to FIFO queue"
            value={pickerFloor}
            onChange={(e) => setPickerFloor(e.target.value as FloorId)}
            className="min-h-[40px] rounded-xl border px-2.5 text-xs font-extrabold"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            {FLOOR_ORDER_ASC.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title} ({f.id})
              </option>
            ))}
          </select>

          <button
            id="btn-queue-add-floor"
            type="button"
            onClick={() => addFloorToQueue(pickerFloor)}
            disabled={lift.emergencyActive}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl px-3 text-xs font-extrabold text-white cursor-pointer disabled:opacity-45"
            style={{ backgroundColor: 'var(--accent-blue)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Floor
          </button>

          {lift.queuedStops.length > 0 && (
            <div className="flex items-center gap-1">
              <select
                id="queue-remove-select"
                aria-label="Choose pending floor to remove"
                value={activeRemoveFloor}
                onChange={(e) => setRemoveTarget(e.target.value as FloorId)}
                className="min-h-[40px] rounded-xl border px-2 text-xs font-bold"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                {lift.queuedStops.map((f, i) => (
                  <option key={f} value={f}>
                    #{i + (lift.confirmedDestination ? 2 : 1)} · {f}
                  </option>
                ))}
              </select>
              <button
                id="btn-queue-remove-floor"
                type="button"
                onClick={() => activeRemoveFloor && removeFloorFromQueue(activeRemoveFloor)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              >
                <X className="h-3.5 w-3.5" />
                Remove Floor
              </button>
            </div>
          )}

          <button
            id="btn-queue-clear"
            type="button"
            onClick={clearFloorQueue}
            disabled={lift.queuedStops.length === 0 && lift.journeySequence.length === 0 && !lift.confirmedDestination}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-3 text-xs font-bold cursor-pointer disabled:opacity-40"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Queue
          </button>
        </div>
      </div>

      {/* Main Queue Visualization & Progress Grid */}
      <div className="mt-3.5 grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Left/Center: Active Destination + Upcoming Queue */}
        <div className="lg:col-span-7 grid grid-cols-1 gap-3 sm:grid-cols-12">
          {/* CURRENT DESTINATION Card */}
          <div
            className="sm:col-span-5 flex flex-col justify-between rounded-xl border-2 p-3"
            style={{
              backgroundColor: lift.confirmedDestination ? 'var(--navy-deep)' : 'var(--bg-subtle)',
              borderColor: lift.confirmedDestination ? 'var(--accent-blue)' : 'var(--border-subtle)',
              color: lift.confirmedDestination ? '#FFFFFF' : 'var(--text-primary)',
            }}
          >
            <div>
              <div
                className="text-[10px] font-extrabold tracking-wider uppercase"
                style={{ color: lift.confirmedDestination ? '#93C5FD' : 'var(--text-muted)' }}
              >
                CURRENT DESTINATION
              </div>
              <div id="fifo-current-dest" className="font-display mt-1 text-2xl font-extrabold">
                {lift.confirmedDestination
                  ? currentFloorTitle(lift.confirmedDestination)
                  : lift.queuedStops.length > 0
                  ? `Next Ready: Floor ${lift.queuedStops[0]}`
                  : 'None Queued'}
              </div>
              <div
                className="mt-1 text-[11px] font-medium"
                style={{ color: lift.confirmedDestination ? '#CBD5E1' : 'var(--text-secondary)' }}
              >
                {lift.boardingMessage
                  ? lift.boardingMessage
                  : lift.confirmedDestination
                  ? LIFT_FLOORS.find((f) => f.id === lift.confirmedDestination)?.zone
                  : 'Tap floor buttons B1–10 to start & queue'}
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between border-t pt-2 text-[11px] font-bold" style={{ borderColor: lift.confirmedDestination ? '#334155' : 'var(--border-subtle)' }}>
              <span>Remaining: {lift.queuedStops.length + (lift.confirmedDestination ? 1 : 0)} stops</span>
              <span>ETA: {estimatedJourneySeconds > 0 ? `~${estimatedJourneySeconds}s` : '—'}</span>
            </div>
          </div>

          {/* UPCOMING DESTINATIONS Numbered List */}
          <div
            className="sm:col-span-7 flex flex-col justify-between rounded-xl border p-3"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
              <span>UPCOMING DESTINATIONS (FIFO)</span>
              <span>{lift.queuedStops.length} Pending</span>
            </div>

            {lift.queuedStops.length === 0 ? (
              <div className="my-auto py-3 text-center text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {lift.confirmedDestination
                  ? 'Final destination currently in progress.'
                  : lift.journeyStatus === 'COMPLETED'
                  ? 'All queued stops finished!'
                  : 'Select floors on the keypad to build an ordered route.'}
              </div>
            ) : (
              <ol id="fifo-upcoming-list" className="mt-2 max-h-32 space-y-1.5 overflow-y-auto pr-1">
                {lift.queuedStops.map((floorId, idx) => {
                  const meta = LIFT_FLOORS.find((f) => f.id === floorId);
                  return (
                    <li
                      key={floorId}
                      className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)' }}
                    >
                      <span className="flex items-center gap-2 font-bold" style={{ color: 'var(--text-primary)' }}>
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: 'var(--accent-blue)' }}
                        >
                          {idx + 1}
                        </span>
                        <span>Floor {floorId}</span>
                        <span className="hidden sm:inline text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                          · {meta?.zone}
                        </span>
                      </span>
                      <button
                        id={`btn-remove-stop-${floorId}`}
                        type="button"
                        onClick={() => removeFloorFromQueue(floorId)}
                        aria-label={`Remove Floor ${floorId} from upcoming destinations`}
                        className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[10px] font-bold cursor-pointer hover:bg-red-50"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--emergency)' }}
                      >
                        <X className="h-3 w-3" /> Remove
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* Right: Progress Tracker + Journey Execution Controls */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-2.5 rounded-xl border p-3" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
          <div>
            <div className="flex items-center justify-between text-xs font-extrabold">
              <span style={{ color: 'var(--text-primary)' }}>Journey Progress</span>
              <span id="fifo-progress-pct" style={{ color: 'var(--accent-blue-text)' }}>
                {completedCount} / {totalSequence} Stops ({progressPct}%)
              </span>
            </div>

            <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: lift.journeyStatus === 'COMPLETED' ? '#16A34A' : 'var(--accent-blue)',
                }}
              />
            </div>

            {/* Selected / Completed / Current / Remaining Breakdown */}
            <div className="mt-2.5 space-y-1 text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
              <div id="fifo-summary-selected">
                <strong style={{ color: 'var(--text-primary)' }}>Selected: </strong>
                {lift.journeySequence.length > 0 ? lift.journeySequence.join(' → ') : '—'}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                <span id="fifo-summary-completed" className="text-green-700 font-bold">
                  <strong>Completed: </strong>
                  {lift.completedStops.length > 0 ? lift.completedStops.join(' → ') : '—'}
                </span>
                <span id="fifo-summary-current" className="text-blue-700 font-bold">
                  <strong>Current: </strong>
                  {lift.confirmedDestination ?? '—'}
                </span>
                <span id="fifo-summary-remaining">
                  <strong>Remaining: </strong>
                  {lift.queuedStops.length > 0 ? lift.queuedStops.join(' → ') : '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Pause / Resume / Cancel Journey Action Buttons */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              id="btn-pause-journey"
              type="button"
              onClick={pauseQueueJourney}
              disabled={lift.journeyStatus !== 'RUNNING'}
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-extrabold cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: 'var(--warning-soft)', borderColor: 'var(--warning)', color: 'var(--warning)' }}
            >
              <Pause className="h-3.5 w-3.5" />
              Pause
            </button>

            <button
              id="btn-resume-journey"
              type="button"
              onClick={resumeQueueJourney}
              disabled={lift.emergencyActive || lift.journeyStatus !== 'PAUSED'}
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-extrabold text-white cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: 'var(--accent-blue)', borderColor: 'var(--accent-blue)' }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Resume
            </button>

            <button
              id="btn-cancel-journey"
              type="button"
              onClick={cancelQueueJourney}
              disabled={lift.queuedStops.length === 0 && !lift.confirmedDestination && lift.completedStops.length === 0}
              className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl border px-2 text-xs font-extrabold cursor-pointer disabled:opacity-45"
              style={{ backgroundColor: 'var(--emergency-soft)', borderColor: 'var(--emergency)', color: 'var(--emergency)' }}
            >
              <Square className="h-3 w-3 fill-current" />
              Cancel
            </button>
          </div>
        </div>
      </div>

      {/* Explicit Controller Simulation Notice */}
      <div className="mt-2.5 flex items-center gap-2 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-blue)' }} />
        <span>
          This is a frontend simulation of user-requested sequential stops. Real elevator dispatch would require a certified controller and safety-aware scheduling logic.
        </span>
      </div>
    </section>
  );
};
