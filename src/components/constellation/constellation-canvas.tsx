"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  LineBasicMaterial,
  MathUtils,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Group,
  type LineSegments,
} from "three";

import { StudioEnvironment } from "@/components/stage/studio-environment";
import { constellation, type NodeKind } from "@/content/constellation";

import { getActiveNode, getLitNodes, getNamedNodes, setActiveNode, subscribe } from "./constellation-store";

const SIZE: Record<NodeKind, number> = { group: 0.085, skill: 0.038, project: 0.07 };
const BASE: Record<NodeKind, Color> = {
  group: new Color("#dde1e8"),
  skill: new Color("#aeb5c1"),
  project: new Color("#829dff"),
};
const LINE = new Color("#dde1e8");
const LINE_ACCENT = new Color("#829dff");

type Props = {
  visible: boolean;
  reducedMotion: boolean;
  labels: RefObject<HTMLDivElement | null>;
  onFail: () => void;
};

/**
 * The skill constellation in 3D: polished nodes, hairline links, a slow
 * drift. Hover a node (or a skill in the list) and its connections light up.
 */
export default function ConstellationCanvas({ visible, reducedMotion, labels, onFail }: Props) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true, stencil: false }}
      camera={{ fov: 35, near: 0.1, far: 30, position: [0, 0, 9.4] }}
      scene={{ environmentIntensity: 0.5 }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener("webglcontextlost", onFail, { once: true });
      }}
    >
      <StudioEnvironment />
      <directionalLight position={[3, 3, 5]} intensity={1.6} color="#dde1e8" />
      <directionalLight position={[-4, -1, -3]} intensity={0.6} color="#829dff" />
      <Graph reducedMotion={reducedMotion} labels={labels} />
      <Driver visible={visible} reducedMotion={reducedMotion} />
    </Canvas>
  );
}

function Graph({ reducedMotion, labels }: { reducedMotion: boolean; labels: RefObject<HTMLDivElement | null> }) {
  const router = useRouter();
  const root = useRef<Group>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const { nodes, edges } = constellation;
  const index = useMemo(() => new Map(nodes.map((n, i) => [n.id, i])), [nodes]);

  const { mesh, hit, lines } = useMemo(() => {
    const geometry = new IcosahedronGeometry(1, 2);
    const material = new MeshStandardMaterial({ metalness: 0.9, roughness: 0.25, envMapIntensity: 1.3 });
    const mesh = new InstancedMesh(geometry, material, nodes.length);
    // Generous invisible hit targets, so small nodes are easy to point at.
    const hit = new InstancedMesh(geometry, new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }), nodes.length);
    const m = new Matrix4();
    nodes.forEach((n, i) => {
      const s = SIZE[n.kind];
      m.compose(new Vector3(...n.position), new Quaternion(), new Vector3(s, s, s));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, BASE[n.kind]);
      m.compose(new Vector3(...n.position), new Quaternion(), new Vector3(0.16, 0.16, 0.16));
      hit.setMatrixAt(i, m);
    });

    const positions = new Float32Array(edges.length * 6);
    const colors = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], e) => {
      positions.set(nodes[index.get(a)!].position, e * 6);
      positions.set(nodes[index.get(b)!].position, e * 6 + 3);
    });
    const lineGeometry = new BufferGeometry();
    lineGeometry.setAttribute("position", new BufferAttribute(positions, 3));
    lineGeometry.setAttribute("color", new BufferAttribute(colors, 3));
    const lines = new LineBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false });
    return { mesh, hit, lines: { geometry: lineGeometry, material: lines } };
  }, [nodes, edges, index]);
  const meshRef = useRef<InstancedMesh>(null);
  const hitRef = useRef<InstancedMesh>(null);
  const lineRef = useRef<LineSegments>(null);
  const lightRef = useRef<Float32Array>(null);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointer.current.tx = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const scratch = useMemo(() => ({ m: new Matrix4(), v: new Vector3(), c: new Color(), q: new Quaternion(), s: new Vector3() }), []);
  const labelEls = useRef<HTMLElement[] | null>(null);

  useFrame((state, delta) => {
    const group = root.current;
    const mesh = meshRef.current;
    const lineSegments = lineRef.current;
    if (!group || !mesh || !lineSegments) return;
    lightRef.current ??= new Float32Array(nodes.length).fill(1);
    const light = lightRef.current;
    const dt = Math.min(delta, 1 / 20);
    const p = pointer.current;
    p.x = MathUtils.damp(p.x, reducedMotion ? 0 : p.tx, 2, dt);
    p.y = MathUtils.damp(p.y, reducedMotion ? 0 : p.ty, 2, dt);
    const drift = reducedMotion ? 0 : state.clock.elapsedTime * 0.05;
    group.rotation.y = 0.5 + drift + p.x * 0.35;
    group.rotation.x = 0.22 + p.y * 0.18;
    group.updateMatrixWorld();

    // Lighting: lit nodes bright, the rest recede while anything is active.
    const lit = getLitNodes();
    const active = getActiveNode();
    let changed = false;
    nodes.forEach((n, i) => {
      const target = !lit ? (n.kind === "skill" ? 0.75 : 1) : lit.has(n.id) ? 1 : 0.12;
      const next = reducedMotion ? target : MathUtils.damp(light[i], target, 7, dt);
      if (Math.abs(next - light[i]) > 0.001) changed = true;
      light[i] = next;
      scratch.c.copy(BASE[n.kind]).multiplyScalar(0.15 + 0.85 * next);
      mesh.setColorAt(i, scratch.c);
      const s = SIZE[n.kind] * (n.id === active ? 1.45 : 1) * (0.85 + 0.15 * next);
      scratch.m.compose(scratch.v.set(...n.position), scratch.q, scratch.s.set(s, s, s));
      mesh.setMatrixAt(i, scratch.m);
    });
    mesh.instanceColor!.needsUpdate = true;
    mesh.instanceMatrix.needsUpdate = true;

    // Fingers need a larger target than a mouse. Desktop hit size stays 0.16.
    const hitMesh = hitRef.current;
    if (hitMesh) {
      const hitScale = state.size.width < 520 ? 0.34 : 0.16;
      nodes.forEach((n, i) => {
        scratch.m.compose(scratch.v.set(...n.position), scratch.q, scratch.s.set(hitScale, hitScale, hitScale));
        hitMesh.setMatrixAt(i, scratch.m);
      });
      hitMesh.instanceMatrix.needsUpdate = true;
    }

    const colors = lineSegments.geometry.getAttribute("color") as BufferAttribute;
    edges.forEach(([a, b], e) => {
      const ia = index.get(a)!;
      const ib = index.get(b)!;
      const both = Math.min(light[ia], light[ib]);
      const toProject = a.startsWith("project:");
      const base = toProject ? LINE_ACCENT : LINE;
      const strength = !lit ? (toProject ? 0.22 : 0.16) : both > 0.5 ? (toProject ? 0.85 : 0.6) * both : 0.03;
      for (let k = 0; k < 2; k++) colors.setXYZ(e * 2 + k, base.r * strength, base.g * strength, base.b * strength);
    });
    colors.needsUpdate = true;

    // Labels: groups and projects at rest; the active node and its direct links otherwise.
    const named = getNamedNodes();
    const container = labels.current;
    if (container) {
      labelEls.current ??= Array.from(container.querySelectorAll<HTMLElement>("[data-node-label]"));
      const { width, height } = state.size;
      labelEls.current.forEach((el) => {
        const i = index.get(el.dataset.nodeLabel!);
        if (i === undefined) return;
        const n = nodes[i];
        scratch.v.set(...n.position).applyMatrix4(group.matrixWorld);
        const behind = scratch.v.z < -0.6;
        scratch.v.project(state.camera);
        const x = (scratch.v.x * 0.5 + 0.5) * width;
        const y = (-scratch.v.y * 0.5 + 0.5) * height;
        // Keep long names inside a narrow canvas, and stagger groups so they don't sit on each other.
        let lx = x;
        let ly = y;
        if (width < 520) {
          const half = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0;
          lx = Math.min(width - half / 2 - 6, Math.max(half / 2 + 6, x));
          if (!named && n.kind === "group") ly += i % 2 === 0 ? -10 : 12;
        }
        // A phone canvas is too narrow for every project name at rest. Groups stay
        // labelled; project names appear once a node is selected. Desktop is unchanged.
        const narrow = width < 520;
        const visible = named
          ? named.has(n.id)
            ? 1
            : 0
          : n.kind === "skill" || (narrow && n.kind === "project")
            ? 0
            : n.kind === "group"
              ? 0.7
              : 0.85;
        el.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0)`;
        el.style.opacity = String(behind && n.id !== active ? visible * 0.45 : visible);
      });
    }
    if (changed && reducedMotion) state.invalidate();
  });

  const onMove = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const n = event.instanceId !== undefined ? nodes[event.instanceId] : undefined;
    if (!n) return;
    setActiveNode(n.id);
    document.body.style.cursor = n.href ? "pointer" : "";
  };

  return (
    <group ref={root}>
      <lineSegments ref={lineRef} geometry={lines.geometry} material={lines.material} />
      <primitive ref={meshRef} object={mesh} />
      <primitive
        ref={hitRef}
        object={hit}
        onPointerMove={(event: ThreeEvent<PointerEvent>) => {
          if (event.pointerType === "touch") return;
          onMove(event);
        }}
        onPointerOut={(event: ThreeEvent<PointerEvent>) => {
          if (event.pointerType === "touch") return;
          setActiveNode(null);
          document.body.style.cursor = "";
        }}
        onClick={(event: ThreeEvent<MouseEvent>) => {
          const n = event.instanceId !== undefined ? nodes[event.instanceId] : undefined;
          if (!n) return;
          // A finger selects first, so the connections can be read. A second tap follows a project link.
          const touch = "pointerType" in event && (event as ThreeEvent<PointerEvent>).pointerType === "touch";
          if (touch && getActiveNode() !== n.id) {
            setActiveNode(n.id);
            return;
          }
          if (n.href) router.push(n.href);
        }}
      />
    </group>
  );
}

/** Renders continuously only while the section is on screen (on demand under reduced motion). */
function Driver({ visible, reducedMotion }: { visible: boolean; reducedMotion: boolean }) {
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const apply = () => {
      const running = visible && !document.hidden;
      setFrameloop(!running ? "never" : reducedMotion ? "demand" : "always");
      if (running) invalidate();
    };
    apply();
    document.addEventListener("visibilitychange", apply);
    // On-demand rendering still has to answer hover and focus.
    const unsubscribe = reducedMotion ? subscribe(() => invalidate()) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", apply);
      unsubscribe?.();
    };
  }, [visible, reducedMotion, setFrameloop, invalidate]);
  return null;
}
