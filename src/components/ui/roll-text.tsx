import { cn } from "@/lib/cn";

/**
 * Hover/focus text roll: the label slides up and an identical copy rises into
 * its place. Pure CSS; the copy is hidden from assistive technology.
 * Must sit inside an element with the `group` class.
 */
export function RollText({ children, className }: { children: string; className?: string }) {
  return (
    <span className={cn("relative inline-flex overflow-hidden", className)}>
      <span className="inline-block transition-transform duration-500 ease-out-expo group-hover:-translate-y-full group-focus-visible:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 inline-block translate-y-full transition-transform duration-500 ease-out-expo group-hover:translate-y-0 group-focus-visible:translate-y-0"
      >
        {children}
      </span>
    </span>
  );
}

export function Arrow({ className, direction = "right" }: { className?: string; direction?: "right" | "up" | "up-right" }) {
  const rotate = direction === "up" ? -90 : direction === "up-right" ? -45 : 0;
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className={cn("size-[1em]", className)}
      style={{ rotate: `${rotate}deg` }}
    >
      <path d="M2 8h11M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}
