"use client";

import Link from "next/link";
import { Constellation } from "@/components/constellation/constellation";
import { activateProps, setActiveNode, useActiveNode, useLitNodes } from "@/components/constellation/constellation-store";
import { useEffect, useRef, useState } from "react";

import { useChapter } from "@/components/experience/chapter";
import { Reveal } from "@/components/motion/reveal";
import { Arrow } from "@/components/ui/roll-text";
import { constellation, constellationProjects, ids } from "@/content/constellation";
import { capabilities } from "@/content/profile";
import { cn } from "@/lib/cn";

import { ChapterHeading } from "./chapter-heading";

const labelOf = new Map(constellation.nodes.map((n) => [n.id, n.label]));
const hrefOf = new Map(constellation.nodes.map((n) => [n.id, n.href]));

function neighboursOf(id: string) {
  return constellation.edges.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));
}

/** Plain-language description of what the active node connects to. */
function describe(id: string | null) {
  if (!id) return "Hover or focus any skill, group or project to trace its connections.";
  const neighbours = neighboursOf(id);
  const projects = neighbours.filter((n) => n.startsWith("project:")).map((n) => labelOf.get(n));
  const skills = neighbours.filter((n) => n.startsWith("skill:")).map((n) => labelOf.get(n));
  const group = neighbours.find((n) => n.startsWith("group:"));
  const name = labelOf.get(id);
  if (id.startsWith("project:")) return `${name} — uses ${skills.join(", ")}.`;
  if (id.startsWith("group:")) return `${name} — ${skills.length} skills.`;
  return `${name} — ${group ? labelOf.get(group) : ""}${projects.length ? `; used in ${projects.join(", ")}` : ""}.`;
}

function ConnectedWork({
  linked,
  empty,
}: {
  linked: Array<{ id: string; label: string; href?: string }>;
  empty: string;
}) {
  return (
    <div className="lg:hidden">
      <p className="eyebrow">Connected work</p>
      {linked.length ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {linked.map((project) => {
            const chip =
              "group inline-flex min-h-11 items-center gap-2 rounded-full border border-accent/60 px-3.5 py-2 text-caption text-fg";
            return (
              <li key={project.id}>
                {project.href ? (
                  <Link href={project.href} className={chip}>
                    <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                    {project.label}
                    <Arrow />
                  </Link>
                ) : (
                  <span className={chip}>
                    <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                    {project.label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 font-mono text-micro text-fg-muted">{empty}</p>
      )}
    </div>
  );
}

function connectedProjects(id: string | null) {
  if (!id) return [];
  const idsToShow = id.startsWith("project:")
    ? [id]
    : id.startsWith("group:")
      ? [...new Set(neighboursOf(id).flatMap((skill) => neighboursOf(skill).filter((n) => n.startsWith("project:"))))]
      : neighboursOf(id).filter((n) => n.startsWith("project:"));
  return idsToShow.map((projectId) => ({
    id: projectId,
    label: labelOf.get(projectId) ?? projectId,
    href: hrefOf.get(projectId),
  }));
}

/* ── 04 — Engineering ───────────────────────────────────────────────────── */

export function EngineeringSection() {
  const section = useRef<HTMLElement>(null);
  useChapter(section, "engineering");
  const [desktopGraph, setDesktopGraph] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktopGraph(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Touch has no hover-out. A tap outside the chips clears the trace.
  useEffect(() => {
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;
      const target = event.target as Element | null;
      if (target?.closest("#engineering button, #engineering a, #engineering svg")) return;
      setActiveNode(null);
    };
    window.addEventListener("pointerup", onUp);
    return () => window.removeEventListener("pointerup", onUp);
  }, []);
  const lit = useLitNodes();
  const active = useActiveNode();
  const state = (id: string) => (!lit ? "idle" : lit.has(id) ? "lit" : "dim");
  const linked = connectedProjects(active);

  return (
    <section
      ref={section}
      id="engineering"
      aria-label="Engineering"
      className="px-gutter relative border-t border-line bg-surface pt-[calc(var(--header-height)+0.25rem)] pb-(--section-space)"
    >
      <ChapterHeading id="engineering" label="Engineering" note="Capabilities" />
      <div className="mt-14 grid gap-12 max-lg:mt-10 max-lg:gap-8 wide:grid-cols-12 wide:gap-10">
        <div className="wide:col-span-5">
          <Reveal as="h2" className="text-display max-w-[14ch] text-silver">
            Systems, end to end.
          </Reveal>
          <p className="mt-6 max-w-[42ch] text-lead text-fg-muted">
            Every skill here is tied to the work that used it. Trace any of them.
          </p>
          <p className="mt-4 hidden max-w-[42ch] font-mono text-micro text-fg-muted max-lg:block">
            Tap a skill, group or project to see what it connects to.
          </p>

          <ol
            className="mt-12 divide-y divide-line border-y border-line max-lg:mt-8"
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") setActiveNode(null);
            }}
          >
            {capabilities.map((group, i) => {
              const gid = ids.group(group.id);
              return (
                <li key={group.id} className="space-y-4 py-6 max-lg:space-y-3 max-lg:py-5">
                  <button
                    type="button"
                    {...activateProps(gid)}
                    className={cn(
                      "flex items-baseline gap-4 text-left transition-opacity duration-500 max-lg:min-h-11 max-lg:items-center max-lg:py-1",
                      state(gid) === "dim" && "opacity-35",
                    )}
                  >
                    <span className="eyebrow numeric text-accent">E·{String(i + 1).padStart(2, "0")}</span>
                    <span className="text-title text-fg">{group.title}</span>
                  </button>
                  <ul className="flex flex-wrap gap-2 pl-12 max-lg:pl-0">
                    {group.items.map((item) => {
                      const sid = ids.skill(item);
                      const s = state(sid);
                      return (
                        <li key={item}>
                          <button
                            type="button"
                            {...activateProps(sid)}
                            className={cn(
                              "rounded-full border px-3 py-1 font-mono text-micro transition-[color,border-color,opacity] duration-300 max-lg:min-h-11 max-lg:px-3.5 max-lg:py-2",
                              s === "lit" ? "border-fg-muted text-fg" : "border-line text-fg-muted hover:text-fg",
                              s === "dim" && "opacity-35",
                              sid === active && "border-accent",
                            )}
                          >
                            {item}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {active && (active === gid || group.items.some((item) => ids.skill(item) === active)) && (
                    <ConnectedWork linked={linked} empty={describe(active)} />
                  )}
                </li>
              );
            })}
          </ol>

          <div className="mt-8 space-y-4">
            <p className="eyebrow">Projects</p>
            <ul
              className="flex flex-wrap gap-2"
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") setActiveNode(null);
              }}
            >
              {constellationProjects.map((project) => {
                const s = state(project.id);
                const chip = cn(
                  "group inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-caption transition-[color,border-color,opacity] duration-300 max-lg:min-h-11 max-lg:py-2",
                  s === "lit" ? "border-accent/60 text-fg" : "border-line-strong text-fg-muted hover:text-fg",
                  s === "dim" && "opacity-35",
                );
                return (
                  <li key={project.id}>
                    {project.href ? (
                      <Link href={project.href} {...activateProps(project.id)} className={chip}>
                        <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                        {project.label}
                        <span className="transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5">
                          <Arrow />
                        </span>
                      </Link>
                    ) : (
                      <button type="button" {...activateProps(project.id)} className={chip}>
                        <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                        {project.label}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            {active?.startsWith("project:") && <ConnectedWork linked={linked} empty={describe(active)} />}
          </div>
        </div>

        {/* Tall screens: a compact panel that stays in view while the list scrolls beneath it.
            Wide: the column runs on into the section's bottom space, so the sticky graph is
            still whole while the last projects are in view. Hidden below 1024px. */}
        {desktopGraph && (
          <div className="sticky top-(--header-height) z-10 -mx-(--gutter) order-first self-start border-b border-line bg-surface/95 px-(--gutter) pb-3 backdrop-blur wide:static wide:order-none wide:col-span-7 wide:mx-0 wide:-mb-[calc(var(--section-space)*0.8)] wide:self-stretch wide:border-0 wide:bg-transparent wide:px-0 wide:pb-0 wide:backdrop-blur-none">
            <div className="wide:sticky wide:top-[calc(var(--header-height)+1rem)]">
              <Constellation className="h-[36svh] w-full wide:h-[calc(100svh-var(--header-height)-6rem)]" />
              <p aria-live="polite" className="mt-2 min-h-[2.6em] max-w-[56ch] font-mono text-micro text-fg-muted wide:mt-4 wide:min-h-[3em] wide:text-caption">
                {describe(active)}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
