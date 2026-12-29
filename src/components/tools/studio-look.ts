import { ArrowLeftRight, Banknote, Cake, CalcIcon, CalendarDays, CvStudioIcon, DailyIcon, FileImage, FileUser, GraduationCap, Heart, IdCard, ImageDown, Images, Keyboard, LandPlot, LettersStudioIcon, Mail, MailOpen, Palette, PdfStudioIcon, PenLine, Percent, PhotoStudioIcon, QrCode, ResultsIcon, TextCursorInput, TextStudioIcon, Timer, Calculator, type LucideIcon } from "@/components/icons";
import type { StudioSlug, TaskId } from "@/lib/tools/studios";

/** Each studio's own quiet colour and drawing. Client-safe: no tool code. */
export const STUDIO_LOOK: Record<StudioSlug, { icon: LucideIcon; tint: string }> = {
  cv: { icon: CvStudioIcon, tint: "tint-blue" },
  photo: { icon: PhotoStudioIcon, tint: "tint-teal" },
  pdf: { icon: PdfStudioIcon, tint: "tint-rose" },
  letters: { icon: LettersStudioIcon, tint: "tint-violet" },
  results: { icon: ResultsIcon, tint: "tint-green" },
  text: { icon: TextStudioIcon, tint: "tint-sky" },
  calc: { icon: CalcIcon, tint: "tint-amber" },
  daily: { icon: DailyIcon, tint: "tint-orange" },
};

export const TASK_ICON: Record<TaskId, LucideIcon> = {
  "cv/make": FileUser,
  "cv/biodata": Heart,
  "cv/cover-letter": Mail,
  "photo/resize": ImageDown,
  "photo/passport": IdCard,
  "photo/signature": PenLine,
  "photo/background": Palette,
  "photo/many": Images,
  "photo/convert": ArrowLeftRight,
  "pdf/images-to-pdf": FileImage,
  "letters/write": MailOpen,
  "results/gpa": Calculator,
  "results/cgpa": GraduationCap,
  "text/count": TextCursorInput,
  "calc/percentage": Percent,
  "calc/age": Cake,
  "calc/taka-in-words": Banknote,
  "calc/land": LandPlot,
  "daily/bangla-date": CalendarDays,
  "daily/timer": Timer,
  "daily/typing": Keyboard,
  "daily/qr-code": QrCode,
};
