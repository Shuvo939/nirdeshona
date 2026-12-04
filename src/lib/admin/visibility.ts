/*
 * Plain-language "where does this show?" for admin lists and editors, so nothing is
 * hidden without staff knowing why and how to fix it.
 */
export type Visibility = { tone: "live" | "hidden" | "waiting"; label: string; detail: string };

export function articleVisibility(a: { status: string; locale: string; expertReview: boolean }): Visibility {
  const lang = a.locale === "en" ? "English" : "Bangla";
  const other = a.locale === "en" ? "Bangla" : "English";
  switch (a.status) {
    case "published":
      return { tone: "live", label: `Live · ${lang}`, detail: `Shown on /${a.locale}. ${other} readers see it under "Also in ${lang}" unless a translation exists.` };
    case "review":
      return {
        tone: "waiting",
        label: a.expertReview ? "Waiting for expert review" : "Waiting for an editor",
        detail: a.expertReview
          ? "Health and legal articles stay hidden until an admin (the expert reviewer) approves them."
          : "Hidden until an editor publishes it.",
      };
    case "draft":
      return { tone: "hidden", label: "Draft · hidden", detail: "Only staff can see drafts. Publish it to show it." };
    default:
      return { tone: "hidden", label: "Archived · hidden", detail: "Removed from the site; links show “not found”." };
  }
}

export const visibilityClass: Record<Visibility["tone"], string> = {
  live: "bg-success-soft text-success",
  waiting: "bg-warning-soft text-warning",
  hidden: "bg-muted text-muted-foreground",
};
