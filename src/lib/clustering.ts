/**
 * Small, dependency-free clustering for the lab playgrounds. Points live in a
 * unit square (0–1 on both axes). Deterministic given a seeded random source.
 */

export type Pt = { x: number; y: number };

/** mulberry32: a tiny seeded PRNG. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(random: () => number) {
  const u = Math.max(random(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

const clamp01 = (v: number) => Math.min(0.98, Math.max(0.02, v));

/** Synthetic data: a few Gaussian blobs of varying spread, plus light noise. */
export function syntheticBlobs(count: number, random: () => number, { blobs = 3 + Math.floor(random() * 3), noise = 0.06 } = {}) {
  const centres = Array.from({ length: blobs }, () => ({
    x: 0.15 + random() * 0.7,
    y: 0.15 + random() * 0.7,
    spread: 0.035 + random() * 0.05,
  }));
  return Array.from({ length: count }, (): Pt => {
    if (random() < noise) return { x: clamp01(random()), y: clamp01(random()) };
    const c = centres[Math.floor(random() * centres.length)];
    return { x: clamp01(c.x + gaussian(random) * c.spread), y: clamp01(c.y + gaussian(random) * c.spread * 0.9) };
  });
}

const dist2 = (a: Pt, b: Pt) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/* ── K-means (Lloyd's algorithm, k-means++ seeding) ───────────────────── */

export function kmeansPlusPlus(points: Pt[], k: number, random: () => number): Pt[] {
  if (!points.length) return [];
  const centroids: Pt[] = [{ ...points[Math.floor(random() * points.length)] }];
  while (centroids.length < Math.min(k, points.length)) {
    const weights = points.map((p) => Math.min(...centroids.map((c) => dist2(p, c))));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let pick = random() * total;
    let index = 0;
    while (index < weights.length - 1 && pick > weights[index]) pick -= weights[index++];
    centroids.push({ ...points[index] });
  }
  return centroids;
}

export function assign(points: Pt[], centroids: Pt[]) {
  return points.map((p) => {
    let best = 0;
    let bestD = Infinity;
    centroids.forEach((c, i) => {
      const d = dist2(p, c);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  });
}

/** One Lloyd iteration: assign, then move each centroid to its members' mean. */
export function kmeansStep(points: Pt[], centroids: Pt[]) {
  const labels = assign(points, centroids);
  const sums = centroids.map(() => ({ x: 0, y: 0, n: 0 }));
  points.forEach((p, i) => {
    const s = sums[labels[i]];
    s.x += p.x;
    s.y += p.y;
    s.n += 1;
  });
  const next = centroids.map((c, i) => (sums[i].n ? { x: sums[i].x / sums[i].n, y: sums[i].y / sums[i].n } : { ...c }));
  const moved = next.reduce((m, c, i) => Math.max(m, Math.sqrt(dist2(c, centroids[i]))), 0);
  const inertia = points.reduce((sum, p, i) => sum + dist2(p, next[labels[i]]), 0);
  return { centroids: next, labels: assign(points, next), moved, inertia, sizes: sums.map((s) => s.n) };
}

/* ── Density clustering (DBSCAN, simplified) ──────────────────────────── */

export const NOISE = -1;

/**
 * Classic DBSCAN: a point with at least `minPoints` neighbours within `eps`
 * is a core point; clusters grow through chains of core points. Points
 * reachable from no core are noise. No cluster count is chosen in advance.
 */
export function dbscan(points: Pt[], eps: number, minPoints: number) {
  const eps2 = eps * eps;
  const labels = new Array<number>(points.length).fill(-2); // -2 unvisited
  const neighbours = (i: number) => {
    const out: number[] = [];
    for (let j = 0; j < points.length; j++) if (dist2(points[i], points[j]) <= eps2) out.push(j);
    return out;
  };
  const core = new Array<boolean>(points.length).fill(false);
  let cluster = 0;
  for (let i = 0; i < points.length; i++) {
    if (labels[i] !== -2) continue;
    const seeds = neighbours(i);
    if (seeds.length < minPoints) {
      labels[i] = NOISE;
      continue;
    }
    core[i] = true;
    labels[i] = cluster;
    const queue = seeds.filter((j) => j !== i);
    while (queue.length) {
      const j = queue.pop()!;
      if (labels[j] === NOISE) labels[j] = cluster;
      if (labels[j] !== -2) continue;
      labels[j] = cluster;
      const reach = neighbours(j);
      if (reach.length >= minPoints) {
        core[j] = true;
        queue.push(...reach);
      }
    }
    cluster++;
  }
  return { labels, core, clusters: cluster };
}

/* ── Geometry helper ──────────────────────────────────────────────────── */

/** Convex hull (monotone chain), for outlining a cluster. */
export function convexHull(points: Pt[]): Pt[] {
  if (points.length < 3) return points.slice();
  const sorted = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o: Pt, a: Pt, b: Pt) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Pt[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (const p of sorted.reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
