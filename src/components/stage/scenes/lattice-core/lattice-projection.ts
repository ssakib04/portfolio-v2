import { buildLattice, LATTICE_POSE, OUTER_RADIUS, type LatticeDetail } from "./lattice-geometry";

/**
 * The Lattice Core flattened to 2D: the same lattice, pose and perspective as
 * the 3D scene, ready to draw as SVG. Pure, so the poster (client) and the
 * share images (server) draw the identical sculpture.
 */

const PERSPECTIVE = 9;
export const round = (n: number) => Math.round(n * 1000) / 1000;

export type Point = { x: number; y: number; z: number };
export type Line = { a: Point; b: Point; z: number; opacity: number; pulse: boolean };

function project(nodes: Float32Array, i: number): Point {
  const x0 = nodes[i * 3];
  const y0 = nodes[i * 3 + 1];
  const z0 = nodes[i * 3 + 2];
  // Same order as the 3D scene: spin (Y) inside tilt (X).
  const cy = Math.cos(LATTICE_POSE.y);
  const sy = Math.sin(LATTICE_POSE.y);
  const x1 = x0 * cy + z0 * sy;
  const z1 = -x0 * sy + z0 * cy;
  const cx = Math.cos(LATTICE_POSE.x);
  const sx = Math.sin(LATTICE_POSE.x);
  const y2 = y0 * cx - z1 * sx;
  const z2 = y0 * sx + z1 * cx;
  const s = PERSPECTIVE / (PERSPECTIVE - z2);
  return { x: round(x1 * s), y: round(-y2 * s), z: z2 };
}

export function projectLattice(detail: LatticeDetail = "lite") {
  const lattice = buildLattice(detail);
  const points = Array.from({ length: lattice.nodeSeed.length }, (_, i) => project(lattice.nodes, i));
  const depth = (z: number) => (z + OUTER_RADIUS) / (2 * OUTER_RADIUS);

  const lines: Line[] = lattice.edges.map(([a, b], e) => {
    const z = (points[a].z + points[b].z) / 2;
    return { a: points[a], b: points[b], z, opacity: round(0.03 + 0.3 * depth(z) ** 2), pulse: lattice.edgePulse[e] > 0 };
  });

  return {
    back: lines.filter((l) => l.z < 0),
    front: lines.filter((l) => l.z >= 0),
    pulses: lines
      .filter((l) => l.pulse && l.z >= 0)
      .sort((a, b) => b.z - a.z)
      .slice(0, 3),
    nodes: points.map((p) => ({ ...p, opacity: round(0.15 + 0.6 * depth(p.z)) })),
  };
}

/** A short highlight segment along a pulse edge. */
export function pulseSegment(l: Line) {
  const at = (t: number) => ({ x: round(l.a.x + (l.b.x - l.a.x) * t), y: round(l.a.y + (l.b.y - l.a.y) * t) });
  return { from: at(0.38), to: at(0.56) };
}

/**
 * The sculpture as a standalone SVG document (for server-rendered share
 * images, where non-scaling strokes and CSS are unavailable).
 */
export function latticeSvgDocument(stroke = 0.011) {
  const { back, front, pulses, nodes } = projectLattice("lite");
  const line = (l: Line) =>
    `<line x1="${l.a.x}" y1="${l.a.y}" x2="${l.b.x}" y2="${l.b.y}" stroke-opacity="${l.opacity}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2.5 -2.5 5 5" width="1000" height="1000">
<defs>
<radialGradient id="f" cx="0.4" cy="0.36" r="0.75"><stop offset="0" stop-color="#2c323d"/><stop offset="0.45" stop-color="#151820"/><stop offset="1" stop-color="#08090c"/></radialGradient>
<radialGradient id="s"><stop offset="0" stop-color="#f4f6fa" stop-opacity="0.95"/><stop offset="0.35" stop-color="#dde1e8" stop-opacity="0.35"/><stop offset="1" stop-color="#dde1e8" stop-opacity="0"/></radialGradient>
<linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0.55" stop-color="#829dff" stop-opacity="0"/><stop offset="1" stop-color="#829dff" stop-opacity="0.55"/></linearGradient>
</defs>
<g stroke="#dde1e8" stroke-width="${stroke}" fill="none">${back.map(line).join("")}</g>
<circle r="1.12" fill="url(#f)"/>
<ellipse cx="-0.36" cy="-0.5" rx="0.34" ry="0.15" transform="rotate(-28 -0.36 -0.5)" fill="url(#s)"/>
<circle r="1.12" fill="none" stroke="url(#r)" stroke-width="0.012"/>
<g stroke="#dde1e8" stroke-width="${stroke}" fill="none">${front.map(line).join("")}</g>
<g stroke="#829dff" stroke-width="${stroke * 2.4}" stroke-linecap="round">${pulses
    .map((l) => {
      const { from, to } = pulseSegment(l);
      return `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"/>`;
    })
    .join("")}</g>
<g fill="#dde1e8">${nodes.map((n) => `<circle cx="${n.x}" cy="${n.y}" r="0.016" fill-opacity="${n.opacity}"/>`).join("")}</g>
</svg>`;
}
