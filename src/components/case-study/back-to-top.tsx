"use client";

import { scrollToTarget } from "@/components/experience/smooth-scroll";
import { Arrow, RollText } from "@/components/ui/roll-text";

export function BackToTop() {
  return (
    <button type="button" onClick={() => scrollToTarget(0)} className="group eyebrow flex items-center gap-2 text-fg-muted hover:text-fg max-lg:min-h-11">
      <RollText>Back to top</RollText>
      <Arrow direction="up" />
    </button>
  );
}
