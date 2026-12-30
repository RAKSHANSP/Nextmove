import React from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useMobility } from '../context/MobilityContext';
import { SeverityLevel } from '../types/mobility';

function severityIcon(severity: SeverityLevel) {
  switch (severity) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4 text-green-600" />;
    case 'warning':
      return <AlertTriangle className="h-4 w-4 text-orange-600" />;
    case 'emergency':
      return <ShieldAlert className="h-4 w-4 text-red-600" />;
    default:
      return <Info className="h-4 w-4 text-blue-600" />;
  }
}

export const ToastOverlay: React.FC = () => {
  const { toasts, dismissToast } = useMobility();
  if (toasts.length === 0) return null;

  return (
    <div
      id="toast-container"
      className="pointer-events-none fixed top-20 right-3 z-50 flex w-[calc(100vw-24px)] max-w-sm flex-col gap-2 lg:right-5"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const borderMap: Record<SeverityLevel, string> = {
          info: 'var(--accent-blue)',
          success: '#16A34A',
          warning: 'var(--warning)',
          emergency: 'var(--emergency)',
        };
        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-2.5 rounded-2xl border border-l-4 p-3 shadow-lg"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-subtle)',
              borderLeftColor: borderMap[toast.severity],
            }}
          >
            <span className="mt-0.5 shrink-0">{severityIcon(toast.severity)}</span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                {toast.title}
              </div>
              {toast.description && (
                <div className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                  {toast.description}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
