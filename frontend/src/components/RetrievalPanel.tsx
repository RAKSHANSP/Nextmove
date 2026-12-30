import React, { useMemo, useState } from 'react';
import { AlertTriangle, KeyRound, Loader2, Search } from 'lucide-react';
import { useMobility } from '../context/MobilityContext';

export const RetrievalPanel: React.FC = () => {
  const { platforms, retrievalState, startVehicleRetrieval } = useMobility();

  const occupiedList = useMemo(() => platforms.filter((p) => p.status === 'Occupied'), [platforms]);
  const [query, setQuery] = useState(occupiedList[0]?.vehiclePlate ?? 'TN01AB1234');
  const [lookupError, setLookupError] = useState('');

  const matched = useMemo(() => {
    const clean = query.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    const compact = clean.replace(/-/g, '');
    if (!clean) return undefined;
    return platforms.find(
      (p) =>
        p.vehiclePlate?.toUpperCase() === compact ||
        p.bookingId?.toUpperCase() === clean ||
        p.id.toUpperCase() === clean
    );
  }, [platforms, query]);

  const handleRetrieve = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    const res = await startVehicleRetrieval(query);
    if (!res.ok && res.error) {
      setLookupError(res.error);
    }
  };

  return (
    <section
      id="vehicle-retrieval-workflow"
      aria-label="Vehicle Retrieval Panel"
      className="rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      <div className="flex items-center justify-between border-b pb-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
          <h2 className="text-sm font-extrabold uppercase tracking-wide" style={{ color: 'var(--navy-deep)' }}>
            Retrieve Vehicle
          </h2>
        </div>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
          style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue-text)' }}
        >
          {occupiedList.length} Active
        </span>
      </div>

      {/* Parked Fleet Quick Select */}
      <div className="mt-2.5 flex flex-wrap gap-1">
        {occupiedList.slice(0, 4).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setQuery(item.vehiclePlate ?? item.id);
              setLookupError('');
            }}
            className="rounded border px-1.5 py-0.5 text-[10px] font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--accent-blue-text)' }}
          >
            {item.id}: {item.vehiclePlate}
          </button>
        ))}
      </div>

      <form onSubmit={handleRetrieve} className="mt-2.5 space-y-2.5" noValidate>
        <div className="relative">
          <Search className="pointer-events-none absolute top-3 left-3 h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
          <input
            id="retrieve-query-input"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value.toUpperCase());
              setLookupError('');
            }}
            placeholder="Plate or Booking ID"
            aria-label="Enter vehicle registration number to retrieve"
            className="min-h-[40px] w-full rounded-xl border pr-3 pl-8 font-mono text-xs font-extrabold uppercase"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          />
        </div>

        <div
          className="rounded-xl border px-3 py-2 text-[11px]"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          {matched ? (
            <div className="flex items-center justify-between">
              <span>
                <strong>{matched.id}</strong> · {matched.vehiclePlate ?? 'Open Bay'}
              </span>
              <span
                className="font-extrabold"
                style={{ color: matched.status === 'Occupied' ? 'var(--accent-blue-text)' : 'var(--warning)' }}
              >
                {matched.status}
              </span>
            </div>
          ) : (
            <span style={{ color: 'var(--text-secondary)' }}>No matched bay for “{query || '—'}”</span>
          )}
        </div>

        {lookupError && (
          <div
            id="retrieve-error-msg"
            role="alert"
            className="flex items-start gap-1.5 rounded-xl border p-2 text-[11px] font-bold"
            style={{ backgroundColor: 'var(--emergency-soft)', borderColor: 'var(--emergency)', color: 'var(--emergency)' }}
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{lookupError}</span>
          </div>
        )}

        <button
          id="btn-retrieve-vehicle"
          type="submit"
          disabled={retrievalState.active || (matched !== undefined && matched.status !== 'Occupied')}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-extrabold text-white cursor-pointer disabled:opacity-45"
          style={{ backgroundColor: 'var(--accent-blue)' }}
        >
          {retrievalState.active ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          {retrievalState.active ? `Indexing ${retrievalState.platformId}...` : 'Retrieve Vehicle'}
        </button>
      </form>
    </section>
  );
};
