/**
 * One look for every round icon button in the headers (create, search, language, bell, messages,
 * menu): the same size and the same soft grey circle as the + button, no border or shadow.
 * The icons are the grey of the bottom bar, not black.
 */
export const HEADER_BTN =
  "relative grid size-10 shrink-0 place-items-center rounded-full bg-foreground/[0.07] text-muted-foreground transition hover:bg-foreground/[0.12] hover:text-foreground active:scale-95";
/** Icon inside a header button. */
export const HEADER_ICON = "nd-hdr-icon size-5";
/** Laptops: the way back in a course's header, in words, right after the logo (phones and tablets keep the arrow at the edge). */
export const HEADER_BACK =
  "hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-foreground/[0.07] pl-3 pr-4 text-sm font-semibold transition hover:bg-foreground/[0.12] active:scale-95 lg:inline-flex";
export const GO_BACK = { bn: "ফিরে যাও", en: "Go back" } as const;
