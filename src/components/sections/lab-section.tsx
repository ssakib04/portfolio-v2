"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";

import { useChapter } from "@/components/experience/chapter";
import { Playground, type PlaygroundName } from "@/components/lab/playground";
import { Reveal } from "@/components/motion/reveal";
import { Arrow } from "@/components/ui/roll-text";
import { labNotes } from "@/content/profile";
import { labProjects } from "@/content/projects";
import { cn } from "@/lib/cn";
import { ScrollTrigger } from "@/lib/gsap";

import { ChapterHeading } from "./chapter-heading";

type LabEntry = { id: string; name: string; detail: string; source: string; slug?: string; playground?: PlaygroundName };

const entries: LabEntry[] = [
  ...labProjects.map((p, i) => ({
    id: `EXP-${String(i + 1).padStart(2, "0")}`,
    name: p.name,
    detail: p.stack?.join(" · ") ?? "",
    source: p.year ?? "",
    slug: p.slug,
  })),
  ...labNotes,
  { id: "EXP-05", name: "Lattice Core", detail: "three.js · custom shaders", source: "This page's opening sculpture" },
  {
    id: "EXP-06",
    name: "Density clustering",
    detail: "DBSCAN · canvas",
    source: "Built for this page, after Product Intelligence",
    playground: "density",
  },
];

const ROW =
  "grid grid-cols-[5rem_1fr] gap-x-6 gap-y-1 px-6 py-6 max-lg:grid-cols-[4.5rem_minmax(0,1fr)] max-lg:gap-x-3 max-lg:px-4 wide:grid-cols-[6rem_1.4fr_1fr_1fr_9rem] wide:items-baseline";

/* ── 05 — Laboratory ────────────────────────────────────────────────────── */

/**
 * A log of experiments. Rows with a case study link to it; rows with a
 * playground open it in place, so the experiment runs right here.
 */
export function LabSection() {
  const section = useRef<HTMLElement>(null);
  useChapter(section, "laboratory");

  return (
    <section
      ref={section}
      id="laboratory"
      aria-label="Laboratory"
      className="px-gutter relative bg-bg bg-[linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] bg-size-[64px_64px] pt-[calc(var(--header-height)+0.25rem)] pb-(--section-space)"
    >
      <ChapterHeading id="laboratory" label="Laboratory" note="Experiments · prototypes" />
      <Reveal as="h2" className="text-display mt-14 font-serif text-fg italic max-lg:mt-10">
        Laboratory
      </Reveal>
      <p className="mt-6 max-w-[48ch] text-lead text-fg-muted">
        Small experiments and the ideas behind larger work. Some of them run here, in your browser.
      </p>
      <ul className="mt-16 divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-bg/80 backdrop-blur max-lg:mt-10">
        {entries.map((entry) => (
          <LabRow key={entry.id} entry={entry} />
        ))}
      </ul>
    </section>
  );
}

function LabRow({ entry }: { entry: LabEntry }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const panelId = `${entry.id.toLowerCase()}-playground`;
  const href = entry.slug && `/work/${entry.slug}`;

  // Positions below the row change as it opens; re-measure once it settles.
  useEffect(() => {
    if (!mounted) return;
    const timer = setTimeout(() => ScrollTrigger.refresh(), 1000);
    return () => clearTimeout(timer);
  }, [open, mounted]);

  const cells = (
    <>
      <span className="eyebrow numeric text-accent">{entry.id}</span>
      <span className="flex items-baseline gap-3 text-title text-fg">
        {href ? (
          <ViewTransition name={`title-${entry.slug}`} share="morph" default="none">
            <span className="inline-block">{entry.name}</span>
          </ViewTransition>
        ) : (
          entry.name
        )}
      </span>
      <span className="col-start-2 font-mono text-caption text-fg-muted max-lg:break-words wide:col-start-auto">{entry.detail}</span>
      <span className="eyebrow col-start-2 max-lg:[overflow-wrap:anywhere] wide:col-start-auto">{entry.source}</span>
    </>
  );

  if (href) {
    return (
      <li>
        <Link href={href} prefetch className={cn(ROW, "group transition-colors duration-500 hover:bg-fg/[0.025]")}>
          {cells}
          <span className="col-start-2 flex items-center gap-2 text-caption text-fg-muted transition-colors duration-500 group-hover:text-fg wide:col-start-auto wide:justify-end">
            Case study
            <span className="transition-[translate,color] duration-500 ease-out-expo group-hover:translate-x-1 group-hover:text-accent">
              <Arrow />
            </span>
          </span>
        </Link>
      </li>
    );
  }

  if (!entry.playground) {
    return (
      <li className={ROW}>
        {cells}
        <span aria-hidden />
      </li>
    );
  }

  return (
    <li className={cn("transition-colors duration-500", open && "bg-fg/[0.02]")}>
      <div className={ROW}>
        {cells}
        <span className="col-start-2 wide:col-start-auto wide:text-right">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => {
              setMounted(true);
              setOpen((value) => !value);
            }}
            className="group inline-flex items-center gap-2 rounded-full border border-accent/40 px-3.5 py-1.5 text-caption text-fg transition-colors duration-300 hover:border-accent max-lg:min-h-11"
          >
            <span aria-hidden className={cn("size-1.5 rounded-full bg-accent", !open && "motion-safe:animate-pulse")} />
            {open ? "Close" : "Run experiment"}
          </button>
        </span>
      </div>
      <div
        id={panelId}
        role="region"
        aria-label={`${entry.name} playground`}
        hidden={!mounted}
        className="grid transition-[grid-template-rows] duration-(--duration-cinematic) ease-out-expo"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 overflow-hidden" inert={!open}>
          <div className="px-6 pt-2 pb-8 max-lg:px-4">{mounted && <Playground name={entry.playground} />}</div>
        </div>
      </div>
    </li>
  );
}
