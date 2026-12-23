/* eslint-disable @next/next/no-img-element -- tiny static images; next/image adds nothing on Workers */
import { cn } from "@/lib/utils";

/** The নির্দেশনা wordmark (red + black; the black turns white in dark mode). Height drives size. */
export function BrandLogo({ className, alt = "নির্দেশনা", priority = false }: { className?: string; alt?: string; priority?: boolean }) {
  // Lazy elsewhere, so the variant hidden by the theme is never downloaded. In the header (priority) both
  // load at once with high priority, so the logo never arrives after the page: a few KB, cached a week.
  const load = priority ? ({ loading: "eager", fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {/* WebP (~5 KB each). (PNG copies stay for e-mails and PDFs.) */}
      <img src="/brand/logo.webp" alt={alt} width={296} height={160} {...load} decoding="async" className="h-full w-auto dark:hidden" />
      <img src="/brand/logo-white.webp" alt="" aria-hidden width={296} height={160} {...load} decoding="async" className="hidden h-full w-auto dark:block" />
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

/** The app icon (the favicon hand on white): every logo spot except the guest main header. */
export function AppMark({ className, alt = "নির্দেশনা", priority = false }: { className?: string; alt?: string; priority?: boolean }) {
  return <img src="/brand/app-icon.webp" alt={alt} width={40} height={40} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" className={cn("size-10 shrink-0 rounded-xl", className)} />;
}

/**
 * Main header logo: the wordmark for guests, the app icon (the favicon hand, as in the admin header) once
 * signed in. Pages are cached for everyone, so CSS on html[data-account] picks one (.guest-only/.member-only).
 */
export function SiteLogo({ className, markClassName, alt = "নির্দেশনা" }: { className?: string; markClassName?: string; alt?: string }) {
  return (
    <>
      {/* Both load at once (a few KB, cached): whichever CSS shows is there with the first paint. */}
      <BrandLogo priority className={cn("guest-only", className)} alt={alt} />
      <img src="/brand/app-icon.webp" alt={alt} width={40} height={40} loading="eager" fetchPriority="high" decoding="async" className={cn("member-only size-9 shrink-0 rounded-xl lg:size-10", markClassName)} />
    </>
  );
}
