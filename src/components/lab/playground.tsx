"use client";

import dynamic from "next/dynamic";

export type PlaygroundName = "kmeans" | "density";

function Loading() {
  return (
    <div className="space-y-4" aria-busy>
      <p className="eyebrow">Loading experiment…</p>
      <div className="aspect-[4/3] animate-pulse rounded-[12px] border border-line bg-surface/60 sm:aspect-[16/8] motion-reduce:animate-none" />
    </div>
  );
}

const PLAYGROUNDS = {
  kmeans: dynamic(() => import("./kmeans-playground"), { ssr: false, loading: Loading }),
  density: dynamic(() => import("./density-playground"), { ssr: false, loading: Loading }),
} as const;

/** A lab playground, loaded only when someone opens it. */
export function Playground({ name }: { name: PlaygroundName }) {
  const Component = PLAYGROUNDS[name];
  return <Component />;
}
