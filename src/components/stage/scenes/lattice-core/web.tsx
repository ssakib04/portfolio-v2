"use client";

import { useMemo, type Ref } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector2, type Group } from "three";

import type { Lattice } from "./lattice-geometry";
import { webLineFragment, webLineVertex, webPointFragment, webPointVertex } from "./shaders";

export type WebUniforms = {
  uTime: { value: number };
  uReveal: { value: number };
  uExpand: { value: number };
  uPulse: { value: number };
  uDim: { value: number };
  /** Exploring: strength and height of the sweeping scan band. */
  uScan: { value: number };
  uScanY: { value: number };
  /** Building: denser, faster pulses and larger nodes. */
  uFlow: { value: number };
  uDepthRange: { value: Vector2 };
  uPixelRatio: { value: number };
};

function createWebUniforms(): WebUniforms {
  return {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uExpand: { value: 0 },
    uPulse: { value: 0 },
    uDim: { value: 1 },
    uScan: { value: 0 },
    uScanY: { value: 0 },
    uFlow: { value: 0 },
    uDepthRange: { value: new Vector2(4, 8) },
    uPixelRatio: { value: 1 },
  };
}

function buildLineGeometry({ nodes, nodeShell, edges: allEdges, edgeSeed: allSeeds, edgePulse: allPulses }: Lattice) {
  // The innermost shell is rendered as a metal frame instead of hairlines.
  const keep = allEdges.map(([a, b]) => !(nodeShell[a] === 0 && nodeShell[b] === 0));
  const edges = allEdges.filter((_, e) => keep[e]);
  const edgeSeed = allSeeds.filter((_, e) => keep[e]);
  const edgePulse = allPulses.filter((_, e) => keep[e]);
  const count = edges.length * 2;
  const position = new Float32Array(count * 3);
  const t = new Float32Array(count);
  const seed = new Float32Array(count);
  const pulse = new Float32Array(count);
  const shell = new Float32Array(count);

  edges.forEach(([a, b], e) => {
    [a, b].forEach((node, end) => {
      const v = e * 2 + end;
      position.set(nodes.subarray(node * 3, node * 3 + 3), v * 3);
      t[v] = end;
      seed[v] = edgeSeed[e];
      pulse[v] = edgePulse[e];
      shell[v] = nodeShell[node];
    });
  });

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("aT", new BufferAttribute(t, 1));
  geometry.setAttribute("aSeed", new BufferAttribute(seed, 1));
  geometry.setAttribute("aPulse", new BufferAttribute(pulse, 1));
  geometry.setAttribute("aShell", new BufferAttribute(shell, 1));
  return geometry;
}

function buildPointGeometry({ nodes, nodeShell, nodeSeed }: Lattice) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(nodes, 3));
  geometry.setAttribute("aSeed", new BufferAttribute(nodeSeed, 1));
  geometry.setAttribute("aShell", new BufferAttribute(nodeShell, 1));
  return geometry;
}

/**
 * The web of hairline connections and nodes surrounding the core. Lines draw
 * themselves in during the intro; a few carry slow signal-blue pulses.
 *
 * Shared uniforms are exposed on `group.userData.uniforms` for the frame loop.
 */
export function Web({
  ref,
  lattice,
  colors,
}: {
  ref: Ref<Group>;
  lattice: Lattice;
  colors: { line: string; accent: string };
}) {
  const uniforms = useMemo(() => createWebUniforms(), []);
  const lineGeometry = useMemo(() => buildLineGeometry(lattice), [lattice]);
  const pointGeometry = useMemo(() => buildPointGeometry(lattice), [lattice]);

  const lineMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: webLineVertex,
        fragmentShader: webLineFragment,
        uniforms: {
          ...uniforms,
          uColor: { value: new Color(colors.line) },
          uAccent: { value: new Color(colors.accent) },
          uOpacity: { value: 0.2 },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [uniforms, colors],
  );

  const pointMaterial = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: webPointVertex,
        fragmentShader: webPointFragment,
        uniforms: {
          ...uniforms,
          uColor: { value: new Color(colors.line) },
          uOpacity: { value: 0.7 },
          uSize: { value: 2.6 },
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [uniforms, colors],
  );

  return (
    <group ref={ref} userData={{ uniforms }}>
      <lineSegments geometry={lineGeometry} material={lineMaterial} />
      <points geometry={pointGeometry} material={pointMaterial} />
    </group>
  );
}
