import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { CLUSTER_COLORS, SHAPES, type Shape } from "./plot";

/** The shared shell of every lab playground: plane, controls, key and a live status. */
export function PlaygroundFrame({
  title,
  note,
  status,
  readout,
  canvas,
  controls,
  legend,
}: {
  title: string;
  note: string;
  status: string;
  readout: string | null;
  canvas: ReactNode;
  controls: ReactNode;
  legend: ReactNode;
}) {
  return (
    <figure className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="eyebrow text-fg">{title}</p>
        <p className="text-caption text-fg-muted">{note}</p>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] border border-line bg-[#0b0d11] sm:aspect-[16/8]">
        {canvas}
        <span className="eyebrow pointer-events-none absolute top-3 left-3 rounded-full bg-bg/70 px-2.5 py-1 backdrop-blur">Synthetic points</span>
        <span aria-hidden className="eyebrow numeric pointer-events-none absolute right-3 bottom-3 text-fg-subtle">
          {readout ?? ""}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3">{controls}</div>
      <ul aria-label="Clusters" className="flex min-h-6 flex-wrap items-center gap-x-5 gap-y-2">
        {legend}
      </ul>
      <figcaption aria-live="polite" className="font-mono text-caption text-fg-muted">
        {status}
      </figcaption>
    </figure>
  );
}

export function PlaygroundButton({
  children,
  onClick,
  disabled,
  primary,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-full border px-4 py-2 text-caption transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-35 max-lg:min-h-11",
        primary ? "border-accent/50 text-fg hover:border-accent" : "border-line-strong text-fg-muted hover:border-fg-muted hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

const ICON_PATHS: Record<Shape, string> = {
  circle: "M6 1.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z",
  square: "M2 2h8v8H2Z",
  triangle: "M6 1 11 10H1Z",
  diamond: "M6 0.5 11.5 6 6 11.5 0.5 6Z",
  cross: "M4.5 1h3v3.5H11v3H7.5V11h-3V7.5H1v-3h3.5Z",
};

/** A legend entry: the cluster's marker shape in its colour, its name and a value. */
export function ClusterKey({ index, label, value }: { index: number; label: string; value: string }) {
  const shape = SHAPES[index % SHAPES.length];
  return (
    <li className="flex items-center gap-2 text-caption text-fg-muted">
      <svg aria-hidden viewBox="0 0 12 12" className="size-3">
        <path d={ICON_PATHS[shape]} fill={CLUSTER_COLORS[index % CLUSTER_COLORS.length]} />
      </svg>
      <span className="text-fg">{label}</span>
      <span className="numeric font-mono">{value}</span>
    </li>
  );
}
