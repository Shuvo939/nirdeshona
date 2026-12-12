import { NOTICE_KINDS, type NoticeKind } from "@/lib/notices/rules";

/** Icon tile colours for each notice kind (tints from globals.css). */
export const KIND_TONE: Record<NoticeKind, string> = {
  general: "bg-secondary text-foreground",
  exam: "tint-blue",
  result: "tint-green",
  holiday: "tint-amber",
  urgent: "bg-accent-soft text-accent",
};

export const kindOf = (k: string): NoticeKind => ((NOTICE_KINDS as readonly string[]).includes(k) ? (k as NoticeKind) : "general");
