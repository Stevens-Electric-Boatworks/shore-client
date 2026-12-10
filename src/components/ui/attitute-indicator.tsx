// AttitudeIndicator.tsx
//
// Airbus-style attitude indicator, matching SpeedTape.tsx / YawTape.tsx.
// Adapted from the FlyByWire A32NX PFD:
//   https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/systems/instruments/src/PFD/AttitudeIndicatorHorizon.tsx
//   https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/systems/instruments/src/PFD/AttitudeIndicatorFixed.tsx
//   https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/systems/instruments/src/PFD/PFDUtils.tsx
// Original: Copyright (c) 2021-2025 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0
//
// Kept: sky/ground with the A320's non-linear pitch scale, pitch ladder and
// labels, red "excessive pitch" chevrons, horizon line (with heading ticks if
// you pass a heading), fixed roll scale + yellow index, moving roll index with
// sideslip trapezoid, yellow aircraft symbol, and the flashing ATT flag.
// Dropped (aircraft-only): flight director, FPV, sidestick cross, pitch/roll
// protection marks, tailstrike, radio altitude, rising ground.

"use client";
import React from "react";

const C = {
  white: "#ffffff",
  red: "#ff0000",
  yellow: "#ffff00",
  sky: "#0698ff",
  earth: "#9c480c",
  black: "#040404",
};

const MM = 3.7795; // style.scss mm -> SVG units
const SW = {
  small: 0.1 * MM,
  normal: 0.16 * MM,
  normalOutline: 0.10 * MM,
};

/** Centre of rotation (original PFD coordinates). */
const CX = 68.814;
const CY = 80.73;
/** Region of the original PFD this component shows. */
const VIEW = { x: 30, y: 33.5, w: 78, h: 90 };

/** The "barrel" window the sphere is visible through (hole in the PFD's Mask1). */
const BARREL =
  "m32.138 101.25c7.4164 13.363 21.492 21.652 36.768 21.652 15.277 0 29.352-8.2886 36.768-21.652v-40.859c-7.4164-13.363-21.492-21.652-36.768-21.652-15.277 0-29.352 8.2886-36.768 21.652z";

/** A320 pitch scale is non-linear: expanded around the horizon, compressed beyond +-30 deg. */
export function horizonOffsetFromPitch(pitch: number): number {
  if (pitch > -5 && pitch <= 20) return pitch * 1.8;
  if (pitch > 20 && pitch <= 30) return -0.04 * pitch ** 2 + 3.4 * pitch - 16;
  if (pitch > 30) return 20 + pitch;
  if (pitch < -5 && pitch >= -15) return 0.04 * pitch ** 2 + 2.2 * pitch + 1;
  return pitch - 8;
}

/** Above 60 deg of bank the roll index slides down so it stays inside the barrel. */
function verticalOffsetFromRoll(roll: number): number {
  if (Math.abs(roll) > 60) return Math.max(0, 41 - 35.87 / Math.sin((Math.abs(roll) / 180) * Math.PI));
  return 0;
}

// Pitch ladder: [x, y, length] of each rung, from AttitudeIndicatorHorizon.tsx.
// prettier-ignore
const LADDER: [number, number, number][] = [
  [66.406, 85.323, 5], [64.406, 89.823, 9], [66.406, 94.073, 5], [59.406, 97.823, 19],
  [64.406, 103.82, 9], [59.406, 108.82, 19], [55.906, 118.82, 26], [52.906, 138.82, 32],
  [47.906, 168.82, 42], [66.406, 76.323, 5], [64.406, 71.823, 9], [66.406, 67.323, 5],
  [59.406, 62.823, 19], [66.406, 58.323, 5], [64.406, 53.823, 9], [66.406, 49.323, 5],
  [59.406, 44.823, 19], [66.406, 40.573, 5], [64.406, 36.823, 9], [66.406, 33.573, 5],
  [55.906, 30.823, 26], [52.906, 10.823, 32], [47.906, -19.177, 42],
];

// Ladder labels: [x, y, text] (end-anchored).
// prettier-ignore
const LADDER_LABELS: [number, number, string][] = [
  [55.729935, 64.812828, "10"], [88.618317, 64.812714, "10"],
  [54.710766, 46.931034, "20"], [89.564583, 46.930969, "20"],
  [50.867237, 32.910896, "30"], [93.408119, 32.910839, "30"],
  [48.308414, 12.690886, "50"], [96.054962, 12.690853, "50"],
  [43.050652, -17.138285, "80"], [101.48304, -17.138248, "80"],
  [55.781109, 99.81395, "10"], [88.669487, 99.813919, "10"],
  [54.645519, 110.8641, "20"], [89.892426, 110.86408, "20"],
  [51.001217, 120.96314, "30"], [93.280037, 120.96311, "30"],
  [48.220913, 140.69778, "50"], [96.090324, 140.69786, "50"],
  [43.125065, 170.80962, "80"], [101.38947, 170.80959, "80"],
];

// Red chevrons pointing back to the horizon at extreme pitch.
// prettier-ignore
const CHEVRONS = [
  "m68.906 121.82-8.0829 14h2.8868l5.1962-9 5.1962 9h2.8868z",
  "m57.359 163.82 11.547-20 11.547 20h-4.0414l-7.5056-13-7.5056 13z",
  "m71.906 185.32v3.5h15l-18-18-18 18h15v-3.5h-6.5l9.5-9.5 9.5 9.5z",
  "m60.824 13.823h2.8868l5.1962 9 5.1962-9h2.8868l-8.0829 14z",
  "m61.401-13.177h-4.0414l11.547 20 11.547-20h-4.0414l-7.5056 13z",
  "m68.906-26.177-9.5-9.5h6.5v-3.5h-15l18 18 18-18h-15v3.5h6.5z",
];

// Fixed roll scale: arc + ticks at 0/10/20/30/45 deg either side.
// prettier-ignore
const ROLL_SCALE = [
  "m98.645 51.067 2.8492-2.8509",
  "m39.168 51.067-2.8492-2.8509",
  "m90.858 44.839a42.133 42.158 0 0 0-43.904 0",
  "m89.095 43.819 1.8313-3.1738 1.7448 1.0079-1.8313 3.1738",
  "m84.259 41.563 0.90817-2.4967-1.8932-0.68946-0.90818 2.4966",
  "m75.229 39.142 0.46109-2.6165 1.9841 0.35005-0.46109 2.6165",
  "m60.6 39.492-0.46109-2.6165 1.9841-0.35005 0.46109 2.6165",
  "m53.553 41.563-0.90818-2.4967 0.9466-0.34474 0.9466-0.34472 0.90818 2.4966",
  "m46.973 44.827-1.8313-3.1738 1.7448-1.0079 1.8313 3.1738",
];

const WING_R = "m88.55 86.114h2.5184v-4.0317h12.592v-2.5198h-15.11z";
const WING_L = "m34.153 79.563h15.11v6.5516h-2.5184v-4.0317h-12.592z";
const CENTER_SQ = "m67.647 82.083v-2.5198h2.5184v2.5198z";

export interface AttitudeIndicatorProps {
  /** Pitch in degrees, + = nose up. null, undefined or NaN = no data (flashing red ATT flag). */
  pitch: number | null | undefined;
  /** Roll in degrees, + = right bank. null, undefined or NaN = no data. */
  roll: number | null | undefined;
  /** Optional heading (deg). Draws the moving 10-deg ticks along the horizon line, as on the A320. */
  heading?: number | null;
  /**
   * Sideslip for the trapezoid under the roll index, in degrees (+ moves it right). Clamped to +-15. Default 0.
   * The A320 uses lateral acceleration on the ground: pass `-latAccelG * 50` (0.3 g = full deflection).
   */
  sideslip?: number | null;
  /** Rendered width in px; height follows the aspect ratio. Default 290. */
  width?: number;
  fontFamily?: string;
  label?: string;
  className?: string;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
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

export function AttitudeIndicator({
  pitch,
  roll,
  heading,
  sideslip = 0,
  width = 290,
  fontFamily = "Arial",
  label,
  className,
}: AttitudeIndicatorProps) {
  const clipId = "att" + React.useId().replace(/:/g, "");
  const height = (width * VIEW.h) / VIEW.w;

  const noData = !isNum(pitch) || !isNum(roll);
  const flagOn = useFlash(noData);
  const p = isNum(pitch) ? pitch : 0;
  const r = isNum(roll) ? roll : 0;

  const pitchOffset = horizonOffsetFromPitch(p);
  const horizonTickY = clamp(pitchOffset, -31.563, 31.563);
  const rollIndexY = verticalOffsetFromRoll(r);
  const slipX = isNum(sideslip) ? clamp(sideslip, -15, 15) : 0;

  // Heading ticks on the horizon: every 10 deg, 15 units apart.
  const hdgTicks: number[] = [];
  if (isNum(heading)) {
    const base = -((((heading % 10) + 10) % 10) * 15) / 10;
    for (let i = -6; i <= 6; i++) hdgTicks.push(base + i * 15);
  }

  return (
    <div className={className} style={{ display: "inline-block", lineHeight: 0 }}>
      <svg
        width={width}
        height={height}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        role="img"
        aria-label={
          label ?? (noData ? "Attitude: no data" : `Attitude: pitch ${p.toFixed(1)}, roll ${r.toFixed(1)} degrees`)
        }
      >
        <defs>
          <clipPath id={clipId}>
            <path d={BARREL} />
          </clipPath>
        </defs>

        {noData ? (
          flagOn && (
            <text x={75.893127} y={83.136955} fill={C.red} fontSize={7} textAnchor="end" fontWeight={"bold"} fontFamily={fontFamily}>
              ATT
            </text>
          )
        ) : (
          <>
            {/* ============ Moving sphere, clipped to the barrel ============ */}
            <g clipPath={`url(#${clipId})`}>
              <g transform={`rotate(${-r} ${CX} ${CY})`}>
                <g transform={`translate(0 ${pitchOffset})`}>
                  <path d="m23.906 80.823v-160h90v160z" fill={C.sky} />
                  <path d="m113.91 223.82h-90v-143h90z" fill={C.earth} />

                  <g stroke={C.white} strokeWidth={SW.normal}>
                    {LADDER.map(([x, y, len]) => (
                      <path key={`${x},${y}`} d={`M${x} ${y}h${len}`} />
                    ))}
                  </g>

                  <g stroke={C.red} strokeWidth={SW.normal} fill="none">
                    {CHEVRONS.map((d) => (
                      <path key={d} d={d} />
                    ))}
                  </g>

                  <path d="m23.906 80.823h90" stroke={C.black} strokeWidth={SW.normalOutline} />
                  <path d="m23.906 80.823h90" stroke={C.white} strokeWidth={SW.normal} />

                  <g fill={C.white} fontSize={5} textAnchor="end" fontWeight={"bold"} fontFamily={fontFamily}>
                    {LADDER_LABELS.map(([x, y, t]) => (
                      <text key={`${x},${y}`} x={x} y={y}>
                        {t}
                      </text>
                    ))}
                  </g>
                </g>

                {/* Fixed sky cap behind the roll scale: the A320 never shows ladder rungs up here */}
                <path
                  d="m40.952 49.249v-20.562h55.908v20.562z"
                  fill={C.sky}
                  stroke={C.black}
                  strokeWidth={SW.normalOutline}
                />
                <path d="m40.952 49.249v-20.562h55.908v20.562z" fill="none" stroke={C.white} strokeWidth={SW.normal} />

                {/* Roll index + sideslip trapezoid (rolls with the sphere) */}
                <g
                  transform={`translate(0 ${rollIndexY})`}
                  stroke={C.yellow}
                  strokeWidth={SW.normal}
                  strokeLinejoin="round"
                  fill="none"
                >
                  <path d="m66.074 43.983 2.8604-4.2333 2.8604 4.2333z" />
                  <path transform={`translate(${slipX} 0)`} d="m73.974 47.208-1.4983-2.2175h-7.0828l-1.4983 2.2175z" />
                </g>

                {/* Heading ticks along the horizon */}
                {hdgTicks.length > 0 && (
                  <g transform={`translate(0 ${horizonTickY})`} stroke={C.white} strokeWidth={SW.normal}>
                    {hdgTicks.map((dx) => (
                      <path key={dx} d={`M${68.906 + dx} 80.823v1.8`} />
                    ))}
                  </g>
                )}
              </g>
            </g>

            {/* ============ Fixed symbols ============ */}
            <g stroke={C.black} strokeWidth={SW.small} fill="none">
              {ROLL_SCALE.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
            <path
              d="m68.906 38.650-2.5184-3.7000h5.0367l-2.5184 3.7000"
              stroke={C.black}
              strokeWidth={SW.normal}
              strokeLinejoin="round"
              fill="none"
            />

            {/* Aircraft symbol: black outline, then yellow-stroked black-filled shapes */}
            <path d={CENTER_SQ} fill={C.black} />
            <g stroke={C.black} strokeWidth={SW.normalOutline} fill="none">
              <path d={CENTER_SQ} />
              <path d={WING_R} />
              <path d={WING_L} />
            </g>
            <path d={CENTER_SQ} stroke={C.yellow} strokeWidth={SW.normal} fill="none" />
            <g stroke={C.yellow} strokeWidth={SW.normal} fill={C.black}>
              <path d={WING_R} />
              <path d={WING_L} />
            </g>
          </>
        )}
      </svg>
    </div>
  );
}

export default AttitudeIndicator;