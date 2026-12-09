"use client";

import { useMemo, type Ref } from "react";
import { Color, DoubleSide, IcosahedronGeometry, MeshPhysicalMaterial, type Mesh } from "three";

import {
  coreBeginNormal,
  coreBeginVertex,
  coreDissolve,
  coreEmissive,
  coreFragmentHeader,
  coreReveal,
  coreVertexHeader,
} from "./shaders";

export type CoreUniforms = {
  uTime: { value: number };
  uAmp: { value: number };
  uFreq: { value: number };
  uOpen: { value: number };
  uReveal: { value: number };
  uEdgeColor: { value: Color };
};

function createCoreUniforms(accent: string): CoreUniforms {
  return {
    uTime: { value: 0 },
    uAmp: { value: 0.07 },
    uFreq: { value: 0.85 },
    uOpen: { value: 0 },
    uReveal: { value: 0 },
    uEdgeColor: { value: new Color(accent) },
  };
}

/**
 * The polished, slowly shifting centre of the sculpture. A physically lit
 * material whose vertices are displaced by noise, and which dissolves along a
 * noise front, edged in signal blue, as the sculpture opens.
 *
 * Its uniforms are exposed on `mesh.userData.uniforms` for the frame loop.
 */
export function Core({ ref, detail, accent }: { ref: Ref<Mesh>; detail: number; accent: string }) {
  const uniforms = useMemo(() => createCoreUniforms(accent), [accent]);
  const geometry = useMemo(() => new IcosahedronGeometry(1, detail), [detail]);

  const material = useMemo(() => {
    const m = new MeshPhysicalMaterial({
      color: "#262b34",
      metalness: 0.95,
      roughness: 0.2,
      clearcoat: 0.7,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1,
      side: DoubleSide,
    });
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${coreVertexHeader}`)
        .replace("#include <beginnormal_vertex>", coreBeginNormal)
        .replace("#include <begin_vertex>", coreBeginVertex);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${coreFragmentHeader}`)
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${coreDissolve}`)
        .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${coreEmissive}`)
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${coreReveal}`);
    };
    return m;
  }, [uniforms]);

  return <mesh ref={ref} geometry={geometry} material={material} userData={{ uniforms }} />;
}
