import React, { useState } from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  Clock,
  DoorClosed,
  DoorOpen,
  Hand,
  PhoneCall,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useMobility } from '../context/MobilityContext';
import { ElevatorShaftVisual } from '../components/ElevatorShaftVisual';
import { EmergencyDialog } from '../components/EmergencyDialog';
import { FIFOQueuePanel } from '../components/FIFOQueuePanel';
import { FloorSelector } from '../components/FloorSelector';
import { LiveLiftInfoPanel } from '../components/LiveLiftInfoPanel';
import { StatusCard } from '../components/StatusCard';
import { EmergencyActionType } from '../types/mobility';

export const LiftManagement: React.FC = () => {
  const {
    lift,
    callLift,
    openLiftDoors,
    closeLiftDoors,
    toggleHoldDoors,
    triggerEmergencySimulation,
    resolveEmergencySimulation,
    operationalFeedback,
  } = useMobility();

  const [pendingEmergency, setPendingEmergency] = useState<EmergencyActionType | null>(null);

  return (
    <div id="page-lift-management" className="flex flex-col gap-3.5">
      {/* Row 1: Compact Industrial Operational Statistics */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
        <StatusCard
          label="Lift Status"
          value={lift.operatingStatus}
          sublabel={`${lift.liftId} · Dir: ${lift.direction}`}
          icon={ArrowUpDown}
          tone={lift.emergencyActive ? 'emergency' : 'info'}
        />
        <StatusCard
          label="Current / Active Stop"
          value={`FL ${lift.currentFloor}`}
          sublabel={
            lift.confirmedDestination
              ? `Next: FL ${lift.confirmedDestination}`
              : lift.queuedStops.length > 0
              ? `Queued: ${lift.queuedStops.length} stops`
              : 'Docked in Shaft'
          }
          icon={CheckCircle2}
          tone="success"
        />
        <StatusCard
          label="Occupancy"
          value={`${lift.passengerCount}/${lift.maxPassengers} Pax`}
          sublabel={`${lift.loadKg} kg cabin weight`}
          icon={Users}
          tone={lift.passengerCount > lift.maxPassengers ? 'warning' : 'neutral'}
        />
        <StatusCard
          label="Waiting Queue"
          value={`${lift.waitingPassengers} Pax`}
          sublabel={`Avg wait ~${lift.avgWaitingTimeSec}s`}
          icon={Clock}
          tone="info"
        />
        <StatusCard
          label="Doors & Est. ETA"
          value={lift.doorStatus}
          sublabel={lift.etaSeconds > 0 ? `Route ETA ${lift.etaSeconds}s` : `${lift.totalStops} stops served`}
          icon={DoorOpen}
          tone={lift.doorHoldActive ? 'warning' : 'success'}
        />
      </div>

      {/* Main 3-Column Visual-First Layout: Left Controls | Centre Elevator Shaft | Right Telemetry */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-3">
          <FloorSelector onTriggerEmergency={(action) => setPendingEmergency(action)} />
        </div>
        <div className="lg:col-span-6">
          <ElevatorShaftVisual />
        </div>
        <div className="lg:col-span-3">
          <LiveLiftInfoPanel />
        </div>
      </div>

      {/* Multi-Floor Selection & FIFO Sequential Queue Management Panel */}
      <FIFOQueuePanel />

      {/* Bottom Industrial Control Bar */}
      <section
        id="lift-bottom-control-bar"
        aria-label="Primary Lift Operations Control Bar"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 shadow-sm"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-bottom-call-lift"
            type="button"
            onClick={callLift}
            disabled={lift.emergencyActive}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer disabled:opacity-45"
            style={{ backgroundColor: 'var(--accent-blue)' }}
          >
            <ArrowUpDown className="h-4 w-4" />
            Call Lift
          </button>

          <button
            id="btn-bottom-open-doors"
            type="button"
            onClick={openLiftDoors}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <DoorOpen className="h-4 w-4" style={{ color: '#15803D' }} />
            Open Doors
          </button>

          <button
            id="btn-bottom-close-doors"
            type="button"
            onClick={closeLiftDoors}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <DoorClosed className="h-4 w-4" />
            Close Doors
          </button>

          <button
            id="btn-bottom-hold"
            type="button"
            aria-pressed={lift.doorHoldActive}
            onClick={toggleHoldDoors}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold cursor-pointer"
            style={{
              backgroundColor: lift.doorHoldActive ? 'var(--warning-soft)' : 'var(--bg-subtle)',
              borderColor: lift.doorHoldActive ? 'var(--warning)' : 'var(--border-strong)',
              color: lift.doorHoldActive ? 'var(--warning)' : 'var(--text-primary)',
            }}
          >
            <Hand className="h-4 w-4" />
            {lift.doorHoldActive ? 'Hold: ON' : 'Hold'}
          </button>

          {lift.emergencyActive ? (
            <button
              id="btn-resolve-emergency"
              type="button"
              onClick={resolveEmergencySimulation}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
              style={{ backgroundColor: '#15803D' }}
            >
              <CheckCircle2 className="h-4 w-4" />
              End Demo Alert
            </button>
          ) : (
            <button
              id="btn-bottom-emergency"
              type="button"
              onClick={() => setPendingEmergency('Contact Building Security')}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-extrabold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--emergency)' }}
            >
              <PhoneCall className="h-4 w-4" />
              Emergency Assistance
            </button>
          )}
        </div>

        {/* Operational Feedback Ticker */}
        <div
          className="flex min-w-[220px] flex-1 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          aria-live="polite"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" style={{ color: lift.emergencyActive ? 'var(--emergency)' : 'var(--accent-blue)' }} />
          <span id="lift-op-feedback" className="truncate">{operationalFeedback}</span>
        </div>
      </section>

      <EmergencyDialog
        pendingAction={pendingEmergency}
        onCancel={() => setPendingEmergency(null)}
        onConfirm={(action) => {
          triggerEmergencySimulation(action);
          setPendingEmergency(null);
        }}
      />
    </div>
  );
};
