/*
 * Outlined input with a floating label: the label rests inside the field and, on focus or once
 * there is a value, moves up to sit on the top border. Its own background hides the border line.
 */
export const floatInputClass =
  "peer h-12 w-full rounded-[12px] border border-border bg-card px-3.5 text-[15px] outline-none transition placeholder:text-transparent focus:border-transparent focus:ring-2 focus:ring-foreground/25 disabled:opacity-60";
export const floatLabelClass =
  "pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 rounded bg-card px-1 text-[15px] leading-none text-muted-foreground transition-all duration-150 " +
  "peer-focus:top-0 peer-focus:text-xs peer-focus:font-medium peer-focus:text-foreground " +
  "peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs peer-[:not(:placeholder-shown)]:font-medium";
