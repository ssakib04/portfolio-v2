import { chapterNumber, chapterTotal, type ChapterId } from "@/config/site";
import { cn } from "@/lib/cn";

/** The hairline row that opens every chapter: number and name, with a right-hand note. */
export function ChapterHeading({
  id,
  label,
  note,
  className,
}: {
  id: ChapterId;
  label: string;
  note?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline justify-between gap-6 border-t border-line pt-4", className)}>
      <p className="eyebrow">
        <span className="numeric text-accent">{chapterNumber(id)}</span>
        <span className="mx-2 text-fg-subtle">—</span>
        {label}
      </p>
      <p className="eyebrow numeric hidden sm:block">{note ?? `${chapterNumber(id)} / ${chapterTotal}`}</p>
    </div>
  );
}
