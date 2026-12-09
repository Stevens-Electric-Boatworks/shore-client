// YawTape.tsx
//
// Airbus-style horizontal heading (yaw) tape, matching SpeedTape.tsx.
// Adapted from the FlyByWire A32NX PFD heading tape:
//   https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/systems/instruments/src/PFD/HeadingIndicator.tsx
//   https://github.com/flybywiresim/aircraft/blob/master/fbw-a32nx/src/systems/instruments/src/PFD/HorizontalTape.tsx
// Original: Copyright (c) 2021-2025 FlyByWire Simulations
// SPDX-License-Identifier: GPL-3.0

"use client";
import React from "react";

const C = {
  white: "#ffffff",
  grey: "#787878",
  red: "#ff0000",
};

const MM = 3.7795; // style.scss mm -> SVG units
const STROKE = 0.16 * MM;

/** X of the fixed reference line (original PFD coordinates). */
const REF_X = 68.913;
/** Visible tape window. */
const WINDOW = { x: 32.138, y: 145.34, w: 73.536, h: 10.382 };
/** SVG units from the reference line to the left/right edge of the window. */
const HALF_SPAN = 36.27; // Airbus: 24 deg * (7.555 / 5)
/** Region of the original PFD this component shows. */
const VIEW = { x: 31, y: 138.5, w: 76, h: 18.5 };

/** Tick lengths and label baseline from HorizontalTape.tsx. */
const TICK_TOP = 145.34;
const TICK_MAJOR = 4;
const TICK_MINOR = 4 * 0.42;
const LABEL_Y = 154.64206;
const LABEL_DX = 0.066; // label x is offset slightly from its tick in the original

export interface YawTapeProps {
  /** Heading / yaw in degrees. Any range is fine (e.g. -180..180 or 0..360); it wraps at 360.
   *  null, undefined or NaN = no data: grey tape with a flashing red HDG flag. */
  heading: number | null | undefined;
  /** Degrees visible either side of the pointer. Smaller = more zoomed in. Default 24 (Airbus). */
  range?: number;
  /** Degrees between tick marks. Default 5. */
  tickStep?: number;
  /** Degrees between numeric labels. Default 10. */
  labelStep?: number;
  /**
   * "airbus": labels are heading / 10 (0, 1, 2 ... 35), multiples of 30 drawn larger.
   * "degrees": full degrees (000, 010 ... 350).
   * Default "airbus".
   */
  labelStyle?: "airbus" | "degrees";
  /** Pointer colour. Default black (matching your SpeedTape). Airbus uses #ffff00. */
  pointerColor?: string;
  /** Rendered width in px; height follows the aspect ratio. Default 300. */
  width?: number;
  fontFamily?: string;
  label?: string;
  className?: string;
}

const wrap360 = (v: number) => ((v % 360) + 360) % 360;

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

export function YawTape({
  heading,
  range = 24,
  tickStep = 5,
  labelStep = 10,
  labelStyle = "airbus",
  pointerColor = "black",
  width = 300,
  fontFamily = "Arial",
  label,
  className,
}: YawTapeProps) {
  const clipId = "yawtape" + React.useId().replace(/:/g, "");
  const height = (width * VIEW.h) / VIEW.w;

  const noData = typeof heading !== "number" || !Number.isFinite(heading);
  const hdg = noData ? 0 : wrap360(heading);
  const flagOn = useFlash(noData);

  /** SVG units per degree. */
  const u = HALF_SPAN / range;
  /** X position of a heading value (unwrapped, relative to hdg) on the tape. */
  const x = (v: number) => REF_X + (v - hdg) * u;

  // Ticks: multiples of tickStep within the window (+ margin), unwrapped so they
  // scroll smoothly through 360/0; labels use the wrapped value.
  const ticks: number[] = [];
  if (!noData) {
    const margin = range + tickStep;
    const lo = Math.ceil((hdg - margin) / tickStep);
    const hi = Math.floor((hdg + margin) / tickStep);
    for (let i = lo; i <= hi; i++) ticks.push(+(i * tickStep).toFixed(6));
  }
  const isMultiple = (v: number, step: number) => Math.abs(v / step - Math.round(v / step)) < 1e-6;

  const labelFor = (v: number) => {
    const w = +wrap360(v).toFixed(6) % 360;
    if (labelStyle === "degrees") return Math.round(w).toString().padStart(3, "0");
    const t = w / 10;
    return Number.isInteger(t) ? t.toFixed(0) : t.toFixed(1);
  };
  // Airbus draws multiples of 30 deg in the bigger font.
  const labelSize = (v: number) => (labelStyle === "degrees" || isMultiple(wrap360(v), 30) ? 6 : 4.5);

  const lineColor = noData ? C.red : C.white;

  return (
    <div className={className} style={{ display: "inline-block", lineHeight: 0 }}>
      <svg
        width={width}
        height={height}
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        role="img"
        aria-label={label ?? (noData ? "Heading: no data" : `Heading ${Math.round(hdg)} degrees`)}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={WINDOW.x} y={WINDOW.y} width={WINDOW.w} height={WINDOW.h} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <path d="m32.138 145.34h73.536v10.382h-73.536z" fill={C.grey} />

          {ticks.map((v) => {
            const major = isMultiple(v, 10);
            return (
              <g key={v}>
                <path
                  d={`M${x(v)} ${TICK_TOP}v${major ? TICK_MAJOR : TICK_MINOR}`}
                  stroke={C.white}
                  strokeWidth={STROKE}
                />
                {isMultiple(v, labelStep) && (
                  <text
                    x={x(v) + LABEL_DX}
                    y={LABEL_Y}
                    fill={C.white}
                    fontSize={labelSize(v)}
                    textAnchor="middle"
                    fontFamily={fontFamily}
                  >
                    {labelFor(v)}
                  </text>
                )}
              </g>
            );
          })}
        </g>

        {/* Outline: top edge plus both sides, open at the bottom (as on the A320) */}
        <path d="m32.138 156.23v-10.886h73.536v10.886" stroke={lineColor} strokeWidth={STROKE} fill="none" />

        {noData ? (
          flagOn && (
            <text x={75.926208} y={151.95506} fill={C.red} fontSize={7} textAnchor="end" fontFamily={fontFamily}>
              HDG
            </text>
          )
        ) : (
          /* Fixed reference pointer: vertical bar sticking up out of the tape */
          <path d="m69.61 147.31h-1.5119v-8.0635h1.5119z" fill={pointerColor} />
        )}
      </svg>
    </div>
  );
}

export default YawTape;