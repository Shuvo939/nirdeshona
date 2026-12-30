import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";
import { cvText } from "@/lib/i18n/cv-studio";
import type { Dict } from "@/lib/i18n/dict";
import { letterText } from "@/lib/i18n/letter-studio";
import { packText } from "@/lib/i18n/pack";
import { pdfText } from "@/lib/i18n/pdf-studio";
import { photoText } from "@/lib/i18n/photo-studio";
import { resultToolText } from "@/lib/i18n/result-tools";
import { textStudioText } from "@/lib/i18n/text-studio";
import type { ToolSlug } from "@/lib/tools/slugs";

import { AgeCalculator } from "./age-calculator";
import { AmountWords } from "./amount-words";
import { BanglaDate } from "./bangla-date";
import { CvStudio } from "./cv/cv-studio";
import { LandConverter } from "./land-converter";
import { CoverStudio } from "./letters/cover-studio";
import { LettersHome } from "./letters/letters-home";
import { PackStudio } from "./pack/pack-studio";
import { PdfStudio, type PdfJob } from "./pdf/pdf-studio";
import { PercentCalculator } from "./percent-calculator";
import { ManyPhotos } from "./photo/many-photos";
import { PhotoStudio } from "./photo/photo-studio";
import { QrGenerator } from "./qr-generator";
import { BoardStudio } from "./results/board-studio";
import { UniStudio } from "./results/uni-studio";
import { Stopwatches } from "./stopwatch";
import { BijoyStudio } from "./text/bijoy-studio";
import { CompareStudio } from "./text/compare-studio";
import { PhotoText } from "./text/photo-text";
import { RefStudio } from "./text/ref-studio";
import { TextStudio } from "./text/text-studio";
import { TypingPractice } from "./typing";

type Render = (locale: Locale, t: Dict["tools"], start?: string) => ReactNode;

const RENDER: Record<ToolSlug, Render> = {
  "gpa-calculator": (l) => <BoardStudio locale={l} L={resultToolText(l)} />,
  "cgpa-calculator": (l) => <UniStudio locale={l} L={resultToolText(l)} />,
  "word-counter": (l, _, start) => {
    const p = { locale: l, L: textStudioText(l) };
    return start === "bijoy" ? <BijoyStudio {...p} /> : start === "compare" ? <CompareStudio {...p} /> : start === "photo" ? <PhotoText {...p} /> : start === "refs" ? <RefStudio {...p} /> : <TextStudio {...p} />;
  },
  "stopwatch-timer": (l, t) => <Stopwatches locale={l} t={t} />,
  "typing-practice": (l, t) => <TypingPractice locale={l} t={t} />,
  "photo-resizer": (l, _, start) =>
    start === "many" || start === "convert" ? (
      <ManyPhotos start={start} locale={l} T={photoText(l)} key={start} />
    ) : (
      <PhotoStudio job={start === "passport" || start === "signature" || start === "background" ? start : "resize"} locale={l} T={photoText(l)} key={start ?? "resize"} />
    ),
  "cv-maker": (l, _, start) => <CvStudio kind={start === "biodata" || start === "letter" ? start : "cv"} locale={l} T={cvText(l)} key={start ?? "cv"} />,
  "letter-maker": (l, _, start) => (start === "pack" ? <PackStudio locale={l} L={packText(l)} /> : start === "cover" ? <CoverStudio locale={l} kinds={{ bn: letterText("bn").c.kinds, en: letterText("en").c.kinds }} T={letterText(l)} C={cvText(l)} /> : <LettersHome locale={l} T={letterText(l)} />),
  "age-calculator": (l, t) => <AgeCalculator locale={l} t={t} />,
  "taka-in-words": (l, t) => <AmountWords locale={l} t={t} />,
  "land-converter": (l, t) => <LandConverter locale={l} t={t} />,
  "qr-code-generator": (l, t) => <QrGenerator locale={l} t={t} />,
  "image-to-pdf": (l, _, start) => <PdfStudio job={(start ?? "join") as PdfJob} locale={l} T={pdfText(l)} key={start} />,
  "percentage-calculator": (l, t) => <PercentCalculator locale={l} t={t} />,
  "bangla-date": (l, t) => <BanglaDate locale={l} t={t} />,
};

/** The working part of a task. `start`: which of its settings it opens with. */
export const renderTool = (tool: ToolSlug, locale: Locale, t: Dict["tools"], start?: string): ReactNode => RENDER[tool](locale, t, start);
