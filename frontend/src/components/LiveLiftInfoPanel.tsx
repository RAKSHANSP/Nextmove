import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  DoorOpen,
  Layers,
  Timer,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { LIFT_FLOORS } from '../data/sampleVehicles';
import { useMobility } from '../context/MobilityContext';

export const LiveLiftInfoPanel: React.FC = () => {
  const { lift, nextFloorLabel, adjustPassengers } = useMobility();
  const curMeta = LIFT_FLOORS.find((f) => f.id === lift.currentFloor)!;
  const occPct = Math.min(100, Math.round((lift.passengerCount / lift.maxPassengers) * 100));

  const rows: Array<{ label: string; value: string; id?: string; accent?: string }> = [
    { label: 'Lift ID', value: lift.liftId },
    {
      label: 'Destination Floor',
      value: lift.confirmedDestination
        ? `Floor ${lift.confirmedDestination}`
        : lift.selectedDestination
        ? `Selected ${lift.selectedDestination}`
        : 'None',
      id: 'info-dest-floor',
      accent: 'var(--accent-blue-text)',
    },
    {
      label: 'Operating Status',
      value: lift.operatingStatus,
      id: 'info-op-status',
      accent: lift.emergencyActive ? 'var(--emergency)' : '#15803D',
    },
    { label: 'Waiting Passengers', value: `${lift.waitingPassengers} awaiting` },
    { label: 'Avg. Waiting Time', value: `${lift.avgWaitingTimeSec} sec` },
    {
      label: 'Est. Arrival Time',
      value: lift.etaSeconds > 0 ? `${lift.etaSeconds} sec` : 'Arrived / Docked',
      id: 'info-eta',
    },
    { label: 'Door Status', value: lift.doorStatus, id: 'lift-door-badge' },
  ];

  return (
    <section
      id="right-live-lift-info"
      aria-label="Live Lift Information Panel"
      className="flex h-full flex-col justify-between rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      <div>
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-sm font-extrabold tracking-wide uppercase" style={{ color: 'var(--navy-deep)' }}>
              Live Lift Information
            </h2>
            <p className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Real-time cabin & controller telemetry
            </p>
          </div>
          <Layers className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
        </div>

        {/* High-Contrast Current Floor Bezel */}
        <div
          className="mt-3 flex items-center justify-between rounded-2xl border p-3.5 text-white"
          style={{
            backgroundColor: 'var(--navy-deep)',
            borderColor: lift.emergencyActive ? 'var(--emergency)' : '#1E293B',
          }}
        >
          <div>
            <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">CURRENT FLOOR</div>
            <div id="lift-digital-floor" className="font-display mt-0.5 text-4xl font-extrabold leading-none">
              {curMeta.shortLabel}
            </div>
            <div className="mt-1 text-[11px] font-medium text-sky-200">{curMeta.zone}</div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-xs font-extrabold">
              {lift.direction === 'UP' && <ArrowUp className="h-3.5 w-3.5 text-sky-400" />}
              {lift.direction === 'DOWN' && <ArrowDown className="h-3.5 w-3.5 text-sky-400" />}
              <span>{lift.direction}</span>
            </div>
            <span className="text-[10px] font-bold text-emerald-300">NEXT: {nextFloorLabel}</span>
          </div>
        </div>

        {/* Live Telemetry Rows */}
        <dl className="mt-3 divide-y rounded-xl border px-3" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-2 py-2 text-xs">
              <dt className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
                {r.label}
              </dt>
              <dd id={r.id} className="font-extrabold" style={{ color: r.accent ?? 'var(--text-primary)' }}>
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Occupancy Meter + Simulator Steppers */}
      <div
        className="mt-3 rounded-xl border p-3"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-extrabold" style={{ color: 'var(--text-primary)' }}>
            <Users className="h-3.5 w-3.5" style={{ color: 'var(--accent-blue)' }} />
            Occupancy
          </span>
          <span className="font-extrabold" style={{ color: 'var(--text-primary)' }}>
            {lift.passengerCount} / {lift.maxPassengers} Pax ({lift.loadKg} kg)
          </span>
        </div>

        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${occPct}%`,
              backgroundColor: occPct > 90 ? 'var(--warning)' : '#16A34A',
            }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            <Timer className="h-3.5 w-3.5" />
            <span>Sim Load Adjust</span>
          </div>
          <div className="flex gap-1.5">
            <button
              id="btn-pax-minus"
              type="button"
              onClick={() => adjustPassengers(-1)}
              aria-label="Remove simulated passenger"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <UserMinus className="h-3.5 w-3.5" />
            </button>
            <button
              id="btn-pax-plus"
              type="button"
              onClick={() => adjustPassengers(1)}
              aria-label="Add simulated passenger"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <UserPlus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tiny legend icons unused suppression-free summary */}
      <div className="mt-2 hidden items-center gap-2 text-[10px]" style={{ color: 'var(--text-muted)' }}>
        <Clock className="h-3 w-3" />
        <DoorOpen className="h-3 w-3" />
      </div>
    </section>
  );
};
