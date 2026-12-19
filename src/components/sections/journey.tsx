"use client";

import Link from "next/link";
import { useRef, ViewTransition } from "react";

import { useChapter } from "@/components/experience/chapter";
import { scrollToTarget } from "@/components/experience/smooth-scroll";
import { Reveal } from "@/components/motion/reveal";
import { requestStageRender, setSceneVisible, stageState } from "@/components/stage/stage-store";
import { Arrow, RollText } from "@/components/ui/roll-text";
import { artLabel, ProjectArt } from "@/components/work/project-art";
import { site } from "@/config/site";
import { education, experience } from "@/content/profile";
import { workProjects } from "@/content/projects";
import { cn } from "@/lib/cn";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

import { ChapterHeading } from "./chapter-heading";

/* ── 03 — Selected work ─────────────────────────────────────────────────── */

export function WorkSection() {
  const section = useRef<HTMLElement>(null);
  useChapter(section, "work");

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 1024px)", () => {
        gsap.utils.toArray<HTMLElement>("[data-plate]", section.current).forEach((plate) => {
          gsap.fromTo(
            plate,
            { clipPath: "inset(12% 8% 12% 8% round 14px)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 14px)",
              ease: "none",
              scrollTrigger: { trigger: plate, start: "top bottom", end: "top 35%", scrub: true },
            },
          );
          const inner = plate.querySelector("[data-plate-inner]");
          gsap.fromTo(
            inner,
            { yPercent: -4, scale: 1.09 },
            { yPercent: 4, scale: 1.09, ease: "none", scrollTrigger: { trigger: plate, scrub: true } },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: section },
  );

  return (
    <section ref={section} id="work" aria-label="Selected work" className="px-gutter relative bg-bg pt-[calc(var(--header-height)+0.25rem)] pb-(--section-space)">
      <ChapterHeading id="work" label="Selected work" note={`${String(workProjects.length).padStart(2, "0")} projects`} />
      <Reveal as="h2" className="text-display mt-14 max-w-[12ch] text-silver max-lg:mt-10">
        Selected work
      </Reveal>

      <div className="mt-(--section-space) space-y-(--section-space) max-lg:mt-12 max-lg:space-y-16">
        {workProjects.map((project, i) => {
          const flip = i % 2 === 1;
          const details = project.sections?.find((s) => s.id === "implementation" || s.id === "architecture");
          return (
            <article key={project.slug} className="grid gap-10 max-lg:gap-6 wide:grid-cols-12 wide:items-center wide:gap-12">
              <ViewTransition name={`plate-${project.slug}`} share="morph" default="none">
                <Link
                  href={`/work/${project.slug}`}
                  prefetch
                  tabIndex={-1}
                  aria-hidden
                  data-plate
                  className={cn(
                    "group/plate relative block aspect-[16/10] overflow-hidden rounded-[14px] border border-line bg-surface wide:col-span-7",
                    flip && "wide:order-2",
                  )}
                >
                  <div data-plate-inner className="absolute inset-0 transition-[filter] duration-700 group-hover/plate:brightness-110">
                    <ProjectArt project={project} sizes="(min-width: 1024px) and (min-aspect-ratio: 11/10) 58vw, 92vw" eager={i === 0} />
                  </div>
                  <span className="eyebrow absolute top-4 left-4 rounded-full bg-bg/70 px-3 py-1.5 backdrop-blur">{artLabel(project)}</span>
                </Link>
              </ViewTransition>

              <div className={cn("space-y-6 max-lg:space-y-4 wide:col-span-5", flip && "wide:order-1")}>
                <p className="eyebrow numeric flex gap-4">
                  <span className="text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {project.year && <span>{project.year}</span>}
                </p>
                <h3 className="text-headline text-fg">
                  <ViewTransition name={`title-${project.slug}`} share="morph" default="none">
                    <Link href={`/work/${project.slug}`} prefetch className="inline-block transition-colors duration-500 hover:text-silver">
                      {project.name}
                    </Link>
                  </ViewTransition>
                </h3>
                {project.summary ? (
                  <p className="max-w-[40ch] text-lead text-fg-muted">{project.summary}</p>
                ) : (
                  <p className="eyebrow">Details forthcoming</p>
                )}
                {details?.points && (
                  <ul className="space-y-2 border-l border-line pl-5 text-fg-muted">
                    {details.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
                {project.stack && (
                  <>
                    <p className="eyebrow max-lg:hidden">{project.stack.join("  /  ")}</p>
                    <ul className="hidden flex-wrap gap-2 max-lg:flex">
                      {project.stack.map((item) => (
                        <li key={item} className="rounded-full border border-line px-3 py-1.5 font-mono text-micro text-fg-muted">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <Link href={`/work/${project.slug}`} prefetch className="group flex w-fit max-w-full items-center gap-3 rounded-full border border-line-strong px-5 py-2.5 text-caption text-fg transition-colors duration-500 hover:border-fg-muted max-lg:min-h-11">
                  <RollText>{project.confidential ? "Read the brief" : "Read the case study"}</RollText>
                  <Arrow />
                </Link>
                {project.links?.map((link) => (
                  <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="group flex w-fit max-w-full items-center gap-2 text-caption text-fg max-lg:min-h-11">
                    <RollText className="touch-wrap">{link.label}</RollText>
                    <Arrow direction="up-right" className="shrink-0" />
                  </a>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ── 06 — Experience ────────────────────────────────────────────────────── */

export function ExperienceSection() {
  const section = useRef<HTMLElement>(null);
  useChapter(section, "experience");
  return (
    <section ref={section} id="experience" aria-label="Experience" className="px-gutter relative border-t border-line bg-bg pt-[calc(var(--header-height)+0.25rem)] pb-(--section-space)">
      <ChapterHeading id="experience" label="Experience & education" />
      <div className="mt-14 grid gap-16 max-lg:mt-10 max-lg:gap-10 wide:grid-cols-12">
        <Reveal
          as="h2"
          className="text-[clamp(3rem,1.2rem+4.4vw,7rem)] leading-[0.94] font-medium tracking-tighter text-silver wide:sticky wide:top-32 wide:col-span-5 wide:self-start"
        >
          Experience <span className="font-serif text-fg italic">&amp; education</span>
        </Reveal>
        <div className="wide:col-span-7">
          <ol className="relative space-y-14 border-l border-line pl-8 max-lg:space-y-10 max-lg:pl-6">
            {experience.map((entry) => (
              <li key={entry.role + entry.org} className="relative space-y-3">
                <span aria-hidden className="absolute top-2 -left-[2.3rem] size-2 rounded-full border border-fg-muted bg-bg max-lg:-left-[1.7rem]" />
                <p className="eyebrow numeric">{entry.period}</p>
                <h3 className="text-title text-fg">{entry.role}</h3>
                <p className="text-fg-muted">{entry.org}</p>
                <ul className="space-y-2 pt-2 text-fg-muted">
                  {entry.points.map((point) => (
                    <li key={point} className="max-w-[60ch]">
                      {point}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
            <li className="relative space-y-3">
              <span aria-hidden className="absolute top-2 -left-[2.3rem] size-2 rounded-full bg-accent max-lg:-left-[1.7rem]" />
              <p className="eyebrow numeric">{education.period}</p>
              <h3 className="text-title text-fg">{education.degree}</h3>
              <p className="text-fg-muted">{education.school}</p>
              <p className="eyebrow pt-2 leading-relaxed">{education.details.join("  ·  ")}</p>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ── 07 — Contact ───────────────────────────────────────────────────────── */

export function ContactSection() {
  const section = useRef<HTMLElement>(null);
  useChapter(section, "contact");

  useGSAP(
    () => {
      const el = section.current;
      if (!el) return;
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => setSceneVisible("contact", self.isActive),
      });
      ScrollTrigger.create({
        trigger: el,
        start: "top bottom",
        end: "bottom bottom",
        onUpdate: (self) => {
          stageState.contactProgress = self.progress;
          requestStageRender();
        },
      });
    },
    { scope: section },
  );

  return (
    <section ref={section} id="contact" aria-label="Contact" className="relative h-[170svh] max-lg:h-auto">
      <div className="pin-screen px-gutter sticky top-0 flex h-svh flex-col justify-between pt-[calc(var(--header-height)+0.25rem)] pb-8 max-lg:relative max-lg:h-auto max-lg:min-h-svh max-lg:justify-start max-lg:pb-[max(2rem,env(safe-area-inset-bottom))]">
        <ChapterHeading id="contact" label="Contact" />
        <div data-contact-stage-slot aria-hidden className="hidden w-full shrink-0 max-lg:mt-4 max-lg:block max-lg:h-[min(20svh,10.5rem)]" />
        <div className="space-y-10 max-lg:mt-6 max-lg:space-y-8">
          <Reveal as="h2" className="text-display max-w-[13ch] text-silver">
            Let&rsquo;s build something that <span className="font-serif text-fg italic">matters.</span>
          </Reveal>
          <a href={`mailto:${site.contact.email}`} className="group flex w-fit max-w-full items-center gap-3 text-[clamp(1.25rem,0.6rem+3.4vw,var(--text-title))] text-fg max-lg:-my-1 max-lg:py-1 max-lg:text-[1.05rem] sm:gap-4">
            <RollText className="touch-wrap">{site.contact.email}</RollText>
            <Arrow direction="up-right" className="shrink-0 text-accent" />
          </a>
          <ul className="flex flex-wrap gap-x-8 gap-y-2">
            {site.contact.profiles.map((profile) => (
              <li key={profile.label}>
                <a href={profile.href} target="_blank" rel="noreferrer" className="group eyebrow flex items-center gap-2 text-fg-muted hover:text-fg max-lg:-my-3 max-lg:py-3">
                  <RollText>{profile.label}</RollText>
                  <Arrow direction="up-right" />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div data-launcher-clear className="flex items-center justify-between border-t border-line pt-4 max-lg:mt-auto">
          <p className="eyebrow">
            © {site.year} {site.name}
          </p>
          <button type="button" onClick={() => scrollToTarget(0)} className="group eyebrow flex items-center gap-2 text-fg-muted hover:text-fg max-lg:-my-3 max-lg:py-3">
            <RollText>Back to top</RollText>
            <Arrow direction="up" />
          </button>
        </div>
      </div>
    </section>
  );
}
