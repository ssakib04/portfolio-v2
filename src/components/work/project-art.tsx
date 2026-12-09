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
  framed = false,
}: {
  project: Project;
  sizes: string;
  /** Load without waiting for the viewport (it may be the largest paint on arrival). */
  eager?: boolean;
  /** Also fetch at high priority: only for the hero image of a page. */
  priority?: boolean;
  /** Leave room for the corner label so it does not sit on the artwork. */
  framed?: boolean;
}) {
  if (project.cover) {
    return (
      <div className={framed ? "absolute inset-x-3 top-14 bottom-3" : "absolute inset-0"}>
        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          fill
          sizes={sizes}
          quality={90}
          loading={eager ? "eager" : undefined}
          fetchPriority={priority ? "high" : undefined}
          className="object-contain object-center"
        />
      </div>
    );
  }
  return (
    <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_65%_35%,rgb(130_157_255/0.09),transparent_70%),linear-gradient(160deg,var(--color-graphite),var(--color-void))]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] bg-size-[42px_42px] opacity-70 [mask-image:radial-gradient(75%_75%_at_50%_46%,#000_15%,transparent_78%)]"
      />
      <Illustration
        name={project.illustration}
        title={`Illustration of ${project.name}${project.confidential ? " — abstract; the product itself is confidential" : ""}`}
        className={framed ? "absolute inset-x-1 top-12 bottom-1" : "absolute inset-0 size-full"}
      />
    </div>
  );
}
