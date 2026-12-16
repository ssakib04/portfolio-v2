import Link from "next/link";
import { ViewTransition, type CSSProperties } from "react";

import { Playground } from "@/components/lab/playground";
import { Reveal } from "@/components/motion/reveal";
import { Arrow, RollText } from "@/components/ui/roll-text";
import { artLabel, ProjectArt } from "@/components/work/project-art";
import { site } from "@/config/site";
import { CASE_STUDY_SECTIONS, projects, type Project } from "@/content/projects";
import { cn } from "@/lib/cn";

import { BackToTop } from "./back-to-top";

const rise = (delayMs: number): CSSProperties => ({ animationDelay: `${delayMs}ms` });

/**
 * One template, seven rooms. Each case study keeps the same reading order —
 * title, plate, chapters, next — while its composition (left, right or
 * centred), numeral and illustration give it its own identity.
 *
 * Only what the sources state is shown; every missing chapter is listed,
 * openly, as in preparation rather than filled with invention.
 */
export function CaseStudy({ project, next }: { project: Project; next: Project }) {
  const index = projects.indexOf(project) + 1;
  const number = String(index).padStart(2, "0");
  const total = String(projects.length).padStart(2, "0");
  const written = CASE_STUDY_SECTIONS.flatMap((meta) => {
    const section = project.sections?.find((s) => s.id === meta.id);
    return section ? [{ ...meta, ...section }] : [];
  });
  const pending = CASE_STUDY_SECTIONS.filter(
    (meta) => !written.some((s) => s.id === meta.id) && !(meta.id === "media" && project.cover),
  );
  const centred = project.layout === "center";
  const right = project.layout === "right";

  return (
    <article className="relative">
      {/* ── Title ─────────────────────────────────────────────────────── */}
      <header className="px-gutter relative overflow-hidden pt-[calc(var(--header-height)+4rem)] pb-14 wide:pt-[calc(var(--header-height)+7rem)]">
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-[calc(var(--header-height)-1rem)] font-serif text-[clamp(10rem,30vw,26rem)] leading-none text-fg/[0.035] italic select-none motion-safe:animate-stage-in",
            right ? "left-[4%]" : "right-[4%]",
          )}
        >
          {number}
        </span>

        <div className={cn("relative flex flex-col gap-8", centred && "items-center text-center", right && "wide:items-end wide:text-right")}>
          <p className="eyebrow numeric flex items-center gap-3 motion-safe:animate-rise" style={rise(80)}>
            <Link href="/#work" className="group flex items-center gap-2 text-fg-muted hover:text-fg max-lg:min-h-11">
              <span className="rotate-180">
                <Arrow />
              </span>
              <RollText>{project.kind === "work" ? "Selected work" : "Laboratory"}</RollText>
            </Link>
            <span className="text-fg-subtle">/</span>
            <span>
              <span className="text-accent">{number}</span> / {total}
            </span>
          </p>

          <h1 className={cn("text-display max-w-[16ch] text-silver", centred && "mx-auto")}>
            <ViewTransition name={`title-${project.slug}`} share="morph" default="none">
              <span className="inline-block">{project.name}</span>
            </ViewTransition>
          </h1>

          {project.summary ? (
            <p className="max-w-[46ch] text-lead text-fg-muted motion-safe:animate-rise" style={rise(220)}>
              {project.summary}
            </p>
          ) : (
            <p className="eyebrow motion-safe:animate-rise" style={rise(220)}>
              Case study in preparation
            </p>
          )}

          {project.confidential && (
            <p
              className="flex max-w-[52ch] items-start gap-3 rounded-[10px] border border-accent/30 bg-accent/[0.06] px-4 py-3 text-left text-caption text-fg-muted motion-safe:animate-rise"
              style={rise(300)}
            >
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
              <span>
                <strong className="font-medium text-fg">Confidential.</strong> VoiceAudit is an enterprise product. This page
                shows only what has been cleared for public presentation; the visual is abstract, not the product.
              </span>
            </p>
          )}
        </div>

        <dl
          className="relative mt-16 grid gap-x-10 gap-y-6 border-t border-line pt-6 motion-safe:animate-rise sm:grid-cols-3"
          style={rise(380)}
        >
          <Meta label="Year">{project.year ?? "—"}</Meta>
          <Meta label="Stack">{project.stack?.join(" · ") ?? "—"}</Meta>
          <Meta label="Source">
            {project.links?.length ? (
              <ul className="space-y-1">
                {project.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} target="_blank" rel="noreferrer" className="group inline-flex max-w-full items-center gap-2 text-fg max-lg:min-h-11">
                      <RollText className="touch-wrap">{link.label.replace("github.com/", "")}</RollText>
                      <Arrow direction="up-right" className="shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : project.confidential ? (
              "Private"
            ) : (
              "—"
            )}
          </Meta>
        </dl>
      </header>

      {/* ── Plate ─────────────────────────────────────────────────────── */}
      <figure className="px-gutter">
        <ViewTransition name={`plate-${project.slug}`} share="morph" default="none">
          <div
            className={cn(
              "relative overflow-hidden rounded-[14px] border border-line bg-surface",
              !project.cover && "aspect-[16/10] wide:aspect-[16/8]",
            )}
            style={project.cover ? { aspectRatio: `${project.cover.width} / ${project.cover.height}` } : undefined}
          >
            <ProjectArt project={project} sizes="(min-width: 1536px) 1440px, 100vw" eager priority />
          </div>
        </ViewTransition>
        <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
          <span className="eyebrow text-fg">{artLabel(project)}</span>
          <span className="max-w-[60ch] text-caption text-fg-muted">
            {project.cover?.caption ??
              (project.confidential
                ? "An abstract waveform standing in for withheld product visuals."
                : "A sketch of the system as described — drawn for this page, not a screenshot.")}
          </span>
        </figcaption>
      </figure>

      {/* ── Chapters ──────────────────────────────────────────────────── */}
      <div className="px-gutter mt-24 space-y-24 wide:mt-36">
        {written.map((section, i) => (
          <section key={section.id} aria-labelledby={`cs-${section.id}`} className="grid gap-6 border-t border-line pt-6 wide:grid-cols-12 wide:gap-12">
            <div className="wide:col-span-4">
              <p className="eyebrow numeric">
                <span className="text-accent">§ {String(i + 1).padStart(2, "0")}</span>
              </p>
              <Reveal as="h2" id={`cs-${section.id}`} className="mt-4 text-title text-fg">
                {section.title}
              </Reveal>
            </div>
            <div className="max-w-[62ch] space-y-6 wide:col-span-7 wide:col-start-6">
              {section.body?.map((paragraph) => (
                <p key={paragraph} className="text-lead text-fg-muted">
                  {paragraph}
                </p>
              ))}
              {section.points && (
                <ol className="divide-y divide-line border-y border-line">
                  {section.points.map((point, k) => (
                    <li key={point} className="grid grid-cols-[3rem_1fr] items-baseline gap-4 py-4">
                      <span className="eyebrow numeric">{String(k + 1).padStart(2, "0")}</span>
                      <span className="text-fg">{point}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        ))}

        {project.playground && (
          <section aria-labelledby="cs-playground" className="grid gap-6 border-t border-line pt-6 wide:grid-cols-12 wide:gap-12">
            <div className="wide:col-span-4">
              <p className="eyebrow numeric text-accent">§ {String(written.length + 1).padStart(2, "0")}</p>
              <Reveal as="h2" id="cs-playground" className="mt-4 text-title text-fg">
                Try the idea
              </Reveal>
              <p className="mt-4 max-w-[36ch] text-fg-muted">{project.playground.intro}</p>
            </div>
            <div className="wide:col-span-8">
              <Playground name={project.playground.name} />
            </div>
          </section>
        )}

        {pending.length > 0 && (
          <aside aria-label="Chapters in preparation" className="grid gap-6 rounded-[14px] border border-dashed border-line-strong p-6 wide:grid-cols-12 wide:gap-12 wide:p-10">
            <div className="wide:col-span-4">
              <p className="eyebrow">In preparation</p>
              <p className="mt-4 max-w-[32ch] text-fg-muted">
                {project.confidential
                  ? "These chapters will be written only as far as the client allows."
                  : "These chapters are being written. Nothing here is filled in by guesswork."}
              </p>
            </div>
            <ul className="flex flex-wrap content-start gap-2 wide:col-span-8">
              {pending.map((meta) => (
                <li key={meta.id} className="rounded-full border border-line px-3.5 py-1.5 text-caption text-fg-subtle">
                  {meta.title}
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>

      {/* ── Next ──────────────────────────────────────────────────────── */}
      <nav aria-label="Next project" className="px-gutter mt-(--section-space)">
        <Link
          href={`/work/${next.slug}`}
          prefetch
          className="group block border-t border-line pt-6 pb-16"
        >
          <span className="eyebrow flex items-center justify-between">
            <span>Next {next.kind === "work" ? "project" : "experiment"}</span>
            <span className="numeric">
              {String(projects.indexOf(next) + 1).padStart(2, "0")} / {total}
            </span>
          </span>
          <span className="mt-8 flex items-end justify-between gap-6 max-lg:gap-4">
            <span className="text-display max-w-[16ch] text-fg/60 transition-colors duration-700 ease-out-expo group-hover:text-fg max-lg:max-w-full max-lg:min-w-0">
              {next.name}
            </span>
            <span className="mb-[0.4em] shrink-0 text-headline text-fg-muted transition-[translate,color] duration-700 ease-out-expo group-hover:translate-x-2 group-hover:text-accent">
              <Arrow />
            </span>
          </span>
        </Link>
      </nav>

      <footer data-launcher-clear className="px-gutter flex flex-wrap items-center justify-between gap-4 border-t border-line py-6">
        <p className="eyebrow">
          © {site.year} {site.name}
        </p>
        <a href={`mailto:${site.contact.email}`} className="group eyebrow max-w-full text-fg-muted hover:text-fg max-lg:min-h-11 max-lg:inline-flex max-lg:items-center">
          <RollText>{site.contact.email}</RollText>
        </a>
        <BackToTop />
      </footer>
    </article>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <dt className="eyebrow">{label}</dt>
      <dd className="text-caption text-fg-muted">{children}</dd>
    </div>
  );
}
