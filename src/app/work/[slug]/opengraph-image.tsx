import { getProject, projects } from "@/content/projects";
import { shareImage, SHARE_SIZE } from "@/lib/share-image";

export const alt = "Case study — Kaji Sadman Sakib";
export const size = SHARE_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  const index = project ? String(projects.indexOf(project) + 1).padStart(2, "0") : "";
  return shareImage({
    eyebrow: project ? `Case study ${index} / ${String(projects.length).padStart(2, "0")}` : "Case study",
    title: project?.name ?? "Selected work",
    footnote: project?.summary,
  });
}
