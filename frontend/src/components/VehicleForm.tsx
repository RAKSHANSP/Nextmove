import React, { useMemo, useState } from 'react';
import { AlertTriangle, CarFront, CheckCircle2, QrCode, Ticket } from 'lucide-react';
import { ROTARY_SPEC_LIMITS, SAMPLE_PLATES_QUICK_FILL, VEHICLE_PRESETS } from '../data/sampleVehicles';
import { useMobility } from '../context/MobilityContext';
import { VehicleType } from '../types/mobility';

export const VehicleForm: React.FC = () => {
  const { platforms, parkVehicle, latestTicket, clearLatestTicket, setSelectedPlatformId } = useMobility();

  const availablePlatforms = useMemo(() => platforms.filter((p) => p.status === 'Available'), [platforms]);

  const [plate, setPlate] = useState('TN11XY4455');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Sedan');
  const [heightM, setHeightM] = useState<number>(VEHICLE_PRESETS.Sedan.typicalHeightM);
  const [lengthM, setLengthM] = useState<number>(VEHICLE_PRESETS.Sedan.typicalLengthM);
  const [weightKg, setWeightKg] = useState<number>(VEHICLE_PRESETS.Sedan.typicalWeightKg);
  const [chosenPlatform, setChosenPlatform] = useState<string>(availablePlatforms[0]?.id ?? 'P01');
  const [formError, setFormError] = useState<string>('');

  React.useEffect(() => {
    if (!availablePlatforms.some((p) => p.id === chosenPlatform) && availablePlatforms.length > 0) {
      setChosenPlatform(availablePlatforms[0].id);
    }
  }, [availablePlatforms, chosenPlatform]);

  const handleTypeSelect = (type: VehicleType) => {
    setVehicleType(type);
    setHeightM(VEHICLE_PRESETS[type].typicalHeightM);
    setLengthM(VEHICLE_PRESETS[type].typicalLengthM);
    setWeightKg(VEHICLE_PRESETS[type].typicalWeightKg);
    setFormError('');
  };

  const eligible =
    heightM > 0 &&
    heightM <= ROTARY_SPEC_LIMITS.maxHeightM &&
    lengthM > 0 &&
    lengthM <= ROTARY_SPEC_LIMITS.maxLengthM &&
    weightKg > 0 &&
    weightKg <= ROTARY_SPEC_LIMITS.maxWeightKg;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const result = await parkVehicle({
      plate,
      vehicleType,
      heightM,
      lengthM,
      weightKg,
      platformId: chosenPlatform,
    });
    if (!result.ok && result.error) {
      setFormError(result.error);
    }
  };

  return (
    <section
      id="vehicle-parking-workflow"
      aria-label="Park Vehicle Workflow"
      className="rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <CarFront className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
          <h2 className="text-sm font-extrabold uppercase tracking-wide" style={{ color: 'var(--navy-deep)' }}>
            Park Vehicle
          </h2>
        </div>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
          style={{ backgroundColor: 'var(--success-soft)', color: '#15803D' }}
        >
          {availablePlatforms.length} Bays Free
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-3 space-y-2.5" noValidate>
        <div>
          <div className="flex items-center justify-between gap-1">
            <label htmlFor="park-reg-input" className="text-[11px] font-extrabold uppercase" style={{ color: 'var(--text-secondary)' }}>
              Registration Number
            </label>
            <div className="flex gap-1">
              {SAMPLE_PLATES_QUICK_FILL.slice(0, 2).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setPlate(s);
                    setFormError('');
                  }}
                  className="rounded border px-1.5 py-0.5 text-[9px] font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--accent-blue-text)' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <input
            id="park-reg-input"
            type="text"
            value={plate}
            onChange={(e) => {
              setPlate(e.target.value.toUpperCase());
              setFormError('');
            }}
            placeholder="TN11XY4455"
            className="mt-1 min-h-[42px] w-full rounded-xl border px-3 font-mono text-xs font-extrabold uppercase"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          />
        </div>

        <div>
          <div className="text-[11px] font-extrabold uppercase" style={{ color: 'var(--text-secondary)' }}>
            Vehicle Type
          </div>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {(['Hatchback', 'Sedan', 'SUV'] as VehicleType[]).map((t) => {
              const active = vehicleType === t;
              return (
                <button
                  key={t}
                  id={`park-vtype-${t}`}
                  type="button"
                  onClick={() => handleTypeSelect(t)}
                  aria-pressed={active}
                  className="min-h-[38px] rounded-lg border text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-blue)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent-blue)' : 'var(--border-strong)',
                    color: active ? '#FFFFFF' : 'var(--text-primary)',
                  }}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dimensions & Weight */}
        <div className="grid grid-cols-3 gap-1.5">
          <div>
            <label htmlFor="park-height-input" className="block text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
              Height (m)
            </label>
            <input
              id="park-height-input"
              type="number"
              step="0.05"
              value={heightM}
              onChange={(e) => setHeightM(Number.parseFloat(e.target.value) || 0)}
              className="mt-0.5 min-h-[38px] w-full rounded-lg border px-2 text-xs font-bold"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <label htmlFor="park-length-input" className="block text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
              Length (m)
            </label>
            <input
              id="park-length-input"
              type="number"
              step="0.05"
              value={lengthM}
              onChange={(e) => setLengthM(Number.parseFloat(e.target.value) || 0)}
              className="mt-0.5 min-h-[38px] w-full rounded-lg border px-2 text-xs font-bold"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <label htmlFor="park-weight-input" className="block text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
              Weight (kg)
            </label>
            <input
              id="park-weight-input"
              type="number"
              step="50"
              value={weightKg}
              onChange={(e) => setWeightKg(Number.parseInt(e.target.value, 10) || 0)}
              className="mt-0.5 min-h-[38px] w-full rounded-lg border px-2 text-xs font-bold"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {/* Compatible Platforms Selection */}
        <div>
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span style={{ color: 'var(--text-secondary)' }}>Compatible Bays</span>
            <span style={{ color: eligible ? '#15803D' : 'var(--emergency)' }}>
              {eligible ? 'Within Limits' : 'Over Limit'}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {availablePlatforms.map((p) => (
              <button
                key={p.id}
                id={`park-choose-${p.id}`}
                type="button"
                onClick={() => {
                  setChosenPlatform(p.id);
                  setSelectedPlatformId(p.id);
                }}
                className="min-h-[36px] rounded-lg border px-2.5 text-xs font-extrabold cursor-pointer"
                style={{
                  backgroundColor: chosenPlatform === p.id ? '#16A34A' : 'var(--success-soft)',
                  borderColor: '#16A34A',
                  color: chosenPlatform === p.id ? '#FFFFFF' : '#166534',
                }}
              >
                {p.id}
              </button>
            ))}
          </div>
        </div>

        {formError && (
          <div
            id="park-form-error"
            role="alert"
            className="flex items-start gap-1.5 rounded-xl border p-2 text-[11px] font-bold"
            style={{ backgroundColor: 'var(--emergency-soft)', borderColor: 'var(--emergency)', color: 'var(--emergency)' }}
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <button
          id="btn-confirm-park"
          type="submit"
          disabled={availablePlatforms.length === 0}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold text-white cursor-pointer disabled:opacity-45"
          style={{ backgroundColor: eligible ? '#16A34A' : 'var(--emergency)' }}
        >
          <CheckCircle2 className="h-4 w-4" />
          Confirm Parking ({chosenPlatform})
        </button>
      </form>

      {latestTicket && (
        <div
          id="parking-ticket-card"
          className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-dashed p-2.5"
          style={{ backgroundColor: 'var(--success-soft)', borderColor: '#16A34A' }}
        >
          <div className="text-[11px]">
            <div className="flex items-center gap-1 font-extrabold text-green-800">
              <Ticket className="h-3.5 w-3.5" />
              {latestTicket.vehiclePlate} · {latestTicket.platformId}
            </div>
            <div className="text-slate-700">
              ID: <strong>{latestTicket.bookingId}</strong> · {latestTicket.entryTime}
            </div>
            <button
              type="button"
              onClick={clearLatestTicket}
              className="mt-0.5 text-[10px] font-bold underline text-slate-600 cursor-pointer"
            >
              Clear
            </button>
          </div>
          <QrCode className="h-10 w-10 shrink-0 text-slate-900 bg-white p-1 rounded" />
        </div>
      )}
    </section>
  );
};
