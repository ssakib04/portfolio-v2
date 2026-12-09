/**
 * Deterministic construction of the Lattice Core's web.
 *
 * Nodes sit on concentric shells using a Fibonacci distribution (even, structured
 * spacing rather than random scatter). Each node links to its nearest neighbours
 * on the same shell; alternate nodes send a spoke to the next shell outward.
 * Shared by the WebGL scene and the static SVG poster so both depict one object.
 */

export type LatticeDetail = "full" | "lite";

export type Lattice = {
  /** xyz per node */
  nodes: Float32Array;
  /** shell index per node, normalised 0 (inner) → 1 (outer) */
  nodeShell: Float32Array;
  /** stable pseudo-random 0 → 1 per node */
  nodeSeed: Float32Array;
  /** node index pairs */
  edges: Array<[number, number]>;
  /** stable pseudo-random 0 → 1 per edge */
  edgeSeed: Float32Array;
  /** 1 if the edge carries a signal pulse */
  edgePulse: Float32Array;
};

export const SHELL_RADII = [1.5, 1.92, 2.35] as const;
export const OUTER_RADIUS = SHELL_RADII[SHELL_RADII.length - 1];

/** Resting orientation (radians), shared by the 3D scene and the static poster. */
export const LATTICE_POSE = { x: 0.16, y: -0.4 } as const;

const SHELL_COUNTS: Record<LatticeDetail, readonly number[]> = {
  full: [40, 60, 80],
  lite: [30, 44, 58],
};

const NEIGHBOURS = 3;
const PULSE_RATIO = 0.07;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildLattice(detail: LatticeDetail = "full"): Lattice {
  const random = mulberry32(0x5ad3a9);
  const counts = SHELL_COUNTS[detail];
  const total = counts.reduce((sum, n) => sum + n, 0);

  const nodes = new Float32Array(total * 3);
  const nodeShell = new Float32Array(total);
  const nodeSeed = new Float32Array(total);
  const shellRanges: Array<[number, number]> = [];

  let index = 0;
  counts.forEach((count, shell) => {
    const radius = SHELL_RADII[shell];
    // Tilt each shell differently so their poles never line up.
    const tilt = 0.55 + shell * 0.7;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const start = index;

    for (let i = 0; i < count; i++) {
      const y = 1 - ((i + 0.5) / count) * 2;
      const ring = Math.sqrt(1 - y * y);
      const theta = GOLDEN_ANGLE * i + shell * 1.3;
      const x = Math.cos(theta) * ring;
      const z = Math.sin(theta) * ring;

      nodes[index * 3] = x * radius;
      nodes[index * 3 + 1] = (y * cosT - z * sinT) * radius;
      nodes[index * 3 + 2] = (y * sinT + z * cosT) * radius;
      nodeShell[index] = shell / (counts.length - 1);
      nodeSeed[index] = random();
      index++;
    }
    shellRanges.push([start, index]);
  });

  const distanceSq = (a: number, b: number) => {
    const dx = nodes[a * 3] - nodes[b * 3];
    const dy = nodes[a * 3 + 1] - nodes[b * 3 + 1];
    const dz = nodes[a * 3 + 2] - nodes[b * 3 + 2];
    return dx * dx + dy * dy + dz * dz;
  };

  const nearest = (from: number, [start, end]: [number, number], k: number) => {
    const candidates: Array<[number, number]> = [];
    for (let j = start; j < end; j++) {
      if (j !== from) candidates.push([j, distanceSq(from, j)]);
    }
    candidates.sort((a, b) => a[1] - b[1]);
    return candidates.slice(0, k).map(([j]) => j);
  };

  const seen = new Set<string>();
  const edges: Array<[number, number]> = [];
  const addEdge = (a: number, b: number) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (seen.has(key)) return;
    seen.add(key);
    edges.push([a, b]);
  };

  shellRanges.forEach((range, shell) => {
    for (let i = range[0]; i < range[1]; i++) {
      nearest(i, range, NEIGHBOURS).forEach((j) => addEdge(i, j));

      const outer = shellRanges[shell + 1];
      if (outer && (i - range[0]) % 2 === 0) {
        addEdge(i, nearest(i, outer, 1)[0]);
      }
    }
  });

  const edgeSeed = new Float32Array(edges.length);
  const edgePulse = new Float32Array(edges.length);
  for (let e = 0; e < edges.length; e++) {
    edgeSeed[e] = random();
    edgePulse[e] = random() < PULSE_RATIO ? 1 : 0;
  }

  return { nodes, nodeShell, nodeSeed, edges, edgeSeed, edgePulse };
}
