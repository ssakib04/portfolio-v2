/**
 * GLSL for the Lattice Core.
 */

/* 3D simplex noise — Ian McEwan, Stefan Gustavson (Ashima Arts), MIT License. */
export const simplexNoise = /* glsl */ `
vec3 lc_mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 lc_mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 lc_permute(vec4 x) { return lc_mod289(((x * 34.0) + 10.0) * x); }
vec4 lc_taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float lc_snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = lc_mod289(i);
  vec4 p = lc_permute(lc_permute(lc_permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = lc_taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

/* ── Core: injected into MeshPhysicalMaterial via onBeforeCompile ───────── */

export const coreVertexHeader = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uFreq;
uniform float uOpen;
varying vec3 vCoreDir;
${simplexNoise}

vec3 lc_coreDisplace(vec3 p) {
  vec3 n = normalize(p);
  float f = lc_snoise(n * uFreq + vec3(0.0, uTime * 0.11, uTime * 0.07));
  f += 0.15 * lc_snoise(n * uFreq * 2.3 - vec3(uTime * 0.05));
  return n * (1.0 + f * uAmp * (1.0 + uOpen * 0.9));
}
`;

/** Replaces <beginnormal_vertex>: displaces and derives the new normal. */
export const coreBeginNormal = /* glsl */ `
vec3 lcN = normalize(position);
vec3 lcT = normalize(abs(lcN.y) > 0.99 ? cross(lcN, vec3(1.0, 0.0, 0.0)) : cross(lcN, vec3(0.0, 1.0, 0.0)));
vec3 lcB = normalize(cross(lcN, lcT));
vec3 lcP = lc_coreDisplace(position);
vec3 lcP1 = lc_coreDisplace(position + lcT * 0.012);
vec3 lcP2 = lc_coreDisplace(position + lcB * 0.012);
vec3 objectNormal = normalize(cross(lcP1 - lcP, lcP2 - lcP));
#ifdef USE_TANGENT
  vec3 objectTangent = vec3(tangent.xyz);
#endif
`;

/** Replaces <begin_vertex>. */
export const coreBeginVertex = /* glsl */ `
vec3 transformed = lcP;
vCoreDir = lcN;
`;

export const coreFragmentHeader = /* glsl */ `
uniform float uOpen;
uniform float uReveal;
uniform vec3 uEdgeColor;
varying vec3 vCoreDir;
${simplexNoise}
`;

/** Inserted after <clipping_planes_fragment>: dissolves the core as it opens. */
export const coreDissolve = /* glsl */ `
float lcField = lc_snoise(vCoreDir * 1.35 + 3.7) * 0.5 + 0.5;
float lcCut = uOpen * 1.15 - 0.075;
if (lcField < lcCut) discard;
float lcRim = (1.0 - smoothstep(0.0, 0.03, lcField - lcCut)) * step(0.001, uOpen);
`;

/** Appended after <emissivemap_fragment>: a thin signal-blue edge on the dissolve front. */
export const coreEmissive = /* glsl */ `
totalEmissiveRadiance += uEdgeColor * lcRim * 1.2;
`;

/** Appended after <opaque_fragment>: rises out of darkness during the intro. */
export const coreReveal = /* glsl */ `
gl_FragColor.rgb *= uReveal;
`;

/* ── Web: hairline connections ─────────────────────────────────────────── */

const expand = /* glsl */ `
vec3 lc_expand(vec3 p, float shell) {
  return p * (1.0 + uExpand * (0.22 + shell * 0.5));
}
`;

/** A soft horizontal band sweeping down through the lattice (object space). */
const scan = /* glsl */ `
uniform float uScanY;
float lc_scan(float height) {
  return smoothstep(0.32, 0.0, abs(height - uScanY));
}
`;

export const webLineVertex = /* glsl */ `
attribute float aT;
attribute float aSeed;
attribute float aPulse;
attribute float aShell;
uniform float uExpand;
varying float vT;
varying float vSeed;
varying float vPulse;
varying float vDepth;
varying float vHeight;
${expand}

void main() {
  vec3 p = lc_expand(position, aShell);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  vHeight = p.y;
  vT = aT;
  vSeed = aSeed;
  vPulse = aPulse;
  gl_Position = projectionMatrix * mv;
}
`;

export const webLineFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uAccent;
uniform float uTime;
uniform float uReveal;
uniform float uOpacity;
uniform float uPulse;
uniform float uDim;
uniform float uScan;
uniform float uFlow;
uniform vec2 uDepthRange;
varying float vT;
varying float vSeed;
varying float vPulse;
varying float vDepth;
varying float vHeight;
${scan}

void main() {
  // Intro: each edge draws itself from one end, staggered by its seed.
  float drawn = clamp((uReveal - vSeed * 0.6) / 0.4, 0.0, 1.0);
  if (vT > drawn) discard;

  float near = 1.0 - smoothstep(uDepthRange.x, uDepthRange.y, vDepth);
  vec3 color = uColor * uOpacity * uDim * mix(0.06, 1.0, near * near);

  // Building: more edges carry pulses, and they travel faster.
  float carries = max(vPulse, uFlow * step(fract(vSeed * 13.7), 0.42));
  float head = fract(uTime * (0.16 + 0.26 * uFlow) + vSeed * 7.0);
  float pulse = carries * uPulse * smoothstep(0.16, 0.0, abs(vT - head));
  color += uAccent * pulse * uDim;

  // Exploring: a band of light sweeps through the structure.
  color += uAccent * lc_scan(vHeight) * uScan * 0.9 * near;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ── Web: nodes ────────────────────────────────────────────────────────── */

export const webPointVertex = /* glsl */ `
attribute float aSeed;
attribute float aShell;
uniform float uExpand;
uniform float uReveal;
uniform float uSize;
uniform float uPixelRatio;
uniform float uFlow;
varying float vVisible;
varying float vDepth;
varying float vHeight;
${expand}

void main() {
  vec3 p = lc_expand(position, aShell);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  vHeight = p.y;
  vVisible = smoothstep(aSeed * 0.6, aSeed * 0.6 + 0.2, uReveal);
  gl_PointSize = uSize * uPixelRatio * (6.0 / vDepth) * (1.0 + 0.45 * uFlow);
  gl_Position = projectionMatrix * mv;
}
`;

export const webPointFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uDim;
uniform float uScan;
uniform vec2 uDepthRange;
varying float vVisible;
varying float vDepth;
varying float vHeight;
${scan}

void main() {
  float d = length(gl_PointCoord - 0.5);
  float disc = smoothstep(0.5, 0.15, d);
  float near = 1.0 - smoothstep(uDepthRange.x, uDepthRange.y, vDepth);
  // Nodes the scan crosses flare briefly.
  float lit = 1.0 + lc_scan(vHeight) * uScan * 2.2;
  gl_FragColor = vec4(uColor * disc * vVisible * uOpacity * uDim * lit * mix(0.1, 1.0, near * near), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* ── Glass shell: materialises and dissolves along a noise front ───────── */

export const glassVertexHeader = /* glsl */ `
varying vec3 vGlassDir;
`;

export const glassBeginVertex = /* glsl */ `
vec3 transformed = vec3(position);
vGlassDir = normalize(position);
`;

export const glassFragmentHeader = /* glsl */ `
uniform float uCut;
uniform vec3 uEdgeColor;
varying vec3 vGlassDir;
${simplexNoise}
`;

export const glassDissolve = /* glsl */ `
float lgField = lc_snoise(vGlassDir * 1.6 - 1.9) * 0.5 + 0.5;
if (lgField < uCut) discard;
float lgRim = (1.0 - smoothstep(0.0, 0.025, lgField - uCut)) * step(0.0, uCut);
`;

export const glassEmissive = /* glsl */ `
totalEmissiveRadiance += uEdgeColor * lgRim * 1.4;
`;

/* ── Backdrop: the soft light the sculpture stands in ──────────────────── */

export const backdropVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const backdropFragment = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uTint;
uniform float uStrength;
varying vec2 vUv;
void main() {
  vec2 p = vUv - 0.5;
  float d = length(p * vec2(1.0, 1.15));
  float glow = pow(1.0 - smoothstep(0.0, 0.5, d), 2.2);
  float tint = pow(1.0 - smoothstep(0.0, 0.28, length(p - vec2(0.08, -0.06))), 3.0);
  vec3 color = uColor * glow + uTint * tint * 0.35;
  gl_FragColor = vec4(color, (glow + tint * 0.2) * uStrength);
}
`;
