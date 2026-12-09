// SpeedTape.tsx
//
// Airbus-style vertical speed tape, simplified for low-speed use (boats).
// Adapted from the FlyByWire A32NX PFD airspeed indicator:
//   https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/systems/instruments/src/PFD/SpeedIndicator.tsx
// Original: Copyright (c) 2021-2025 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0

"use client";
import React from "react";

const C = {
  white: "#ffffff",
  grey: "#787878",
  red: "#ff0000",
  yellow: "#ffff00",
};

const MM = 3.7795; // style.scss mm -> SVG units
const STROKE = 0.16 * MM;
const OUTLINE = 0.09 * MM;

/** Y of the fixed yellow reference line (original PFD coordinates). */
const REF_Y = 80.818;
/** Visible tape window. */
const WINDOW = { x: 1.9058, y: 38.086, w: 27.548, h: 85.473 };
/** SVG units from the reference line to the top/bottom of the window. */
const HALF_SPAN = 42;
/** Region of the original PFD this component shows. */
const VIEW = { x: 0, y: 34, w: 30, h: 93 };

export interface SpeedTapeProps {
  /** Speed (kt). null, undefined or NaN = no data: grey tape with a flashing red SPD flag. */
  speed: number | null | undefined;
  /**
   * Optional speed trend: predicted change over the next 10 s (kt).
   * Omit to hide the arrow. See `useSpeedTrend` if you only have raw speed.
   */
  speedTrend?: number | null;
  /** Knots visible above and below the reference line. Smaller = more zoomed in. Default 10. */
  range?: number;
  /** Knots between tick marks. Default 1. */
  tickStep?: number;
  /** Knots between numeric labels. Default 2. */
  labelStep?: number;
  /** Bottom of the scale; nothing is drawn below it. Default 0. */
  minSpeed?: number;
  /** Top of the scale. Default 99. */
  maxSpeed?: number;
  /** Rendered height in px; width follows the aspect ratio. Default 420. */
  height?: number;
  /** Background colour. Pass "transparent" to drop it. */
  background?: string;
  fontFamily?: string;
  label?: string;
  className?: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Flashes at 1 Hz for `durationS` seconds after becoming visible, then stays on. */
function useFlash(visible: boolean, durationS = 9): boolean {
  const [on, setOn] = React.useState(true);
  React.useEffect(() => {
    if (!visible) return;
    setOn(true);
    let ticks = 0;
    const id = setInterval(() => {
      ticks += 1;
      if (ticks >= durationS * 2) {
        setOn(true);
        clearInterval(id);
      } else {
        setOn((v) => !v);
      }
    }, 500);
    return () => clearInterval(id);
  }, [visible, durationS]);
  return visible && on;
}

/** Output moves toward target at most `rate` units/s. */
function useRateLimited(target: number, rate: number): number {
  const safeTarget = Number.isFinite(target) ? target : 0;
  const outRef = React.useRef(0);
  const [out, setOut] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      const step = rate * dt;
      const next = outRef.current + clamp(safeTarget - outRef.current, -step, step);
      outRef.current = next;
      setOut(next);
      if (next !== safeTarget) raf = requestAnimationFrame(tick);
    };
    if (outRef.current !== safeTarget) raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [safeTarget, rate]);
  return out;
}

/**
 * Estimates the speed trend (change over the next 10 s, kt) from raw speed
 * using a low-pass-filtered derivative. `tau` = filter time constant (s);
 * raise it if your speed source is noisy.
 */
export function useSpeedTrend(speed: number | null | undefined, tau = 1.0): number {
  const state = React.useRef<{ t: number; v: number; accel: number } | null>(null);
  const [trend, setTrend] = React.useState(0);
  // Runs after every render (every telemetry update) so the trend decays when speed holds steady.
  React.useEffect(() => {
    if (typeof speed !== "number" || !Number.isFinite(speed)) {
      state.current = null;
      setTrend(0);
      return;
    }
    const t = performance.now() / 1000;
    const s = state.current;
    if (!s) {
      state.current = { t, v: speed, accel: 0 };
      return;
    }
    const dt = t - s.t;
    if (dt < 0.02) return;
    const raw = (speed - s.v) / dt;
    const accel = s.accel + (dt / (tau + dt)) * (raw - s.accel);
    state.current = { t, v: speed, accel };
    const next = accel * 10;
    setTrend((prev) => (Math.abs(prev - next) > 1e-3 ? next : prev));
  });
  return trend;
}

export function SpeedTape({
  speed,
  speedTrend,
  range = 5,
  tickStep = 0.5,
  labelStep = 1,
  minSpeed = 0,
  maxSpeed = 40,
  height = 290,
  fontFamily = "Arial",
  label,
  className,
}: SpeedTapeProps) {
  const clipId = "spdtape" + React.useId().replace(/:/g, "");
  const width = (height * VIEW.w) / VIEW.h;

  const noData = typeof speed !== "number" || !Number.isFinite(speed);
  const spd = noData ? minSpeed : clamp(speed, minSpeed, maxSpeed);
  const flagOn = useFlash(noData);

  /** SVG units per knot. */
  const u = HALF_SPAN / range;
  /** Y position of a speed value on the tape. */
  const y = (v: number) => REF_Y + (spd - v) * u;

  // Right-hand outline stops at minSpeed (nothing drawn below the bottom of the scale).
  const bottomGap = WINDOW.y + WINDOW.h - REF_Y; // ~42.7
  const outlineLen = noData ? WINDOW.h : 42.9 + Math.min((spd - minSpeed) * u, bottomGap);
  const showLowerOutline = noData || (spd - minSpeed) * u > bottomGap - 0.5;

  // Ticks: integer multiples of tickStep within the visible window (+ margin).
  const ticks: number[] = [];
  if (!noData) {
    const lo = Math.max(Math.ceil((spd - range - 1) / tickStep), Math.ceil(minSpeed / tickStep));
    const hi = Math.min(Math.floor((spd + range + 1) / tickStep), Math.floor(maxSpeed / tickStep));
    for (let i = lo; i <= hi; i++) ticks.push(+(i * tickStep).toFixed(6));
  }
  const isLabel = (v: number) => Math.abs(v / labelStep - Math.round(v / labelStep)) < 1e-6;
  const decimals = Math.max(0, -Math.floor(Math.log10(labelStep) + 1e-9));

  // Trend arrow: thresholds and rate limit scale with zoom (original: 2/1 kt and 12 kt/s at ±42 kt).
  const zoom = range / HALF_SPAN;
  const trendValid = typeof speedTrend === "number" && Number.isFinite(speedTrend);
  const trend = useRateLimited(trendValid ? (speedTrend as number) : 0, 12 * zoom);
  const latch = React.useRef(false);
  const absTrend = trendValid ? Math.abs(speedTrend as number) : 0;
  if (absTrend > 2 * zoom) latch.current = true;
  else if (absTrend < 1 * zoom) latch.current = false;
  const showTrend = !noData && trendValid && latch.current;
  const tipY = REF_Y - trend * u;
  const head =
    trend > 0
      ? `M15.455 ${tipY} l -1.2531 2.4607 M15.455 ${tipY} l 1.2531 2.4607`
      : `M15.455 ${tipY} l 1.2531 -2.4607 M15.455 ${tipY} l -1.2531 -2.4607`;

  const lineColor = noData ? C.red : C.white;

  return (
    <div className={className} style={{ display: "inline-block", lineHeight: 0 }}>
      <svg
        width={width}
        height={height}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        role="img"
        aria-label={label ?? (noData ? "Speed: no data" : `Speed ${spd.toFixed(1)} knots`)}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={WINDOW.x} y={WINDOW.y} width={WINDOW.w} height={WINDOW.h} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <path d="m1.9058 123.56v-85.473h17.125v85.473z" fill={C.grey} />
          <path d={`m19.031 38.086v${outlineLen}`} stroke={lineColor} strokeWidth={STROKE} fill="none" />

          {ticks.map((v) => (
            <g key={v}>
              <path d={`M19.031 ${y(v)}h-2.8206`} stroke={C.white} strokeWidth={STROKE} />
              {isLabel(v) && (
                <text
                  x={8.0348943}
                  y={y(v) + 2.1187}
                  fill={C.white}
                  fontSize={6}
                  textAnchor="middle"
                  fontFamily={fontFamily}
                >
                  {v.toFixed(decimals)}
                </text>
              )}
            </g>
          ))}

          {showTrend && (
            <g stroke={C.yellow} strokeWidth={STROKE} fill="none">
              <path d={`M15.455 ${REF_Y}V${tipY}`} />
              <path d={head} />
            </g>
          )}
        </g>

        <path d="m1.9058 38.086h21.859" stroke={lineColor} strokeWidth={STROKE} />
        {showLowerOutline && <path d="m1.9058 123.56h21.859" stroke={lineColor} strokeWidth={STROKE} />}

        {noData ? (
          flagOn && (
            <text x={17.756115} y={83.386398} fill={C.red} fontSize={7} textAnchor="end" fontFamily={fontFamily}>
              SPD
            </text>
          )
        ) : (
          <>
            <path
              d="m13.994 80.46v0.7257h6.5478l3.1228 1.1491v-3.0238l-3.1228 1.1491z"
              fill={"black"}
              strokeWidth={OUTLINE}
            />
            <path d="m0.092604 81.185v-0.7257h2.0147v0.7257z" fill={"black"} strokeWidth={OUTLINE} />
          </>
        )}
      </svg>
    </div>
  );
}

export default SpeedTape;