import type { ReactNode } from "react";

import type { Locale } from "@/lib/i18n/config";
import { calcText } from "@/lib/i18n/calc-studio";
import { cvText } from "@/lib/i18n/cv-studio";
import { dailyText } from "@/lib/i18n/daily-studio";
import { letterText } from "@/lib/i18n/letter-studio";
import { packText } from "@/lib/i18n/pack";
import { pdfText } from "@/lib/i18n/pdf-studio";
import { photoText } from "@/lib/i18n/photo-studio";
import { resultToolText } from "@/lib/i18n/result-tools";
import { textStudioText } from "@/lib/i18n/text-studio";
import type { ToolSlug } from "@/lib/tools/slugs";

import { AgeTool } from "./calc/age-tool";
import { BillTool } from "./calc/bill-tool";
import { CalculatorTool } from "./calc/calculator";
import { LandTool } from "./calc/land-tool";
import { LoanTool } from "./calc/loan-tool";
import { PercentTool } from "./calc/percent-tool";
import { ProfitTool } from "./calc/profit-tool";
import { WordsTool } from "./calc/words-tool";
import { CvStudio } from "./cv/cv-studio";
import { CalendarTool } from "./daily/calendar-tool";
import { ClockTool } from "./daily/clock-tool";
import { QrStudio } from "./daily/qr/qr-studio";
import { TypingLab } from "./daily/typing/lab";
import { CoverStudio } from "./letters/cover-studio";
import { LettersHome } from "./letters/letters-home";
import { PackStudio } from "./pack/pack-studio";
import { PdfStudio, type PdfJob } from "./pdf/pdf-studio";
import { ManyPhotos } from "./photo/many-photos";
import { PhotoStudio } from "./photo/photo-studio";
import { BoardStudio } from "./results/board-studio";
import { UniStudio } from "./results/uni-studio";
import { BijoyStudio } from "./text/bijoy-studio";
import { CompareStudio } from "./text/compare-studio";
import { PhotoText } from "./text/photo-text";
import { RefStudio } from "./text/ref-studio";
import { TextStudio } from "./text/text-studio";

type Render = (locale: Locale, start?: string) => ReactNode;

const RENDER: Record<ToolSlug, Render> = {
  "gpa-calculator": (l) => <BoardStudio locale={l} L={resultToolText(l)} />,
  "cgpa-calculator": (l) => <UniStudio locale={l} L={resultToolText(l)} />,
  "word-counter": (l, start) => {
    const p = { locale: l, L: textStudioText(l) };
    return start === "bijoy" ? <BijoyStudio {...p} /> : start === "compare" ? <CompareStudio {...p} /> : start === "photo" ? <PhotoText {...p} /> : start === "refs" ? <RefStudio {...p} /> : <TextStudio {...p} />;
  },
  "stopwatch-timer": (l) => <ClockTool locale={l} L={dailyText(l)} />,
  "typing-practice": (l) => <TypingLab locale={l} L={dailyText(l)} />,
  "photo-resizer": (l, start) =>
    start === "many" || start === "convert" ? (
      <ManyPhotos start={start} locale={l} T={photoText(l)} key={start} />
    ) : (
      <PhotoStudio job={start === "passport" || start === "signature" || start === "background" ? start : "resize"} locale={l} T={photoText(l)} key={start ?? "resize"} />
    ),
  "cv-maker": (l) => <CvStudio locale={l} T={cvText(l)} />,
  "letter-maker": (l, start) => (start === "pack" ? <PackStudio locale={l} L={packText(l)} /> : start === "cover" ? <CoverStudio locale={l} kinds={{ bn: letterText("bn").c.kinds, en: letterText("en").c.kinds }} T={letterText(l)} C={cvText(l)} /> : <LettersHome locale={l} T={letterText(l)} />),
  "age-calculator": (l) => <AgeTool locale={l} L={calcText(l)} />,
  "taka-in-words": (l, start) => (start === "bill" ? <BillTool locale={l} L={calcText(l)} /> : <WordsTool locale={l} L={calcText(l)} />),
  "land-converter": (l) => <LandTool locale={l} L={calcText(l)} />,
  "qr-code-generator": (l, start) => <QrStudio locale={l} L={dailyText(l)} start={start === "many" || start === "scan" ? start : "make"} key={start} />,
  "image-to-pdf": (l, start) => <PdfStudio job={(start ?? "join") as PdfJob} locale={l} T={pdfText(l)} key={start} />,
  "percentage-calculator": (l, start) => {
    const p = { locale: l, L: calcText(l) };
    return start === "ask" ? <CalculatorTool {...p} /> : start === "profit" ? <ProfitTool {...p} /> : start === "loan" ? <LoanTool {...p} /> : <PercentTool {...p} />;
  },
  "bangla-date": (l) => <CalendarTool locale={l} L={dailyText(l)} />,
};

/** The working part of a task. `start`: which of its settings it opens with. */
export const renderTool = (tool: ToolSlug, locale: Locale, start?: string): ReactNode => RENDER[tool](locale, start);
