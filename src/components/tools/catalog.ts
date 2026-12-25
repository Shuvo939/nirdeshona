import {
  Banknote,
  Cake,
  Calculator,
  CalendarDays,
  FileImage,
  FileText,
  FileUser,
  GraduationCap,
  ImageDown,
  Keyboard,
  LandPlot,
  MailOpen,
  Percent,
  QrCode,
  Timer,
  type LucideIcon,
} from "@/components/icons";

import type { ToolSlug } from "@/lib/tools/slugs";

export type ToolKey = "gpa" | "cgpa" | "words" | "clock" | "typing" | "resizer" | "cv" | "letter" | "age" | "amount" | "land" | "qr" | "imgpdf" | "percent" | "bdate";
export type ToolCat = "study" | "jobs" | "money" | "everyday";
export const TOOL_CATS: ToolCat[] = ["study", "jobs", "money", "everyday"];

export type ToolInfo = { slug: ToolSlug; key: ToolKey; icon: LucideIcon; cat: ToolCat; isNew?: boolean };

/** Client-safe list of the tools (no components), for the hub, search and related links. */
export const TOOL_CATALOG: ToolInfo[] = [
  { slug: "cv-maker", key: "cv", icon: FileUser, cat: "jobs" },
  { slug: "age-calculator", key: "age", icon: Cake, cat: "jobs", isNew: true },
  { slug: "photo-resizer", key: "resizer", icon: ImageDown, cat: "jobs" },
  { slug: "image-to-pdf", key: "imgpdf", icon: FileImage, cat: "jobs", isNew: true },
  { slug: "letter-maker", key: "letter", icon: MailOpen, cat: "jobs" },
  { slug: "gpa-calculator", key: "gpa", icon: Calculator, cat: "study" },
  { slug: "cgpa-calculator", key: "cgpa", icon: GraduationCap, cat: "study" },
  { slug: "typing-practice", key: "typing", icon: Keyboard, cat: "study" },
  { slug: "word-counter", key: "words", icon: FileText, cat: "study" },
  { slug: "taka-in-words", key: "amount", icon: Banknote, cat: "money", isNew: true },
  { slug: "percentage-calculator", key: "percent", icon: Percent, cat: "money", isNew: true },
  { slug: "land-converter", key: "land", icon: LandPlot, cat: "money", isNew: true },
  { slug: "bangla-date", key: "bdate", icon: CalendarDays, cat: "everyday", isNew: true },
  { slug: "qr-code-generator", key: "qr", icon: QrCode, cat: "everyday", isNew: true },
  { slug: "stopwatch-timer", key: "clock", icon: Timer, cat: "everyday" },
];

/** Same category first, then the rest; never the tool itself. */
export function relatedTools(slug: string, max = 6): ToolInfo[] {
  const me = TOOL_CATALOG.find((x) => x.slug === slug);
  const others = TOOL_CATALOG.filter((x) => x.slug !== slug);
  return [...others.filter((x) => x.cat === me?.cat), ...others.filter((x) => x.cat !== me?.cat)].slice(0, max);
}
