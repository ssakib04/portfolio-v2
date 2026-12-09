import { useMemo } from "react";

import { projectLattice, pulseSegment } from "./lattice-projection";

/**
 * A still rendering of the Lattice Core for phones, constrained devices and
 * WebGL failures. Drawn from the same lattice data as the 3D scene.
 */
export function LatticePoster() {
  const { back, front, pulses, nodes } = useMemo(() => projectLattice("lite"), []);

  return (
    <div className="absolute top-[37%] left-1/2 aspect-square w-[min(94vw,60svh)] -translate-1/2 animate-stage-in wide:top-1/2 wide:left-[70%] wide:w-[min(81svh,53vw)]">
      <svg viewBox="-2.5 -2.5 5 5" className="size-full overflow-visible">
        <defs>
          <radialGradient id="lattice-core-fill" cx="0.4" cy="0.36" r="0.75">
            <stop offset="0" stopColor="#2c323d" />
            <stop offset="0.45" stopColor="#151820" />
            <stop offset="1" stopColor="#08090c" />
          </radialGradient>
          <radialGradient id="lattice-core-spec">
            <stop offset="0" stopColor="#f4f6fa" stopOpacity="0.95" />
            <stop offset="0.35" stopColor="#dde1e8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#dde1e8" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="lattice-core-rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.55" stopColor="#829dff" stopOpacity="0" />
            <stop offset="1" stopColor="#829dff" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        <g stroke="#dde1e8" fill="none">
          {back.map((l, i) => (
            <line key={i} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} strokeOpacity={l.opacity} vectorEffect="non-scaling-stroke" />
          ))}
        </g>

        <circle r="1.12" fill="url(#lattice-core-fill)" />
        <ellipse cx="-0.36" cy="-0.5" rx="0.34" ry="0.15" transform="rotate(-28 -0.36 -0.5)" fill="url(#lattice-core-spec)" />
        <path d="M -0.78 0.62 A 1 1 0 0 0 0.62 0.78" fill="none" stroke="#dde1e8" strokeOpacity="0.14" strokeWidth="0.03" strokeLinecap="round" />
        <circle r="1.12" fill="none" stroke="url(#lattice-core-rim)" strokeWidth="0.012" />

        <g stroke="#dde1e8" fill="none">
          {front.map((l, i) => (
            <line key={i} x1={l.a.x} y1={l.a.y} x2={l.b.x} y2={l.b.y} strokeOpacity={l.opacity} vectorEffect="non-scaling-stroke" />
          ))}
        </g>

        <g stroke="#829dff" fill="none" strokeLinecap="round">
          {pulses.map((l, i) => {
            const { from, to } = pulseSegment(l);
            return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />;
          })}
        </g>

        <g fill="#dde1e8">
          {nodes.map((n, i) => (
            <circle key={i} cx={n.x} cy={n.y} r="0.012" fillOpacity={n.opacity} />
          ))}
        </g>
      </svg>
    </div>
  );
}
