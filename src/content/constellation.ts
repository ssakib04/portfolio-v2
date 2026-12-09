/**
 * The skill constellation: capability groups, the skills in them (from the
 * CV), and the projects that use them. A project links only to skills its
 * CV description names; VoiceAudit and DayDone have no public details, so
 * they are not drawn.
 */

import { labNotes, capabilities } from "./profile";
import { projects } from "./projects";

export type NodeKind = "group" | "skill" | "project";

export type ConstellationNode = {
  id: string;
  kind: NodeKind;
  label: string;
  /** Owning group, for skills. */
  group?: string;
  /** Case-study link, for projects that have one. */
  href?: string;
  position: [number, number, number];
};

/** Project → skills, as the sources state them. */
const PROJECT_SKILLS: Record<string, { label: string; href?: string; skills: string[] }> = {
  sift: { label: "Sift", href: "/work/sift", skills: ["AI agents", "Docker"] },
  "product-intelligence": {
    label: "Product Intelligence",
    href: "/work/product-intelligence",
    skills: ["Python", "Recommenders", "HDBSCAN", "RAG", "Grounded Q&A"],
  },
  "langworks-mcp": {
    label: "LangWorks & MCP",
    href: "/work/langworks-mcp",
    skills: ["Python", "MCP (FastMCP)", "Streamlit", "Tool calling"],
  },
  "pdf-qa": { label: "PDF Q&A", href: "/work/pdf-qa", skills: ["RAG", "OpenAI API"] },
  "hand-gesture-detection": { label: "Hand Gesture Detection", href: "/work/hand-gesture-detection", skills: ["Computer vision"] },
  "customer-segmentation": { label: labNotes[0].name, skills: ["K-Means"] },
};

const skillId = (label: string) => `skill:${label}`;
const groupId = (id: string) => `group:${id}`;
const projectId = (slug: string) => `project:${slug}`;

/** Points spread evenly on a sphere (Fibonacci lattice). */
function fibonacci(count: number, radius: number, i: number): [number, number, number] {
  const y = 1 - ((i + 0.5) / count) * 2;
  const r = Math.sqrt(1 - y * y);
  const theta = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius];
}

const round = (n: number) => Math.round(n * 1000) / 1000;
const normalise = ([x, y, z]: [number, number, number], length: number): [number, number, number] => {
  const l = Math.hypot(x, y, z) || 1;
  return [round((x / l) * length), round((y / l) * length), round((z / l) * length)];
};

function build() {
  const nodes: ConstellationNode[] = [];
  const edges: Array<[string, string]> = [];

  capabilities.forEach((group, g) => {
    const hub = normalise(fibonacci(capabilities.length, 1, g), 1.55);
    nodes.push({ id: groupId(group.id), kind: "group", label: group.title, position: hub });
    // Skills ring their hub on a small tangent circle, slightly further out.
    const [hx, hy, hz] = hub;
    const up: [number, number, number] = Math.abs(hy) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const t1 = normalise([hy * up[2] - hz * up[1], hz * up[0] - hx * up[2], hx * up[1] - hy * up[0]], 1);
    const t2 = normalise([hy * t1[2] - hz * t1[1], hz * t1[0] - hx * t1[2], hx * t1[1] - hy * t1[0]], 1);
    group.items.forEach((item, s) => {
      const a = (s / group.items.length) * Math.PI * 2 + g;
      const spread = 0.5;
      const p: [number, number, number] = [
        hx * 1.3 + (t1[0] * Math.cos(a) + t2[0] * Math.sin(a)) * spread,
        hy * 1.3 + (t1[1] * Math.cos(a) + t2[1] * Math.sin(a)) * spread,
        hz * 1.3 + (t1[2] * Math.cos(a) + t2[2] * Math.sin(a)) * spread,
      ];
      nodes.push({ id: skillId(item), kind: "skill", label: item, group: group.id, position: [round(p[0]), round(p[1]), round(p[2])] });
      edges.push([groupId(group.id), skillId(item)]);
    });
  });

  const position = (id: string) => nodes.find((n) => n.id === id)!.position;
  Object.entries(PROJECT_SKILLS).forEach(([slug, project]) => {
    const linked = project.skills.map(skillId).filter((id) => nodes.some((n) => n.id === id));
    // Pulled toward the skills it uses, out on the far rim.
    const mean = linked
      .map(position)
      .reduce<[number, number, number]>((sum, p) => [sum[0] + p[0], sum[1] + p[1], sum[2] + p[2]], [0, 0, 0]);
    const at = normalise(linked.length > 1 ? mean : [mean[0] + 0.3, mean[1] + 0.2, mean[2]], 2.75);
    nodes.push({ id: projectId(slug), kind: "project", label: project.label, href: project.href, position: at });
    linked.forEach((id) => edges.push([projectId(slug), id]));
  });

  return { nodes, edges };
}

export const constellation = build();

/** Every node lit when `id` is active: itself, its neighbours, and (for groups and projects) one step further. */
export function litBy(id: string | null): Set<string> | null {
  if (!id) return null;
  const { edges } = constellation;
  const neighbours = (n: string) => edges.flatMap(([a, b]) => (a === n ? [b] : b === n ? [a] : []));
  const lit = new Set<string>([id, ...neighbours(id)]);
  if (!id.startsWith("skill:")) {
    // A group lights the projects that use its skills; a project lights its skills' groups.
    [...lit].forEach((n) => n.startsWith("skill:") && neighbours(n).forEach((m) => lit.add(m)));
  }
  return lit;
}

/**
 * Nodes that get a name while `id` is active: itself and its direct links.
 * A group is named only when it is the active node: next to a skill or a
 * project its label would only crowd theirs (the caption names it instead).
 */
export function namedBy(id: string | null): Set<string> | null {
  if (!id) return null;
  const named = new Set<string>([id]);
  constellation.edges.forEach(([a, b]) => {
    const other = a === id ? b : b === id ? a : null;
    if (other && !other.startsWith("group:")) named.add(other);
  });
  return named;
}

export const constellationProjects = Object.entries(PROJECT_SKILLS).map(([slug, p]) => ({
  id: projectId(slug),
  label: p.label,
  href: p.href,
}));

export const ids = { skill: skillId, group: groupId };

/** Sanity: every project link must point at a real skill. Checked at module load in development. */
if (process.env.NODE_ENV !== "production") {
  const known = new Set(constellation.nodes.map((n) => n.id));
  Object.values(PROJECT_SKILLS).forEach((p) =>
    p.skills.forEach((s) => {
      if (!known.has(skillId(s))) throw new Error(`constellation: unknown skill "${s}"`);
    }),
  );
  // Keep `projects` referenced so a renamed slug fails loudly here.
  Object.keys(PROJECT_SKILLS).forEach((slug) => {
    if (slug !== "customer-segmentation" && !projects.some((p) => p.slug === slug)) throw new Error(`constellation: unknown project "${slug}"`);
  });
}
