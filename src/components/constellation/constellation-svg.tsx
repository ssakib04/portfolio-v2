"use client";

import { useMemo } from "react";

import { constellation } from "@/content/constellation";

import { setActiveNode, useActiveNode, useLitNodes, useNamedNodes } from "./constellation-store";

const POSE = { x: 0.22, y: 0.5 };
const PERSPECTIVE = 9;
const R: Record<string, number> = { group: 0.11, skill: 0.055, project: 0.095 };
const round = (n: number) => Math.round(n * 1000) / 1000;

/** The constellation as a still drawing, for phones and devices without WebGL. Same data, same pose. */
export function ConstellationSvg() {
  const lit = useLitNodes();
  const active = useActiveNode();

  const points = useMemo(() => {
    const cy = Math.cos(POSE.y);
    const sy = Math.sin(POSE.y);
    const cx = Math.cos(POSE.x);
    const sx = Math.sin(POSE.x);
    return new Map(
      constellation.nodes.map((n) => {
        const [x0, y0, z0] = n.position;
        const x1 = x0 * cy + z0 * sy;
        const z1 = -x0 * sy + z0 * cy;
        const y2 = y0 * cx - z1 * sx;
        const z2 = y0 * sx + z1 * cx;
        const s = PERSPECTIVE / (PERSPECTIVE - z2);
        return [n.id, { x: round(x1 * s), y: round(-y2 * s), z: z2, s }];
      }),
    );
  }, []);

  // Fit the drawing to the graph itself, with room for labels.
  const viewBox = useMemo(() => {
    const xs = [...points.values()].map((p) => p.x);
    const ys = [...points.values()].map((p) => p.y);
    const pad = 0.55;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    return [minX, minY, Math.max(...xs) + pad - minX, Math.max(...ys) + pad - minY].map(round).join(" ");
  }, [points]);

  const level = (id: string) => (!lit ? 1 : lit.has(id) ? 1 : 0.14);
  const named = useNamedNodes();

  return (
    <svg viewBox={viewBox} className="size-full" role="img" aria-label="Skill constellation: capability groups, their skills, and the projects that use them.">
      <g fill="none">
        {constellation.edges.map(([a, b]) => {
          const p = points.get(a)!;
          const q = points.get(b)!;
          const project = a.startsWith("project:");
          const strength = Math.min(level(a), level(b));
          return (
            <line
              key={`${a}-${b}`}
              x1={p.x}
              y1={p.y}
              x2={q.x}
              y2={q.y}
              stroke={project ? "#829dff" : "#dde1e8"}
              strokeOpacity={(lit ? (strength > 0.5 ? 0.75 : 0.04) : project ? 0.35 : 0.2).toFixed(2)}
              strokeWidth={0.012}
            />
          );
        })}
      </g>
      {constellation.nodes
        .slice()
        .sort((a, b) => points.get(a.id)!.z - points.get(b.id)!.z)
        .map((n) => {
          const p = points.get(n.id)!;
          // Small drawing: name only the active node and its direct links, so labels never pile up.
          const showLabel = !!named?.has(n.id);
          return (
            <g key={n.id} opacity={level(n.id)} onPointerEnter={() => setActiveNode(n.id)} onPointerLeave={() => setActiveNode(null)}>
              <circle
                cx={p.x}
                cy={p.y}
                r={round(R[n.kind] * p.s * (n.id === active ? 1.4 : 1))}
                fill={n.kind === "project" ? "#829dff" : n.kind === "group" ? "#dde1e8" : "#aeb5c1"}
              />
              {showLabel && (
                <text
                  // Anchored toward the centre, so labels never run off the edge.
                  x={round(p.x + (p.x > 0.4 ? 0.12 : p.x < -0.4 ? -0.12 : 0))}
                  y={round(p.y + 0.3)}
                  textAnchor={p.x > 0.4 ? "end" : p.x < -0.4 ? "start" : "middle"}
                  fontSize={n.kind === "skill" ? 0.17 : 0.19}
                  fill={n.kind === "skill" ? "#858d9c" : "#dde1e8"}
                  style={{ fontFamily: "var(--font-mono)", letterSpacing: "0.04em" }}
                >
                  {n.label}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
}
