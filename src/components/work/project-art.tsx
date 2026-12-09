import Image from "next/image";

import { Illustration } from "@/components/illustrations/illustrations";
import type { Project } from "@/content/projects";

/** What a viewer is looking at — a real screenshot or a drawn sketch. */
export function artLabel(project: Project) {
  if (project.cover) return "Screenshot";
  if (project.confidential) return "Illustration · Confidential";
  return "Illustration";
}

/**
 * A project's visual: Kaji's own screenshot when one exists, otherwise an
 * illustrative system sketch over a soft field of light. Fills its parent.
 */
export function ProjectArt({
  project,
  sizes,
  eager = false,
  priority = false,
}: {
  project: Project;
  sizes: string;
  /** Load without waiting for the viewport (it may be the largest paint on arrival). */
  eager?: boolean;
  /** Also fetch at high priority: only for the hero image of a page. */
  priority?: boolean;
}) {
  if (project.cover) {
    return (
      <Image
        src={project.cover.src}
        alt={project.cover.alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : undefined}
        fetchPriority={priority ? "high" : undefined}
        className="object-cover object-left-top"
      />
    );
  }
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(70%_60%_at_65%_35%,rgb(130_157_255/0.09),transparent_70%),linear-gradient(160deg,var(--color-graphite),var(--color-void))]">
      <Illustration
        name={project.illustration}
        title={`Illustration of ${project.name}${project.confidential ? " — abstract; the product itself is confidential" : ""}`}
        className="size-full p-[6%]"
      />
    </div>
  );
}
