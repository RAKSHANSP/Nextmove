import React from 'react';
import { ArrowUpRight, CheckCircle2, Compass, KeyRound, Wrench } from 'lucide-react';
import { useMobility } from '../context/MobilityContext';
import { MiniatureVehicleSvg, STATUS_COLORS } from './ParkingPlatform';

export const RotaryInfoPanel: React.FC = () => {
  const {
    platforms,
    selectedPlatformId,
    groundBayPlatformId,
    rotationDirection,
    retrievalState,
    rotateToPlatform,
    startVehicleRetrieval,
    completeVehicleCollection,
    updatePlatformStatusNote,
  } = useMobility();

  const inspected = platforms.find((p) => p.id === selectedPlatformId) ?? platforms[0];
  const sColor = STATUS_COLORS[inspected.status];

  const occupied = platforms.filter((p) => p.status === 'Occupied').length;
  const available = platforms.filter((p) => p.status === 'Available').length;
  const reserved = platforms.filter((p) => p.status === 'Reserved').length;

  return (
    <section
      id="rotary-info-panel"
      aria-label="Rotary Parking Information Panel"
      className="flex h-full flex-col justify-between gap-3 rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      {/* Metrics Summary List */}
      <div>
        <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-sm font-extrabold tracking-wide uppercase" style={{ color: 'var(--navy-deep)' }}>
              Rotary Information Panel
            </h2>
            <p className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              Tower summary, legend & bay inspector
            </p>
          </div>
          <Compass className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl border px-2.5 py-2" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
            <dt style={{ color: 'var(--text-muted)' }}>Total Platforms</dt>
            <dd className="font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>12</dd>
          </div>
          <div className="rounded-xl border px-2.5 py-2" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
            <dt style={{ color: 'var(--text-muted)' }}>Occupied / Parked</dt>
            <dd className="font-extrabold text-sm" style={{ color: '#1D4ED8' }}>{occupied} Vehicles</dd>
          </div>
          <div className="rounded-xl border px-2.5 py-2" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
            <dt style={{ color: 'var(--text-muted)' }}>Available</dt>
            <dd className="font-extrabold text-sm" style={{ color: '#15803D' }}>{available} Bays</dd>
          </div>
          <div className="rounded-xl border px-2.5 py-2" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
            <dt style={{ color: 'var(--text-muted)' }}>Reserved / Direction</dt>
            <dd className="font-extrabold text-sm" style={{ color: '#C2410C' }}>{reserved} · {rotationDirection}</dd>
          </div>
        </dl>

        {/* Platform Status Legend */}
        <div
          className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl border p-2.5 text-[11px] font-bold"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          aria-label="Platform Status Color Legend"
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-green-600" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-blue-600" /> Occupied
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-orange-500" /> Reserved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-600" /> Maintenance
          </span>
        </div>
      </div>

      {/* Selected Platform Inspector with Miniature Car Preview */}
      <div
        id="platform-detail-inspector"
        className="rounded-2xl border p-3.5"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold text-white"
              style={{ backgroundColor: 'var(--navy-deep)' }}
            >
              {inspected.id}
            </span>
            <div>
              <div className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Selected Platform: {inspected.id}
              </div>
              <div className="text-[10px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                {groundBayPlatformId === inspected.id ? 'At Ground Retrieval Position' : 'Suspended on Rotary Loop'}
              </div>
            </div>
          </div>
          <span
            id="inspector-status-badge"
            className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold"
            style={{ backgroundColor: sColor.pillBg, color: sColor.pillText }}
          >
            {inspected.status}
          </span>
        </div>

        {(inspected.status === 'Occupied' || inspected.status === 'Reserved') && (
          <div className="mt-2.5 flex items-center justify-between rounded-xl border bg-white p-2.5">
            <MiniatureVehicleSvg
              vehicleType={inspected.vehicleType}
              primaryColor={sColor.carPrimary}
              shadeColor={sColor.carShade}
              className="h-8 w-20"
            />
            <div className="text-right text-xs">
              <div id="inspector-plate" className="font-mono font-extrabold text-slate-900">
                {inspected.vehiclePlate}
              </div>
              <div className="text-[11px] text-slate-600">
                {inspected.vehicleType} · {inspected.parkedAt}
              </div>
            </div>
          </div>
        )}

        <p className="mt-2 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          {inspected.maintenanceReason ??
            inspected.ownerNote ??
            `Open Cradle · Max ${inspected.maxHeightM}m H, ${inspected.maxWeightKg} kg`}
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            id="btn-inspector-index"
            type="button"
            onClick={() => rotateToPlatform(inspected.id)}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            To Ground Bay
          </button>

          {inspected.status === 'Occupied' && (
            <button
              id="btn-inspector-retrieve"
              type="button"
              onClick={() => startVehicleRetrieval(inspected.vehiclePlate ?? inspected.id)}
              className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] font-bold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-blue)' }}
            >
              <KeyRound className="h-3.5 w-3.5" />
              Retrieve
            </button>
          )}

          {(inspected.status === 'Available' || inspected.status === 'Maintenance') && (
            <button
              id="btn-inspector-maint"
              type="button"
              onClick={() =>
                updatePlatformStatusNote(inspected.id, inspected.status === 'Maintenance' ? 'Available' : 'Maintenance')
              }
              className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <Wrench className="h-3.5 w-3.5" />
              {inspected.status === 'Maintenance' ? 'Clear' : 'Maint'}
            </button>
          )}
        </div>
      </div>

      {/* Live Retrieval Status Box */}
      <div
        className="rounded-xl border p-3 text-xs"
        style={{
          backgroundColor: retrievalState.readyForCollection
            ? 'var(--success-soft)'
            : retrievalState.active
            ? 'var(--accent-blue-soft)'
            : 'var(--bg-subtle)',
          borderColor: retrievalState.readyForCollection
            ? '#16A34A'
            : retrievalState.active
            ? 'var(--accent-blue)'
            : 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center justify-between font-extrabold">
          <span style={{ color: 'var(--text-primary)' }}>Retrieval Status</span>
          <span style={{ color: retrievalState.readyForCollection ? '#15803D' : 'var(--accent-blue-text)' }}>
            {retrievalState.active || retrievalState.readyForCollection ? `${retrievalState.progressPct}%` : 'IDLE'}
          </span>
        </div>
        <p id="retrieval-stage-label" className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {retrievalState.stageLabel}
        </p>
        {retrievalState.readyForCollection && (
          <button
            id="btn-complete-collection"
            type="button"
            onClick={completeVehicleCollection}
            className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold text-white cursor-pointer"
            style={{ backgroundColor: '#16A34A' }}
          >
            <CheckCircle2 className="h-4 w-4" />
            Confirm Driver Collection
          </button>
        )}
      </div>
    </section>
  );
};
