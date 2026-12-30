import React from 'react';
import { LucideIcon } from 'lucide-react';
import { SeverityLevel } from '../types/mobility';

interface StatusCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: SeverityLevel | 'neutral';
  id?: string;
}

const TONE_STYLES: Record<SeverityLevel | 'neutral', { badgeBg: string; badgeText: string; border: string }> = {
  neutral: {
    badgeBg: 'var(--bg-subtle)',
    badgeText: 'var(--text-secondary)',
    border: 'var(--border-subtle)',
  },
  info: {
    badgeBg: 'var(--accent-blue-soft)',
    badgeText: 'var(--accent-blue-text)',
    border: 'var(--border-subtle)',
  },
  success: {
    badgeBg: 'var(--success-soft)',
    badgeText: 'var(--accent-teal-text)',
    border: 'var(--border-subtle)',
  },
  warning: {
    badgeBg: 'var(--warning-soft)',
    badgeText: 'var(--warning)',
    border: 'var(--warning)',
  },
  emergency: {
    badgeBg: 'var(--emergency-soft)',
    badgeText: 'var(--emergency)',
    border: 'var(--emergency)',
  },
};

export const StatusCard: React.FC<StatusCardProps> = ({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'neutral',
  id,
}) => {
  const s = TONE_STYLES[tone];

  return (
    <div
      id={id}
      className="flex flex-col justify-between rounded-2xl border p-3 shadow-xs transition-shadow hover:shadow-sm"
      style={{
        backgroundColor: 'var(--bg-card)',
        borderColor: tone === 'warning' || tone === 'emergency' ? s.border : 'var(--border-subtle)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wide uppercase" style={{ color: 'var(--text-muted)' }}>
          {label}
        </span>
        <span
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: s.badgeBg, color: s.badgeText }}
          aria-hidden="true"
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="mt-1.5">
        <div className="text-lg font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {value}
        </div>
        {sublabel && (
          <div className="mt-0.5 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {sublabel}
          </div>
        )}
      </div>
    </div>
  );
};
