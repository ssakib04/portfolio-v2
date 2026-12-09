"use client";

import { useMemo, type Ref } from "react";
import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Mesh,
} from "three";

import type { Lattice } from "./lattice-geometry";
import {
  backdropFragment,
  backdropVertex,
  glassBeginVertex,
  glassDissolve,
  glassEmissive,
  glassFragmentHeader,
  glassVertexHeader,
} from "./shaders";

/* ── Frame: the inner shell as polished metal struts and joints ────────── */

export type FrameHandle = { material: MeshStandardMaterial };

/**
 * The innermost shell rendered as real geometry — machined struts meeting at
 * spherical joints — so the structure catches reflections like the core.
 */
export function Frame({ ref, lattice }: { ref: Ref<Group>; lattice: Lattice }) {
  const { struts, joints, material } = useMemo(() => {
    const { nodes, nodeShell, edges } = lattice;
    const inner = edges.filter(([a, b]) => nodeShell[a] === 0 && nodeShell[b] === 0);
    const material = new MeshStandardMaterial({
      color: "#c3c9d3",
      metalness: 1,
      roughness: 0.26,
      transparent: true,
      envMapIntensity: 1.2,
    });

    const strutGeometry = new CylinderGeometry(1, 1, 1, 8, 1, true);
    const struts = new InstancedMesh(strutGeometry, material, inner.length);
    const up = new Vector3(0, 1, 0);
    const a = new Vector3();
    const b = new Vector3();
    const dir = new Vector3();
    const q = new Quaternion();
    const m = new Matrix4();
    inner.forEach(([i, j], k) => {
      a.fromArray(nodes, i * 3);
      b.fromArray(nodes, j * 3);
      dir.subVectors(b, a);
      const length = dir.length();
      q.setFromUnitVectors(up, dir.normalize());
      m.compose(a.clone().add(b).multiplyScalar(0.5), q, new Vector3(0.0075, length, 0.0075));
      struts.setMatrixAt(k, m);
    });

    const innerNodes: number[] = [];
    nodeShell.forEach((shell, i) => shell === 0 && innerNodes.push(i));
    const joints = new InstancedMesh(new IcosahedronGeometry(1, 2), material, innerNodes.length);
    innerNodes.forEach((node, k) => {
      m.compose(a.fromArray(nodes, node * 3), new Quaternion(), new Vector3(0.026, 0.026, 0.026));
      joints.setMatrixAt(k, m);
    });

    return { struts, joints, material };
  }, [lattice]);

  return (
    <group ref={ref} userData={{ handle: { material } satisfies FrameHandle }}>
      <primitive object={struts} />
      <primitive object={joints} />
    </group>
  );
}

/* ── Glass: a refractive shell between core and frame (full tier only) ─── */

export type GlassUniforms = { uCut: { value: number }; uEdgeColor: { value: Color } };

export function Glass({ ref, accent }: { ref: Ref<Mesh>; accent: string }) {
  const { geometry, material, uniforms } = useMemo(() => {
    const uniforms: GlassUniforms = { uCut: { value: 1.1 }, uEdgeColor: { value: new Color(accent) } };
    const material = new MeshPhysicalMaterial({
      color: "#ffffff",
      metalness: 0,
      roughness: 0.08,
      transmission: 1,
      thickness: 0.55,
      ior: 1.42,
      iridescence: 0.22,
      iridescenceIOR: 1.25,
      specularIntensity: 1,
      envMapIntensity: 1.3,
      attenuationColor: new Color("#dfe5f2"),
      attenuationDistance: 3,
      side: DoubleSide,
      depthWrite: false,
    });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${glassVertexHeader}`)
        .replace("#include <begin_vertex>", glassBeginVertex);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${glassFragmentHeader}`)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${glassDissolve}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${glassEmissive}`);
    };
    return { geometry: new IcosahedronGeometry(1.32, 24), material, uniforms };
  }, [accent]);

  return <mesh ref={ref} geometry={geometry} material={material} userData={{ uniforms }} renderOrder={1} />;
}

/* ── Backdrop: the pool of light the sculpture stands in ───────────────── */

export type BackdropUniforms = { uStrength: { value: number } };

export function Backdrop({ ref }: { ref: Ref<Mesh> }) {
  const { geometry, material, uniforms } = useMemo(() => {
    const uniforms = {
      uColor: { value: new Color("#1b2029") },
      uTint: { value: new Color("#829dff").multiplyScalar(0.25) },
      uStrength: { value: 0 },
    };
    const material = new ShaderMaterial({
      vertexShader: backdropVertex,
      fragmentShader: backdropFragment,
      uniforms,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return { geometry: new PlaneGeometry(1, 1), material, uniforms };
  }, []);

  return (
    <mesh
      ref={ref}
      geometry={geometry}
      material={material}
      position={[0, 0, -3]}
      scale={13}
      renderOrder={-1}
      userData={{ uniforms }}
    />
  );
}
