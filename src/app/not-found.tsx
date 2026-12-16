import Link from "next/link";

import { Arrow, RollText } from "@/components/ui/roll-text";

export default function NotFound() {
  return (
    <section className="px-gutter flex min-h-svh flex-col justify-center gap-10 pt-(--header-height)">
      <p className="eyebrow numeric">
        <span className="text-accent">404</span>
        <span className="mx-2 text-fg-subtle">—</span>
        Not found
      </p>
      <h1 className="text-display max-w-[14ch] text-silver">
        This room isn&rsquo;t part of the <span className="font-serif text-fg italic">exhibition.</span>
      </h1>
      <Link href="/" className="group flex w-fit items-center gap-3 rounded-full border border-line-strong px-5 py-2.5 text-caption text-fg hover:border-fg-muted max-lg:min-h-11">
        <RollText>Return to the opening</RollText>
        <Arrow />
      </Link>
    </section>
  );
}
