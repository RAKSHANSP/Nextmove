import React, { useState } from 'react';
import { Contrast, Mic, RotateCcw, Send, Sparkles, Type, Volume2, X } from 'lucide-react';
import { useMobility } from '../context/MobilityContext';

interface AccessibilityDrawerProps {
  open: boolean;
  onClose: () => void;
}

const QUICK_PHRASES = ['Floor 5', 'Ground Lobby', 'Open door', 'Hold door', 'Rotate clockwise', 'Stop'];

export const AccessibilityDrawer: React.FC<AccessibilityDrawerProps> = ({ open, onClose }) => {
  const {
    prefs,
    togglePref,
    lastVoiceCaption,
    processVoiceCommand,
    resetAllDemoData,
    pushToast,
  } = useMobility();

  const [phrase, setPhrase] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!phrase.trim()) return;
    processVoiceCommand(phrase);
    setPhrase('');
  };

  return (
    <div
      id="accessibility-drawer-modal"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Accessibility and Voice Assistance Settings"
    >
      <div
        className="flex h-full w-full max-w-md flex-col justify-between border-l p-5 shadow-2xl overflow-y-auto"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <h2 className="text-base font-extrabold" style={{ color: 'var(--text-primary)' }}>
                Accessibility & Voice Controls
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Inclusive HMI display settings & command simulator
              </p>
            </div>
            <button
              id="btn-close-a11y"
              type="button"
              onClick={onClose}
              aria-label="Close Accessibility panel"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border cursor-pointer"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            {[
              { key: 'highContrast' as const, label: 'High-Contrast HMI Theme', icon: Contrast },
              { key: 'largeText' as const, label: 'Large-Text Mode (18px Scale)', icon: Type },
              { key: 'voiceFeedback' as const, label: 'Voice Feedback & Captions', icon: Volume2 },
              { key: 'reducedMotion' as const, label: 'Reduced Motion Animations', icon: Sparkles },
            ].map((item) => {
              const Icon = item.icon;
              const on = prefs[item.key];
              return (
                <button
                  key={item.key}
                  id={`a11y-toggle-${item.key}`}
                  type="button"
                  aria-pressed={on}
                  onClick={() => togglePref(item.key)}
                  className="flex min-h-[50px] w-full items-center justify-between rounded-xl border px-3.5 text-sm font-bold cursor-pointer"
                  style={{
                    backgroundColor: on ? 'var(--accent-blue-soft)' : 'var(--bg-subtle)',
                    borderColor: on ? 'var(--accent-blue)' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
                    {item.label}
                  </span>
                  <span
                    className="rounded-lg px-2.5 py-1 text-xs font-extrabold"
                    style={{
                      backgroundColor: on ? 'var(--accent-blue)' : 'var(--bg-card)',
                      color: on ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {on ? 'ON' : 'OFF'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Voice Command Interface Simulation */}
          <div className="rounded-xl border p-3.5 space-y-3" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide" style={{ color: 'var(--text-primary)' }}>
              <Mic className="h-4 w-4" style={{ color: 'var(--accent-blue)' }} />
              Voice Command Simulation
            </div>

            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                id="voice-command-input"
                type="text"
                value={phrase}
                onChange={(e) => setPhrase(e.target.value)}
                placeholder='Say or type "Floor 5"'
                className="min-h-[44px] flex-1 rounded-xl border px-3 text-xs font-semibold"
                style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
              />
              <button
                id="btn-voice-run"
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--accent-blue)' }}
              >
                <Send className="h-3.5 w-3.5" />
                Run
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_PHRASES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => processVoiceCommand(p)}
                  className="rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)', color: 'var(--accent-blue-text)' }}
                >
                  “{p}”
                </button>
              ))}
            </div>

            <div className="rounded-lg border p-2.5 text-xs" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--accent-teal-text)' }}>LIVE CAPTION: </strong>
              <span id="live-voice-caption">{lastVoiceCaption}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-2 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            id="btn-reset-demo"
            type="button"
            onClick={() => {
              resetAllDemoData();
              pushToast('Simulation Reset', 'Lift & Rotary Parking reset to baseline.', 'info');
            }}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--warning-soft)', borderColor: 'var(--warning)', color: 'var(--warning)' }}
          >
            <RotateCcw className="h-4 w-4" />
            Reset Simulation
          </button>
        </div>
      </div>
    </div>
  );
};
