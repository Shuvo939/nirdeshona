import { Calculator, FileText, FileUser, MailOpen, GraduationCap, ImageDown, Keyboard, Timer, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";

import { BoardGpa } from "./board-gpa";
import { CgpaCalculator } from "./cgpa";
import { CvMaker } from "./cv-maker";
import { LetterMaker } from "./letter-maker";
import { PhotoResizer } from "./photo-resizer";
import { Stopwatches } from "./stopwatch";
import { TypingPractice } from "./typing";
import { WordCounter } from "./word-counter";

import type { TOOL_SLUGS } from "@/lib/tools/slugs";

type Key = "gpa" | "cgpa" | "words" | "clock" | "typing" | "resizer" | "cv" | "letter";

/** Every free tool: its address, icon, strings and component. */
export const TOOLS: { slug: (typeof TOOL_SLUGS)[number]; key: Key; icon: LucideIcon; render: (locale: Locale, t: Dict["tools"]) => ReactNode }[] = [
  { slug: "gpa-calculator", key: "gpa", icon: Calculator, render: (l, t) => <BoardGpa locale={l} t={t} /> },
  { slug: "cgpa-calculator", key: "cgpa", icon: GraduationCap, render: (l, t) => <CgpaCalculator locale={l} t={t} /> },
  { slug: "word-counter", key: "words", icon: FileText, render: (l, t) => <WordCounter locale={l} t={t} /> },
  { slug: "stopwatch-timer", key: "clock", icon: Timer, render: (l, t) => <Stopwatches locale={l} t={t} /> },
  { slug: "typing-practice", key: "typing", icon: Keyboard, render: (l, t) => <TypingPractice locale={l} t={t} /> },
  { slug: "photo-resizer", key: "resizer", icon: ImageDown, render: (l, t) => <PhotoResizer locale={l} t={t} /> },
  { slug: "cv-maker", key: "cv", icon: FileUser, render: (l, t) => <CvMaker locale={l} t={t} /> },
  { slug: "letter-maker", key: "letter", icon: MailOpen, render: (l, t) => <LetterMaker locale={l} t={t} /> },
];
