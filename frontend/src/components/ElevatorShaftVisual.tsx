import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, CircleDot, ShieldAlert } from 'lucide-react';
import { LIFT_FLOORS } from '../data/sampleVehicles';
import { useMobility } from '../context/MobilityContext';

export const ElevatorShaftVisual: React.FC = () => {
  const { lift, selectLiftFloor } = useMobility();

  const curMeta = LIFT_FLOORS.find((f) => f.id === lift.currentFloor)!;
  const maxIndex = LIFT_FLOORS.length - 1; // 11
  // Shaft floor slots: row height is uniform 100/12 % each!
  const slotPct = 100 / LIFT_FLOORS.length;
  const cabinBottomPct = curMeta.levelIndex * slotPct + 0.5;
  const counterweightBottomPct = (maxIndex - curMeta.levelIndex) * slotPct + 2;
  const doorsOpen =
    lift.doorStatus === 'Open' ||
    lift.doorStatus === 'Opening' ||
    lift.doorStatus === 'Held Open';

  const visiblePassengers = Math.min(6, Math.max(0, Math.round((lift.passengerCount / 16) * 6)));

  return (
    <section
      id="elevator-shaft-visualization"
      aria-label="Live Vertical Elevator Shaft Visualization"
      className="flex h-full flex-col justify-between rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      {/* Shaft Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold tracking-wider text-white"
            style={{ backgroundColor: 'var(--navy-deep)' }}
          >
            {lift.liftId} SHAFT MONITOR
          </span>
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
            style={{
              backgroundColor: lift.emergencyActive
                ? 'var(--emergency-soft)'
                : lift.direction !== 'IDLE'
                ? 'var(--accent-blue-soft)'
                : 'var(--success-soft)',
              color: lift.emergencyActive
                ? 'var(--emergency)'
                : lift.direction !== 'IDLE'
                ? 'var(--accent-blue-text)'
                : '#15803D',
            }}
          >
            {lift.direction === 'UP' && <ArrowUp className="h-3.5 w-3.5 animate-bounce" />}
            {lift.direction === 'DOWN' && <ArrowDown className="h-3.5 w-3.5 animate-bounce" />}
            {lift.operatingStatus}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs font-extrabold">
          <span style={{ color: 'var(--text-secondary)' }}>
            Current:{' '}
            <strong id="shaft-current-badge" style={{ color: 'var(--navy-deep)' }}>
              Floor {curMeta.shortLabel}
            </strong>
          </span>
          <span style={{ color: 'var(--text-secondary)' }}>
            Target:{' '}
            <strong style={{ color: 'var(--accent-blue-text)' }}>
              {lift.confirmedDestination
                ? `Floor ${lift.confirmedDestination}`
                : lift.selectedDestination
                ? `Pending ${lift.selectedDestination}`
                : 'Standby'}
            </strong>
          </span>
        </div>
      </div>

      {/* Main Tall Vertical Shaft Structural Assembly */}
      <div
        className="relative mt-3 flex flex-1 min-h-[455px] sm:min-h-[480px] overflow-hidden rounded-2xl border-2"
        style={{
          backgroundColor: '#0F172A',
          borderColor: lift.emergencyActive ? 'var(--emergency)' : '#334155',
        }}
      >
        {/* Top Machine Headroom Traction Motor Housing */}
        <div
          className="absolute top-0 right-0 left-0 z-20 flex h-8 items-center justify-between border-b border-slate-700 bg-slate-900/95 px-3 text-[10px] font-bold tracking-wider text-slate-300"
        >
          <span>TRACTION DRIVE SHEAVE · 1.6 m/s</span>
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-extrabold ${
                lift.direction === 'UP' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'
              }`}
            >
              <ArrowUp className="h-3 w-3" /> UP
            </span>
            <span
              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-extrabold ${
                lift.direction === 'DOWN' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-500'
              }`}
            >
              <ArrowDown className="h-3 w-3" /> DN
            </span>
          </div>
        </div>

        {/* Left Shaft Wall + Clickable Floor Divisions & FIFO Order Markers */}
        <div className="relative z-10 flex w-full flex-col pt-8 pb-2">
          {LIFT_FLOORS.map((floor) => {
            const isCurrent = lift.currentFloor === floor.id;
            const isTarget = lift.confirmedDestination === floor.id;
            const qIdx = lift.queuedStops.indexOf(floor.id);
            const isQueued = qIdx !== -1;
            const stopBadgeNum = isQueued ? qIdx + (lift.confirmedDestination ? 2 : 1) : isTarget ? 1 : null;

            return (
              <div
                key={floor.id}
                onClick={() => selectLiftFloor(floor.id)}
                role="button"
                tabIndex={-1}
                className="relative flex flex-1 items-center justify-between border-b border-slate-800/80 px-3 cursor-pointer hover:bg-slate-800/35"
              >
                {/* Left Landing Plaque + Current Marker */}
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-6 w-8 items-center justify-center rounded text-[11px] font-extrabold transition-colors ${
                      isCurrent
                        ? 'bg-emerald-500 text-slate-950 shadow-xs'
                        : isTarget
                        ? 'bg-blue-500 text-white'
                        : isQueued
                        ? 'bg-sky-700 text-white'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {floor.shortLabel}
                  </span>
                  <span
                    className={`hidden sm:inline text-[11px] font-semibold ${
                      isCurrent ? 'text-emerald-300 font-bold' : isTarget || isQueued ? 'text-sky-300' : 'text-slate-400'
                    }`}
                  >
                    {floor.zone}
                  </span>
                </div>

                {/* Right Landing Sensor Beacon */}
                <div className="flex items-center gap-1.5 text-[10px] font-bold">
                  {isTarget && !isCurrent && (
                    <span className="rounded bg-blue-600/40 border border-blue-400 px-1.5 py-0.5 text-sky-100">
                      NEXT STOP
                    </span>
                  )}
                  {isQueued && (
                    <span className="rounded bg-sky-900/70 border border-sky-500/60 px-1.5 py-0.5 text-sky-200">
                      QUEUE #{stopBadgeNum}
                    </span>
                  )}
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 border border-emerald-400/50 px-1.5 py-0.5 text-emerald-300">
                      <CircleDot className="h-2.5 w-2.5" /> CABIN HERE
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Central Structural Shaft Bay Overlay Containing Guide Rails, Counterweight, Cables & Moving Cabin */}
        <div className="pointer-events-none absolute top-8 right-16 left-20 sm:right-28 sm:left-48 bottom-2 z-20 border-x-2 border-slate-700/90 bg-slate-950/55">
          {/* Vertical Steel T-Guide Rails */}
          <div className="absolute top-0 bottom-0 left-2 w-1 bg-slate-600/80" />
          <div className="absolute top-0 bottom-0 right-2 w-1 bg-slate-600/80" />

          {/* Inverse Counterweight Block along Rear Right Track */}
          <motion.div
            animate={{ bottom: `${counterweightBottomPct}%` }}
            transition={{ type: 'tween', duration: 0.65, ease: 'easeInOut' }}
            className="absolute right-3.5 h-8 w-3.5 rounded-sm border border-slate-500 bg-slate-700/90 opacity-75"
            aria-hidden="true"
          />

          {/* Dynamic Overhead Steel Hoist Cables Attached to Cabin Roof */}
          <motion.div
            animate={{ height: `${Math.max(2, 92 - cabinBottomPct)}%` }}
            transition={{ type: 'tween', duration: 0.65, ease: 'easeInOut' }}
            className="absolute top-0 left-1/2 flex -translate-x-1/2 gap-3"
            aria-hidden="true"
          >
            <div className="h-full w-0.5 bg-sky-400/60" />
            <div className="h-full w-0.5 bg-sky-400/60" />
          </motion.div>

          {/* Moving Elevator Cabin (Visible Interior + Sliding Doors + Top Beacon) */}
          <motion.div
            id="animated-lift-cabin"
            animate={{ bottom: `${cabinBottomPct}%` }}
            transition={{ type: 'tween', duration: 0.65, ease: 'easeInOut' }}
            style={{ height: `${slotPct - 0.8}%` }}
            className="absolute right-4 left-4 min-h-[42px] flex flex-col justify-between overflow-hidden rounded-lg border-2 shadow-xl"
            role="img"
            aria-label={`LIFT-01 cabin at Floor ${curMeta.shortLabel}, Doors ${lift.doorStatus}`}
          >
            {/* Outer Metallic Roof Bar */}
            <div
              className="flex h-3.5 items-center justify-between px-1.5 text-[8px] font-extrabold tracking-wider text-white"
              style={{
                backgroundColor: lift.emergencyActive ? '#DC2626' : '#1E3A8A',
              }}
            >
              <span>LIFT-01</span>
              <span>
                {lift.direction === 'UP' ? '▲ UP' : lift.direction === 'DOWN' ? '▼ DN' : `FL ${curMeta.shortLabel}`}
              </span>
            </div>

            {/* Cabin Interior & Sliding Metallic Doors */}
            <div className="relative flex-1 overflow-hidden bg-amber-50">
              {/* Warm Backlit Interior Wall + Handrail + Simulated Occupants */}
              <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-b from-amber-100 to-slate-200 px-2 pb-1">
                {/* Ceiling LED Light Bar */}
                <div className="absolute top-0.5 right-3 left-3 h-1 rounded-full bg-white shadow-sm" />
                {/* Interior Safety Handrail */}
                <div className="absolute top-1/2 right-1 left-1 h-0.5 bg-slate-400" />
                {/* Silhouetted Commuter Figures */}
                <div className="relative z-0 flex items-end justify-center gap-1">
                  {Array.from({ length: visiblePassengers }).map((_, i) => (
                    <div key={i} className="flex flex-col items-center">
                      <span className="h-1.5 w-1.5 rounded-full bg-slate-700" />
                      <span className="h-2.5 w-2 rounded-t-sm bg-slate-800" />
                    </div>
                  ))}
                  {visiblePassengers === 0 && (
                    <span className="text-[8px] font-bold text-slate-500">EMPTY</span>
                  )}
                </div>
              </div>

              {/* Left Sliding Cabin Door */}
              <motion.div
                animate={{ x: doorsOpen ? '-86%' : '0%' }}
                transition={{ duration: 0.42, ease: 'easeInOut' }}
                className="absolute top-0 bottom-0 left-0 z-10 flex w-1/2 items-center justify-end border-r border-slate-900 bg-slate-300 pr-1"
              >
                <div className="h-4/5 w-1.5 rounded-xs border border-slate-500 bg-sky-200/40" />
              </motion.div>

              {/* Right Sliding Cabin Door */}
              <motion.div
                animate={{ x: doorsOpen ? '86%' : '0%' }}
                transition={{ duration: 0.42, ease: 'easeInOut' }}
                className="absolute top-0 bottom-0 right-0 z-10 flex w-1/2 items-center justify-start border-l border-slate-900 bg-slate-300 pl-1"
              >
                <div className="h-4/5 w-1.5 rounded-xs border border-slate-500 bg-sky-200/40" />
              </motion.div>

              {/* Door Status Center Overlay Pill */}
              <div className="absolute inset-0 z-20 flex items-center justify-center">
                <span
                  className="rounded px-1.5 py-0.5 text-[8px] font-extrabold tracking-wide shadow-xs"
                  style={{
                    backgroundColor: doorsOpen ? 'rgba(21, 128, 61, 0.92)' : 'rgba(15, 23, 42, 0.86)',
                    color: '#FFFFFF',
                  }}
                >
                  {doorsOpen ? 'OPEN' : lift.doorStatus.toUpperCase()}
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Emergency Hold Overlay Ribbon inside Shaft */}
        {lift.emergencyActive && (
          <div className="absolute right-3 bottom-3 left-3 z-30 flex items-center justify-center gap-2 rounded-xl border-2 border-white bg-red-600/95 px-3 py-2 text-xs font-extrabold text-white shadow-lg">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>EMERGENCY SIMULATION ACTIVE ({lift.emergencyType}) — REAL SERVICES NOT CONTACTED</span>
          </div>
        )}
      </div>
    </section>
  );
};
