import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { cn } from "@/lib/cn";

/**
 * Design-system specimen: a visual check of tokens and type.
 * Available in development only; returns 404 in production builds.
 */
export const metadata: Metadata = {
  title: "System",
  robots: { index: false, follow: false },
};

const surfaces = [
  ["void · bg", "bg-bg"],
  ["obsidian · surface", "bg-surface"],
  ["graphite · surface-strong", "bg-surface-strong"],
] as const;

const inks = [
  ["silver · fg", "bg-fg"],
  ["mist · fg-muted", "bg-fg-muted"],
  ["fg-subtle", "bg-fg-subtle"],
  ["electric · accent", "bg-accent"],
] as const;

const typeScale = [
  ["colossal", "text-colossal"],
  ["display", "text-display"],
  ["headline", "text-headline"],
  ["title", "text-title"],
  ["lead", "text-lead"],
  ["body", "text-body"],
  ["caption", "text-caption"],
] as const;

export default function SystemPage() {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="px-gutter mx-auto max-w-(--container-stage) space-y-(--section-space) pt-[calc(var(--header-height)+4rem)] pb-32">
      <Section index="01" label="Colour · Grounds">
        <div className="grid grid-cols-2 gap-px bg-line md:grid-cols-3">
          {surfaces.map(([name, cls]) => (
            <Swatch key={name} name={name} className={cls} />
          ))}
        </div>
      </Section>

      <Section index="02" label="Colour · Inks & Signal">
        <div className="grid grid-cols-2 gap-px bg-line md:grid-cols-4">
          {inks.map(([name, cls]) => (
            <Swatch key={name} name={name} className={cls} />
          ))}
        </div>
      </Section>

      <Section index="03" label="Type scale · Geist">
        <div className="divide-y divide-line">
          {typeScale.map(([name, cls]) => (
            <div key={name} className="grid gap-4 py-6 md:grid-cols-[10rem_1fr] md:items-baseline">
              <span className="eyebrow">{name}</span>
              <p className={cn(cls, "truncate font-display")}>Systems of intelligence</p>
            </div>
          ))}
        </div>
      </Section>

      <Section index="04" label="Voices">
        <div className="grid gap-12 md:grid-cols-3">
          <div className="space-y-3">
            <span className="eyebrow">Display · silver</span>
            <p className="text-headline text-silver">Depth &amp; light</p>
          </div>
          <div className="space-y-3">
            <span className="eyebrow">Serif · italic accent</span>
            <p className="font-serif text-headline italic tracking-tight text-fg-muted">in motion</p>
          </div>
          <div className="space-y-3">
            <span className="eyebrow">Mono · metadata</span>
            <p className="numeric font-mono text-caption text-fg-subtle">
              00:01:24:16 — 51.5072° N, 0.1276° W
            </p>
          </div>
        </div>
      </Section>
    </div>
  );
}

function Section({ index, label, children }: { index: string; label: string; children: React.ReactNode }) {
  return (
    <section className="space-y-8">
      <header className="flex items-baseline gap-4 border-b border-line pb-4">
        <span className="eyebrow numeric text-accent">{index}</span>
        <h2 className="eyebrow text-fg-muted">{label}</h2>
      </header>
      {children}
    </section>
  );
}

function Swatch({ name, className }: { name: string; className: string }) {
  return (
    <div className="bg-bg">
      <div className={cn("aspect-[4/3] border border-line", className)} />
      <p className="eyebrow p-3">{name}</p>
    </div>
  );
}
