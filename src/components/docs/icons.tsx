import {
  BookOpenText,
  Code2,
  GraduationCap,
  PenLine,
  Presentation,
  Rocket,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "@/components/icons";

import type { DocSection } from "@/lib/docs/sections";

/** One icon and a soft tint per documentation section. */
export const SECTION_ICON: Record<
  DocSection["icon"],
  { icon: LucideIcon; tint: string }
> = {
  rocket: { icon: Rocket, tint: "bg-primary/10 text-primary" },
  graduation: { icon: GraduationCap, tint: "bg-success-soft text-success" },
  presentation: { icon: Presentation, tint: "bg-warning-soft text-warning" },
  sparkles: { icon: Sparkles, tint: "bg-accent-soft text-accent" },
  pen: { icon: PenLine, tint: "bg-primary/10 text-primary" },
  shield: { icon: ShieldCheck, tint: "bg-success-soft text-success" },
  code: { icon: Code2, tint: "bg-warning-soft text-warning" },
};

export const DocsMark = BookOpenText;
