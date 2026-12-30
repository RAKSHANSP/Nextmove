import React from 'react';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { EmergencyActionType } from '../types/mobility';

interface EmergencyDialogProps {
  pendingAction: EmergencyActionType | null;
  onCancel: () => void;
  onConfirm: (action: EmergencyActionType) => void;
}

export const EmergencyDialog: React.FC<EmergencyDialogProps> = ({ pendingAction, onCancel, onConfirm }) => {
  if (!pendingAction) return null;

  return (
    <div
      id="emergency-confirm-dialog"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-dialog-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border-2 p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--emergency)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--emergency-soft)', color: 'var(--emergency)' }}
            >
              <ShieldAlert className="h-6 w-6" />
            </span>
            <div>
              <h3 id="emergency-dialog-title" className="text-lg font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Confirm Simulated Emergency
              </h3>
              <p className="text-xs font-semibold" style={{ color: 'var(--emergency)' }}>
                Selected Action: {pendingAction}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border cursor-pointer"
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div
          className="mt-4 flex items-start gap-2.5 rounded-xl border p-3.5 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--warning-soft)',
            borderColor: 'var(--warning)',
            color: 'var(--text-primary)',
          }}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--warning)' }} />
          <div>
            <strong>UI Demonstration Only:</strong> Confirming will activate the simulated{' '}
            <strong>{pendingAction}</strong> status inside LIFT-01 and log a demo safety event.{' '}
            <strong>This prototype does NOT contact real emergency services or building hardware.</strong>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            id="btn-emergency-cancel"
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl border px-4 py-2.5 text-sm font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            Cancel
          </button>
          <button
            id="btn-emergency-confirm"
            type="button"
            onClick={() => onConfirm(pendingAction)}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--emergency)' }}
          >
            <ShieldAlert className="h-4 w-4" />
            Trigger Simulation
          </button>
        </div>
      </div>
    </div>
  );
};
