"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

import { useExperience } from "@/components/experience/experience-provider";
import { assign, kmeansPlusPlus, kmeansStep, seeded, syntheticBlobs, type Pt } from "@/lib/clustering";

import { ClusterKey, PlaygroundFrame, PlaygroundButton } from "./playground-frame";
import { CLUSTER_COLORS, drawGrid, drawHull, drawMarker, INK, SHAPES, useCanvas } from "./plot";

type Model = {
  points: Pt[];
  labels: number[];
  centroids: Pt[];
  shown: Pt[];
  iteration: number;
  inertia: number;
  converged: boolean;
};

const STEP_MS = 650;

/**
 * K-means, live. Drop points (or scatter a synthetic set), choose k, and step
 * through Lloyd's algorithm: assign every point to its nearest centroid, move
 * each centroid to the mean of its points, repeat until nothing moves.
 */
export default function KMeansPlayground() {
  const { reducedMotion } = useExperience();
  const sliderId = useId();
  const random = useRef(seeded(0x6b6d));
  const model = useRef<Model>({ points: [], labels: [], centroids: [], shown: [], iteration: 0, inertia: 0, converged: false });
  const [k, setK] = useState(3);
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState({ iteration: 0, inertia: 0, converged: false, sizes: [] as number[], points: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const frame = useRef(0);

  const { canvas, redraw } = useCanvas((ctx, w, h) => {
    const m = model.current;
    drawGrid(ctx, w, h);
    const r = Math.max(3.5, Math.min(w, h) / 150);

    if (m.iteration > 0) {
      m.shown.forEach((_, c) => {
        // Outline the core of each cluster (nearest 90%), not its outliers.
        const centre = m.centroids[c];
        const members = m.points
          .filter((_, i) => m.labels[i] === c)
          .sort((a, b) => (a.x - centre.x) ** 2 + (a.y - centre.y) ** 2 - ((b.x - centre.x) ** 2 + (b.y - centre.y) ** 2));
        drawHull(ctx, members.slice(0, Math.ceil(members.length * 0.9)), w, h, "rgba(221,225,232,0.16)");
      });
    }
    m.points.forEach((p, i) => {
      const c = m.labels[i] ?? 0;
      drawMarker(ctx, SHAPES[c], p.x * w, p.y * h, r);
      ctx.fillStyle = m.iteration > 0 ? CLUSTER_COLORS[c] : INK.mist;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = INK.surface;
      ctx.stroke();
    });
    m.shown.forEach((c, i) => {
      const x = c.x * w;
      const y = c.y * h;
      ctx.strokeStyle = INK.silver;
      ctx.lineWidth = 1.5;
      drawMarker(ctx, SHAPES[i], x, y, r * 2.6);
      ctx.fillStyle = INK.surface;
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK.silver;
      ctx.font = `500 ${Math.round(r * 2.6)}px var(--font-mono), ui-monospace, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x, y + (SHAPES[i] === "triangle" ? r * 0.5 : 0.5));
    });
    if (!m.points.length) {
      ctx.fillStyle = INK.mist;
      ctx.font = "13px var(--font-mono), ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("Click to drop points — or scatter a set", w / 2, h / 2);
    }
  });

  const publish = useCallback(() => {
    const m = model.current;
    const sizes = m.centroids.map((_, c) => m.labels.filter((l) => l === c).length);
    setSummary({ iteration: m.iteration, inertia: m.inertia, converged: m.converged, sizes, points: m.points.length });
  }, []);

  /** Glide the drawn centroids toward their targets. */
  const animate = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const m = model.current;
    if (reducedMotion) {
      m.shown = m.centroids.map((c) => ({ ...c }));
      redraw();
      return;
    }
    const tick = () => {
      let moving = false;
      m.shown = m.centroids.map((c, i) => {
        const s = m.shown[i] ?? c;
        const x = s.x + (c.x - s.x) * 0.16;
        const y = s.y + (c.y - s.y) * 0.16;
        if (Math.abs(c.x - x) + Math.abs(c.y - y) > 0.0006) moving = true;
        return moving ? { x, y } : { ...c };
      });
      redraw();
      if (moving) frame.current = requestAnimationFrame(tick);
    };
    tick();
  }, [reducedMotion, redraw]);

  const seedCentroids = useCallback(
    (count: number) => {
      const m = model.current;
      m.centroids = kmeansPlusPlus(m.points, count, random.current);
      m.shown = m.centroids.map((c) => ({ ...c }));
      m.labels = assign(m.points, m.centroids);
      m.iteration = 0;
      m.inertia = 0;
      m.converged = false;
      redraw();
      publish();
    },
    [publish, redraw],
  );

  const scatter = useCallback(() => {
    random.current = seeded(Math.floor(Math.random() * 2 ** 31));
    model.current.points = syntheticBlobs(180, random.current);
    seedCentroids(k);
  }, [k, seedCentroids]);

  const step = useCallback(() => {
    const m = model.current;
    if (!m.points.length || m.converged) return false;
    if (m.centroids.length < Math.min(k, m.points.length)) seedCentroids(k);
    const next = kmeansStep(m.points, m.centroids);
    m.centroids = next.centroids;
    m.labels = next.labels;
    m.inertia = next.inertia;
    m.iteration += 1;
    m.converged = next.moved < 1e-4;
    animate();
    publish();
    return !m.converged;
  }, [animate, k, publish, seedCentroids]);

  // Initial data. Scheduled (not synchronous) so it runs after the canvas sizes itself.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      model.current.points = syntheticBlobs(180, random.current);
      seedCentroids(3);
    });
    return () => cancelAnimationFrame(id);
  }, [seedCentroids]);

  // Run: step on a steady beat until converged.
  const latestStep = useRef(step);
  useEffect(() => {
    latestStep.current = step;
  });
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      if (!latestStep.current()) setRunning(false);
    }, reducedMotion ? 250 : STEP_MS);
    return () => clearInterval(timer);
  }, [running, reducedMotion]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const toPlane = (event: React.PointerEvent<HTMLCanvasElement>): Pt => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };

  const status = !summary.points
    ? "No points yet."
    : summary.converged
      ? `Converged after ${summary.iteration} iteration${summary.iteration === 1 ? "" : "s"}.`
      : summary.iteration === 0
        ? `${summary.points} points, ${k} centroids seeded (k-means++). Step to begin.`
        : `Iteration ${summary.iteration}.`;

  return (
    <PlaygroundFrame
      title="K-means clustering"
      note="Lloyd's algorithm with k-means++ seeding, running in your browser."
      status={status}
      readout={hover}
      canvas={
        <canvas
          ref={canvas}
          role="img"
          aria-label={`Scatter plot of ${summary.points} synthetic points in ${k} clusters. ${status}`}
          className="size-full cursor-crosshair touch-none"
          onPointerDown={(event) => {
            const m = model.current;
            const p = toPlane(event);
            m.points = [...m.points, p];
            if (m.centroids.length < Math.min(k, m.points.length)) {
              seedCentroids(k);
              return;
            }
            m.labels = assign(m.points, m.centroids);
            m.converged = false;
            redraw();
            publish();
          }}
          onPointerMove={(event) => {
            const m = model.current;
            const p = toPlane(event);
            if (!m.centroids.length || m.iteration === 0) return setHover(`x ${p.x.toFixed(2)} · y ${(1 - p.y).toFixed(2)}`);
            const nearest = assign([p], m.centroids)[0];
            setHover(`x ${p.x.toFixed(2)} · y ${(1 - p.y).toFixed(2)} → cluster ${nearest + 1}`);
          }}
          onPointerLeave={() => setHover(null)}
        />
      }
      controls={
        <>
          <label htmlFor={sliderId} className="flex items-center gap-3 text-caption text-fg-muted max-lg:w-full">
            <span className="eyebrow">k</span>
            <input
              id={sliderId}
              type="range"
              min={2}
              max={5}
              value={k}
              onChange={(event) => {
                const next = Number(event.target.value);
                setK(next);
                setRunning(false);
                seedCentroids(next);
              }}
              className="w-28 accent-(--color-accent) max-lg:min-w-0 max-lg:flex-1"
            />
            <span className="numeric w-3 font-mono text-fg">{k}</span>
          </label>
          <PlaygroundButton onClick={() => step()} disabled={running || summary.converged || !summary.points}>
            Step
          </PlaygroundButton>
          <PlaygroundButton onClick={() => setRunning((r) => !r)} disabled={summary.converged || !summary.points} primary>
            {running ? "Pause" : "Run"}
          </PlaygroundButton>
          <PlaygroundButton
            onClick={() => {
              setRunning(false);
              scatter();
            }}
          >
            Scatter new set
          </PlaygroundButton>
          <PlaygroundButton
            onClick={() => {
              setRunning(false);
              model.current = { points: [], labels: [], centroids: [], shown: [], iteration: 0, inertia: 0, converged: false };
              redraw();
              publish();
            }}
          >
            Clear
          </PlaygroundButton>
        </>
      }
      legend={
        summary.points > 0 && summary.iteration > 0 ? (
          <>
            {summary.sizes.map((size, c) => (
              <ClusterKey key={c} index={c} label={`Cluster ${c + 1}`} value={`${size} pts`} />
            ))}
            <li className="eyebrow numeric ml-auto">Inertia {summary.inertia.toFixed(3)}</li>
          </>
        ) : null
      }
    />
  );
}
