import React, { useEffect, useRef, useState } from 'react';
import { Compass } from 'lucide-react';
import { useMobility } from '../context/MobilityContext';
import { ParkingPlatform, STATUS_COLORS } from './ParkingPlatform';

export const RotaryCarousel: React.FC = () => {
  const {
    platforms,
    selectedPlatformId,
    setSelectedPlatformId,
    groundBayPlatformId,
    carouselAngleDeg,
    rotationDirection,
    retrievalState,
    prefs,
  } = useMobility();

  // Smooth 60fps angular interpolation along the true vertical Ferris-loop perimeter
  const [renderAngle, setRenderAngle] = useState<number>(carouselAngleDeg);
  const renderAngleRef = useRef<number>(carouselAngleDeg);

  useEffect(() => {
    if (prefs.reducedMotion) {
      renderAngleRef.current = carouselAngleDeg;
      setRenderAngle(carouselAngleDeg);
      return;
    }

    let rafId = 0;
    const step = () => {
      const diff = carouselAngleDeg - renderAngleRef.current;
      if (Math.abs(diff) < 0.2) {
        renderAngleRef.current = carouselAngleDeg;
        setRenderAngle(carouselAngleDeg);
        return;
      }
      renderAngleRef.current += diff * 0.16;
      setRenderAngle(renderAngleRef.current);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [carouselAngleDeg, prefs.reducedMotion]);

  const systemBadgeColor =
    rotationDirection === 'CLOCKWISE' || rotationDirection === 'ANTICLOCKWISE'
      ? 'var(--accent-blue)'
      : rotationDirection === 'STOPPED'
      ? 'var(--warning)'
      : '#16A34A';

  return (
    <section
      id="rotary-carousel-stage"
      aria-label="Mechanical Vertical Rotary Stack Parking Carousel"
      className="flex h-full flex-col justify-between rounded-2xl border p-4 shadow-sm"
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
    >
      {/* Top Carousel Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold tracking-wider text-white"
            style={{ backgroundColor: 'var(--navy-deep)' }}
          >
            VERTICAL ROTARY CAROUSEL · P01–P12
          </span>
          <span
            id="rotary-system-status"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-white"
            style={{ backgroundColor: systemBadgeColor }}
          >
            <Compass className="h-3.5 w-3.5" />
            {retrievalState.active
              ? `Indexing ${retrievalState.platformId}`
              : rotationDirection === 'CLOCKWISE'
              ? 'Rotating Clockwise'
              : rotationDirection === 'ANTICLOCKWISE'
              ? 'Rotating Anticlockwise'
              : rotationDirection === 'STOPPED'
              ? 'Stopped'
              : 'Carousel Online'}
          </span>
        </div>

        <div className="text-xs font-extrabold" style={{ color: 'var(--text-secondary)' }}>
          Ground Bay:{' '}
          <strong id="rotary-ground-bay-badge" style={{ color: '#15803D' }}>
            {groundBayPlatformId}
          </strong>
        </div>
      </div>

      {/* Interactive Mechanical Ferris-Loop Stage */}
      <div
        className="relative mx-auto mt-3 w-full max-w-[600px] aspect-[10/10.5] overflow-hidden rounded-2xl border-2"
        style={{ backgroundColor: '#0B1220', borderColor: '#334155' }}
      >
        {/* SVG Structural Frames, Oval Track, Sprockets & Rotating Connecting Arms */}
        <svg viewBox="0 0 540 567" className="h-full w-full" aria-hidden="true">
          <defs>
            <pattern id="industrialGrid" width="27" height="27" patternUnits="userSpaceOnUse">
              <path d="M 27 0 L 0 0 0 27" fill="none" stroke="#17233B" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="540" height="567" fill="url(#industrialGrid)" />

          {/* Top Structural Crossbeam Truss & Drive Motor */}
          <rect x="64" y="16" width="412" height="12" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <rect x="196" y="3" width="148" height="14" rx="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
          <text x="270" y="13" textAnchor="middle" fill="#93C5FD" fontSize="8" fontWeight="800">
            TOP TRUSS & DRIVE MOTOR
          </text>

          {/* Left & Right Heavy Vertical Structural Steel Towers */}
          <g stroke="#475569" strokeWidth="2.5" fill="#17233B">
            <rect x="46" y="28" width="16" height="508" rx="2" />
            <rect x="478" y="28" width="16" height="508" rx="2" />
            {/* Steel diagonal cross-bracing */}
            <path
              d="M46 80 L62 135 M62 135 L46 190 M46 245 L62 300 M62 300 L46 355 M46 410 L62 465"
              stroke="#334155"
              strokeWidth="1.6"
            />
            <path
              d="M494 80 L478 135 M478 135 L494 190 M494 245 L478 300 M478 300 L494 355 M494 410 L478 465"
              stroke="#334155"
              strokeWidth="1.6"
            />
            {/* Steel anchor base plates */}
            <rect x="34" y="534" width="40" height="8" rx="2" fill="#334155" />
            <rect x="466" y="534" width="40" height="8" rx="2" fill="#334155" />
          </g>

          {/* Ground-Level Entry / Vehicle Retrieval Bay Pit */}
          <rect x="40" y="542" width="460" height="16" rx="3" fill="#1E293B" stroke="#475569" strokeWidth="1.5" />
          <rect
            x="162"
            y="495"
            width="216"
            height="58"
            rx="10"
            fill="rgba(22, 163, 74, 0.14)"
            stroke="#22C55E"
            strokeWidth="2"
            strokeDasharray="6 3"
          />
          <text x="270" y="556" textAnchor="middle" fill="#86EFAC" fontSize="9.5" fontWeight="800">
            GROUND VEHICLE RETRIEVAL POSITION ({groundBayPlatformId})
          </text>

          {/* Main Continuous Oval Steel Track & Drive Chain */}
          <ellipse cx="270" cy="285" rx="182" ry="198" fill="none" stroke="#1E293B" strokeWidth="16" />
          <ellipse
            cx="270"
            cy="285"
            rx="182"
            ry="198"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeDasharray="10 6"
          />

          {/* Top & Bottom Geared Sprocket Drums */}
          <circle cx="270" cy="128" r="24" fill="#17233B" stroke="#475569" strokeWidth="2.5" />
          <circle cx="270" cy="442" r="24" fill="#17233B" stroke="#475569" strokeWidth="2.5" />

          {/* Vertical Structural Axle Column */}
          <line x1="270" y1="128" x2="270" y2="442" stroke="#334155" strokeWidth="7" />

          {/* Mechanical Connecting Arms radiating from Central Axle directly to EVERY moving Platform Pin! */}
          {platforms.map((p, idx) => {
            const rad = ((90 + idx * 30 + renderAngle) * Math.PI) / 180;
            const pinX = 270 + 182 * Math.cos(rad);
            const pinY = 285 + 198 * Math.sin(rad);
            const isTarget = selectedPlatformId === p.id || retrievalState.platformId === p.id;
            return (
              <g key={p.id}>
                <line
                  x1="270"
                  y1="285"
                  x2={pinX}
                  y2={pinY}
                  stroke={isTarget ? '#38BDF8' : '#334155'}
                  strokeWidth={isTarget ? '2.6' : '1.8'}
                />
                <circle cx={pinX} cy={pinY} r="4.5" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.5" />
              </g>
            );
          })}

          {/* Central Mechanical Hub + Geared Rotor */}
          <g transform={`translate(270, 285) rotate(${renderAngle})`}>
            <circle cx="0" cy="0" r="46" fill="#0F172A" stroke="#38BDF8" strokeWidth="3" />
            <circle cx="0" cy="0" r="34" fill="none" stroke="#22C55E" strokeWidth="2" strokeDasharray="8 5" />
            <line x1="-32" y1="0" x2="32" y2="0" stroke="#64748B" strokeWidth="3" />
            <line x1="0" y1="-32" x2="0" y2="32" stroke="#64748B" strokeWidth="3" />
          </g>

          {/* Center Axle Digital Degree Readout */}
          <circle cx="270" cy="285" r="26" fill="#111A2E" stroke="#93C5FD" strokeWidth="2" />
          <text x="270" y="281" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
            {((Math.round(renderAngle) % 360) + 360) % 360}°
          </text>
          <text x="270" y="294" textAnchor="middle" fill="#86EFAC" fontSize="7.5" fontWeight="800">
            AXLE
          </text>

          {/* Direction of Rotation Indicators (CW / CCW Arcs) */}
          <path
            d="M 205 262 A 70 70 0 0 1 255 218"
            fill="none"
            stroke={rotationDirection === 'CLOCKWISE' ? '#38BDF8' : '#334155'}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <text x="200" y="220" fill={rotationDirection === 'CLOCKWISE' ? '#38BDF8' : '#64748B'} fontSize="9" fontWeight="800">
            ↻ CW
          </text>

          <path
            d="M 335 262 A 70 70 0 0 0 285 218"
            fill="none"
            stroke={rotationDirection === 'ANTICLOCKWISE' ? '#38BDF8' : '#334155'}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <text x="310" y="220" fill={rotationDirection === 'ANTICLOCKWISE' ? '#38BDF8' : '#64748B'} fontSize="9" fontWeight="800">
            ↺ CCW
          </text>
        </svg>

        {/* 12 Suspended Upright Gondolas with Visible Cars Around Track */}
        {platforms.map((platform, idx) => {
          const angleRad = ((90 + idx * 30 + renderAngle) * Math.PI) / 180;
          const xPct = 50 + (182 / 540) * 100 * Math.cos(angleRad);
          const yPct = (285 / 567) * 100 + (198 / 567) * 100 * Math.sin(angleRad);
          return (
            <ParkingPlatform
              key={platform.id}
              platform={platform}
              xPct={xPct}
              yPct={yPct}
              isSelected={selectedPlatformId === platform.id}
              isAtGroundBay={groundBayPlatformId === platform.id}
              isRetrievingTarget={retrievalState.platformId === platform.id}
              onSelect={(id) => setSelectedPlatformId(id)}
            />
          );
        })}
      </div>

      {/* Accessible Quick Platform Chips (P01-P12) */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5" aria-label="Select Platform P01 to P12">
        {platforms.map((p) => {
          const c = STATUS_COLORS[p.status];
          const active = selectedPlatformId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPlatformId(p.id)}
              className="min-h-[34px] rounded-lg border px-2 text-[11px] font-extrabold cursor-pointer"
              style={{
                backgroundColor: active ? '#0B1220' : c.bg,
                borderColor: active ? '#2563EB' : c.border,
                color: active ? '#FFFFFF' : c.text,
              }}
            >
              {p.id}
            </button>
          );
        })}
      </div>
    </section>
  );
};
