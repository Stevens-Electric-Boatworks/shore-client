// From https://www.kelvinui.com/docs/attitude-indicator

"use client";
import React from "react";

/**
 * Attitude indicator (artificial horizon): a circular instrument showing
 * pitch and roll against a sky/ground horizon, with a pitch ladder, roll
 * scale + pointer, the fixed aircraft symbol, and a mono readout. Sky/
 * ground stay flight-standard blue/brown so the instrument reads as an
 * ADI regardless of theme.
 */
export interface AttitudeIndicatorProps {
  /** Pitch in degrees, + = nose up */
  pitch?: number;
  /** Roll in degrees, + = right bank */
  roll?: number;
  /** Optional heading readout (deg) */
  heading?: number;
  size?: number;
  label?: string;
  className?: string;
}

const SKY = "#0596ff";
const GROUND = "#9a4710";

export function AttitudeIndicator({
  pitch = 0,
  roll = 0,
  heading,
  size = 220,
  label,
  className,
}: AttitudeIndicatorProps) {
  const r = size / 2;
  const clipId = React.useId().replace(/:/g, "");
  // Pixels per degree of pitch on the ladder
  const pxPerDeg = size / 45;
  const pitchShift = pitch * pxPerDeg;

  const ladderMarks = [-50, -40, -30, -20, -15, -10, -5, 5, 10, 15, 20, 30, 40, 50];

  return (
    <div className="inline-flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? "Attitude indicator"}>
        <defs>
          <clipPath id={clipId}>
            <circle cx={r} cy={r} r={r - 6} />
          </clipPath>
        </defs>

        {/* Instrument bezel */}
        <circle cx={r} cy={r} r={r - 2} fill="var(--card)" stroke="var(--border)" strokeWidth={2} />

        <g clipPath={`url(#${clipId})`}>
          {/* Rotating sphere: translate for pitch, rotate for roll */}
          <g transform={`rotate(${-roll} ${r} ${r})`}>
            <g transform={`translate(0 ${pitchShift})`}>
              {/* Sky and ground fill a generous area so it never clips out */}
              <rect x={r - size} y={r - size * 2} width={size * 2} height={size * 2} fill={SKY} />
              <rect x={r - size} y={r} width={size * 2} height={size * 2} fill={GROUND} />
              {/* Horizon line */}
              <line x1={r - size} x2={r + size} y1={r} y2={r} stroke="#fff" strokeWidth={2} />

              {/* Pitch ladder */}
              {ladderMarks.map((deg) => {
                const y = r - deg * pxPerDeg;
                const w = deg % 10 === 0 ? 44 : 26;
                return (
                  <g key={deg}>
                    <line x1={r - w / 2} x2={r + w / 2} y1={y} y2={y} stroke="#fff" strokeWidth={1.5} />
                    <text x={r - w / 2 - 6} y={y + 3} textAnchor="end" fontSize={16} fill="#fff" fontFamily="Courier New" fontWeight={"bold"}>
                      {Math.abs(deg)}
                    </text>
                    <text x={r + w / 2 + 6} y={y + 3} textAnchor="start" fontSize={16} fill="#fff" fontFamily="Courier New" fontWeight={"bold"}>
                      {Math.abs(deg)}
                    </text>
                  </g>
                );
              })}
            </g>
          </g>

          {/* Roll scale (fixed arc at top) */}
          <g stroke="var(--foreground)">
            {[-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60].map((deg) => {
              const a = (deg - 90) * (Math.PI / 180);
              const outer = r - 8;
              const len = deg % 30 === 0 ? 10 : 6;
              const x1 = r + outer * Math.cos(a);
              const y1 = r + outer * Math.sin(a);
              const x2 = r + (outer - len) * Math.cos(a);
              const y2 = r + (outer - len) * Math.sin(a);
              return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={deg === 0 ? 2.5 : 1.5} stroke="#0" />;
            })}
          </g>
        </g>

        {/* Roll pointer (triangle at top, rotates with roll) */}
        <g transform={`rotate(${-roll} ${r} ${r})`}>
          <path d={`M${r},${8} l-5,9 l10,0 Z`} fill="var(--warning)" />
        </g>

        {/* Fixed aircraft symbol */}
        <g stroke="var(--warning)" strokeWidth={3} fill="none" strokeLinecap="round">
          <line x1={r - 40} y1={r} x2={r - 14} y2={r} />
          <line x1={r + 14} y1={r} x2={r + 40} y2={r} />
          <path d={`M${r - 14},${r} l7,7 l7,-7`} strokeWidth={3} />
        </g>
        <circle cx={r} cy={r} r={2.5} fill="var(--warning)" />

        {/* Outer ring */}
        <circle cx={r} cy={r} r={r - 2} fill="none" stroke="var(--border)" strokeWidth={2} />
      </svg>
    </div>
  );
}

export default AttitudeIndicator;
