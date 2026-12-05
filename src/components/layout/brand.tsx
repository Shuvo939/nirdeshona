/* eslint-disable @next/next/no-img-element -- tiny static PNGs; next/image adds nothing on Workers */
import { cn } from "@/lib/utils";

/** The নির্দেশনা wordmark (red + black; the black turns white in dark mode). Height drives size. */
export function BrandLogo({ className, alt = "নির্দেশনা" }: { className?: string; alt?: string }) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <img src="/brand/logo.png" alt={alt} width={296} height={160} className="h-full w-auto dark:hidden" />
      <img src="/brand/logo-white.png" alt="" aria-hidden width={296} height={160} className="hidden h-full w-auto dark:block" />
    </span>
  );
}

/** Square mark (the hand icon, same as the favicon) for tight spots. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("relative grid place-items-center overflow-hidden rounded-xl bg-white ring-1 ring-border", className)} aria-hidden>
      <img src="/icon.png" alt="" width={64} height={64} className="size-[78%]" />
    </span>
  );
}
