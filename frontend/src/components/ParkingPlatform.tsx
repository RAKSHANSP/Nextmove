import React from 'react';
import { CheckCircle2, Clock, Wrench } from 'lucide-react';
import { ParkingPlatformData, PlatformStatus, VehicleType } from '../types/mobility';

export const STATUS_COLORS: Record<
  PlatformStatus,
  {
    bg: string;
    border: string;
    text: string;
    pillBg: string;
    pillText: string;
    carPrimary: string;
    carShade: string;
    deckSteel: string;
  }
> = {
  Available: {
    bg: '#F0FDF4',
    border: '#16A34A',
    text: '#166534',
    pillBg: '#16A34A',
    pillText: '#FFFFFF',
    carPrimary: '#94A3B8',
    carShade: '#64748B',
    deckSteel: '#15803D',
  },
  Occupied: {
    bg: '#EFF6FF',
    border: '#2563EB',
    text: '#1E3A8A',
    pillBg: '#2563EB',
    pillText: '#FFFFFF',
    carPrimary: '#2563EB',
    carShade: '#1D4ED8',
    deckSteel: '#1E40AF',
  },
  Reserved: {
    bg: '#FFF7ED',
    border: '#EA580C',
    text: '#9A3412',
    pillBg: '#EA580C',
    pillText: '#FFFFFF',
    carPrimary: '#F97316',
    carShade: '#C2410C',
    deckSteel: '#C2410C',
  },
  Maintenance: {
    bg: '#FEF2F2',
    border: '#DC2626',
    text: '#991B1B',
    pillBg: '#DC2626',
    pillText: '#FFFFFF',
    carPrimary: '#DC2626',
    carShade: '#991B1B',
    deckSteel: '#991B1B',
  },
};

export const MiniatureVehicleSvg: React.FC<{
  vehicleType?: VehicleType;
  primaryColor: string;
  shadeColor: string;
  className?: string;
}> = ({ vehicleType = 'Sedan', primaryColor, shadeColor, className = 'h-6 w-14 sm:h-7 sm:w-16' }) => {
  if (vehicleType === 'SUV') {
    return (
      <svg viewBox="0 0 80 34" className={className} aria-hidden="true">
        {/* Ground shadow */}
        <ellipse cx="40" cy="31" rx="34" ry="2.2" fill="rgba(15,23,42,0.22)" />
        {/* Roof rails */}
        <path d="M21 5.5 H53" stroke="#334155" strokeWidth="1.6" strokeLinecap="round" />
        {/* SUV rugged body */}
        <path
          d="M8 24 L10 13 L18 7 L56 7 L68 15 L72 24 Q72 26 68 26 H12 Q8 26 8 24 Z"
          fill={primaryColor}
          stroke={shadeColor}
          strokeWidth="1.2"
        />
        {/* Side cabin glass */}
        <path d="M19 9 L36 9 L36 15.5 L14 15.5 Z" fill="#DBEAFE" />
        <path d="M38.5 9 L54 9 L62 15.5 L38.5 15.5 Z" fill="#DBEAFE" />
        {/* Headlight & Taillight */}
        <rect x="67.5" y="17" width="3.5" height="2.8" rx="1" fill="#FEF08A" />
        <rect x="8.5" y="16" width="2.8" height="3.2" rx="0.8" fill="#EF4444" />
        {/* Alloy Wheels */}
        <circle cx="22" cy="26.5" r="5.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
        <circle cx="22" cy="26.5" r="2.2" fill="#94A3B8" />
        <circle cx="58" cy="26.5" r="5.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
        <circle cx="58" cy="26.5" r="2.2" fill="#94A3B8" />
      </svg>
    );
  }

  if (vehicleType === 'Hatchback') {
    return (
      <svg viewBox="0 0 80 34" className={className} aria-hidden="true">
        <ellipse cx="40" cy="31" rx="31" ry="2.2" fill="rgba(15,23,42,0.22)" />
        {/* Compact sloped rear hatch body */}
        <path
          d="M12 24 L15 11.5 L27 7.5 L49 7.5 L64 15.5 L68 24 Q68 26 64 26 H16 Q12 26 12 24 Z"
          fill={primaryColor}
          stroke={shadeColor}
          strokeWidth="1.2"
        />
        <path d="M19 10 L35 9.5 L35 15.5 L16.5 15.5 Z" fill="#DBEAFE" />
        <path d="M37.5 9.5 L47.5 9.5 L58.5 15.5 L37.5 15.5 Z" fill="#DBEAFE" />
        <rect x="63.5" y="17.5" width="3.5" height="2.6" rx="1" fill="#FEF08A" />
        <rect x="12.5" y="16" width="2.8" height="3" rx="0.8" fill="#EF4444" />
        <circle cx="23" cy="26.5" r="5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
        <circle cx="23" cy="26.5" r="2" fill="#94A3B8" />
        <circle cx="56" cy="26.5" r="5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
        <circle cx="56" cy="26.5" r="2" fill="#94A3B8" />
      </svg>
    );
  }

  // Executive Sedan default
  return (
    <svg viewBox="0 0 80 34" className={className} aria-hidden="true">
      <ellipse cx="40" cy="31" rx="34" ry="2.2" fill="rgba(15,23,42,0.22)" />
      {/* Three-box elongated Sedan silhouette */}
      <path
        d="M7 24 L9 17 L19 15 L28 8 L49 8 L61 15 L71 17 L73 24 Q73 26 69 26 H11 Q7 26 7 24 Z"
        fill={primaryColor}
        stroke={shadeColor}
        strokeWidth="1.2"
      />
      <path d="M23 14.5 L29.5 10 L39 10 L39 14.5 Z" fill="#DBEAFE" />
      <path d="M41.5 10 L48 10 L57 14.5 L41.5 14.5 Z" fill="#DBEAFE" />
      <rect x="68.5" y="18" width="3.5" height="2.6" rx="1" fill="#FEF08A" />
      <rect x="7.5" y="18" width="2.8" height="2.8" rx="0.8" fill="#EF4444" />
      <circle cx="21" cy="26.5" r="5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="21" cy="26.5" r="2" fill="#94A3B8" />
      <circle cx="59" cy="26.5" r="5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1.5" />
      <circle cx="59" cy="26.5" r="2" fill="#94A3B8" />
    </svg>
  );
};

interface ParkingPlatformProps {
  platform: ParkingPlatformData;
  xPct: number;
  yPct: number;
  isSelected: boolean;
  isAtGroundBay: boolean;
  isRetrievingTarget: boolean;
  onSelect: (id: string) => void;
}

export const ParkingPlatform: React.FC<ParkingPlatformProps> = ({
  platform,
  xPct,
  yPct,
  isSelected,
  isAtGroundBay,
  isRetrievingTarget,
  onSelect,
}) => {
  const s = STATUS_COLORS[platform.status];

  return (
    <button
      id={`carousel-slot-${platform.id}`}
      type="button"
      onClick={() => onSelect(platform.id)}
      aria-label={`Platform ${platform.id}, ${platform.status}${platform.vehiclePlate ? `, ${platform.vehicleType} ${platform.vehiclePlate}` : ''}${isAtGroundBay ? ', At Ground Retrieval Bay' : ''}`}
      aria-pressed={isSelected}
      style={{
        left: `${xPct.toFixed(3)}%`,
        top: `${yPct.toFixed(3)}%`,
        transform: 'translate(-50%, -50%)',
        backgroundColor: s.bg,
        borderColor: isSelected ? '#0B1220' : isRetrievingTarget ? '#16A34A' : isAtGroundBay ? '#0D9488' : s.border,
      }}
      className={`group absolute z-20 flex w-[50px] sm:w-[98px] flex-col items-center rounded-lg sm:rounded-xl border sm:border-2 px-0.5 sm:px-1.5 py-0.5 sm:py-1 shadow-md cursor-pointer focus:z-30 ${
        isSelected ? 'ring-3 ring-blue-600/75 scale-105 z-30' : ''
      } ${isRetrievingTarget ? 'ring-4 ring-green-400 scale-105 z-30' : ''}`}
    >
      {/* Top Articulated Pivot Bracket Connecting to Mechanical Chain Arm */}
      <span
        className="hidden sm:flex -mt-2.5 mb-0.5 h-2.5 w-3.5 items-center justify-center rounded-t-sm border border-slate-700 bg-slate-200"
        aria-hidden="true"
      >
        <span className="h-1 w-1 rounded-full bg-slate-800" />
      </span>

      {/* Platform Number + Status Badge */}
      <div className="flex w-full items-center justify-between gap-0.5">
        <span className="text-[9px] sm:text-[11px] font-extrabold leading-none" style={{ color: '#0F172A' }}>
          {platform.id}
        </span>
        <span
          className="inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[7px] sm:text-[8px] font-extrabold leading-none"
          style={{ backgroundColor: s.pillBg, color: s.pillText }}
        >
          {platform.status === 'Available' ? (
            <CheckCircle2 className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
          ) : platform.status === 'Reserved' ? (
            <Clock className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
          ) : platform.status === 'Maintenance' ? (
            <Wrench className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
          ) : (
            <span className="h-1.5 w-1.5 rounded-full bg-white sm:hidden" />
          )}
          <span className="hidden sm:inline">{platform.status.slice(0, 5)}</span>
        </span>
      </div>

      {/* Actual Vehicle or Open Steel Carrier Cradle */}
      <div className="mt-0.5 flex h-4 sm:h-7 w-full items-center justify-center">
        {platform.status === 'Occupied' || platform.status === 'Reserved' ? (
          <MiniatureVehicleSvg
            vehicleType={platform.vehicleType}
            primaryColor={s.carPrimary}
            shadeColor={s.carShade}
            className="h-4 w-10 sm:h-7 sm:w-16"
          />
        ) : platform.status === 'Maintenance' ? (
          <div className="flex items-center gap-0.5 rounded bg-red-100 px-1 py-0.5 text-[7px] sm:text-[9px] font-extrabold text-red-800">
            <Wrench className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
            <span className="hidden sm:inline">SERVICE</span>
          </div>
        ) : (
          <div className="flex h-3 sm:h-4 w-full flex-col justify-end rounded border border-dashed border-green-500 bg-green-50/90 px-1 pb-0.5">
            <div className="flex justify-between">
              <span className="h-0.5 sm:h-1 w-2 rounded-t-xs bg-green-600/70" />
              <span className="h-0.5 sm:h-1 w-2 rounded-t-xs bg-green-600/70" />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Steel Deck Rail + Registration / Bay State */}
      <div
        className="w-full truncate rounded-b-md border-t sm:border-t-2 pt-0.5 text-center text-[7px] sm:text-[9px] font-extrabold tracking-tight"
        style={{ borderTopColor: s.deckSteel, color: s.text }}
      >
        {platform.vehiclePlate ??
          (platform.status === 'Maintenance'
            ? 'MAINT'
            : isAtGroundBay
            ? 'GROUND BAY'
            : 'OPEN BAY')}
      </div>
    </button>
  );
};
