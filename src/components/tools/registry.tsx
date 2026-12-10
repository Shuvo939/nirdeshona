import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";
import type { Dict } from "@/lib/i18n/dict";
import type { ToolSlug } from "@/lib/tools/slugs";

import { AgeCalculator } from "./age-calculator";
import { AmountWords } from "./amount-words";
import { BanglaDate } from "./bangla-date";
import { BoardGpa } from "./board-gpa";
import { TOOL_CATALOG, type ToolInfo } from "./catalog";
import { CgpaCalculator } from "./cgpa";
import { CvMaker } from "./cv-maker";
import { ImageToPdf } from "./image-to-pdf";
import { LandConverter } from "./land-converter";
import { LetterMaker } from "./letter-maker";
import { PercentCalculator } from "./percent-calculator";
import { PhotoResizer } from "./photo-resizer";
import { QrGenerator } from "./qr-generator";
import { Stopwatches } from "./stopwatch";
import { TypingPractice } from "./typing";
import { WordCounter } from "./word-counter";

type Render = (locale: Locale, t: Dict["tools"]) => ReactNode;

const RENDER: Record<ToolSlug, Render> = {
  "gpa-calculator": (l, t) => <BoardGpa locale={l} t={t} />,
  "cgpa-calculator": (l, t) => <CgpaCalculator locale={l} t={t} />,
  "word-counter": (l, t) => <WordCounter locale={l} t={t} />,
  "stopwatch-timer": (l, t) => <Stopwatches locale={l} t={t} />,
  "typing-practice": (l, t) => <TypingPractice locale={l} t={t} />,
  "photo-resizer": (l, t) => <PhotoResizer locale={l} t={t} />,
  "cv-maker": (l, t) => <CvMaker locale={l} t={t} />,
  "letter-maker": (l, t) => <LetterMaker locale={l} t={t} />,
  "age-calculator": (l, t) => <AgeCalculator locale={l} t={t} />,
  "taka-in-words": (l, t) => <AmountWords locale={l} t={t} />,
  "land-converter": (l, t) => <LandConverter locale={l} t={t} />,
  "qr-code-generator": (l, t) => <QrGenerator locale={l} t={t} />,
  "image-to-pdf": (l, t) => <ImageToPdf locale={l} t={t} />,
  "percentage-calculator": (l, t) => <PercentCalculator locale={l} t={t} />,
  "bangla-date": (l, t) => <BanglaDate locale={l} t={t} />,
};

/** Every free tool: catalog entry plus its component. */
export const TOOLS: (ToolInfo & { render: Render })[] = TOOL_CATALOG.map((x) => ({ ...x, render: RENDER[x.slug] }));
