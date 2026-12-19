/* eslint-disable @next/next/no-img-element -- tiny static images; next/image adds nothing on Workers */
import { cn } from "@/lib/utils";

/** The নির্দেশনা wordmark (red + black; the black turns white in dark mode). Height drives size. */
export function BrandLogo({ className, alt = "নির্দেশনা" }: { className?: string; alt?: string }) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      {/* WebP (~5 KB each); lazy, so the variant hidden by the theme is never downloaded. (PNG copies stay for e-mails and PDFs.) */}
      <img src="/brand/logo.webp" alt={alt} width={296} height={160} loading="lazy" decoding="async" className="h-full w-auto dark:hidden" />
      <img src="/brand/logo-white.webp" alt="" aria-hidden width={296} height={160} loading="lazy" decoding="async" className="hidden h-full w-auto dark:block" />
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
export function AppMark({ className, alt = "নির্দেশনা" }: { className?: string; alt?: string }) {
  return <img src="/brand/app-icon.webp" alt={alt} width={40} height={40} loading="lazy" decoding="async" className={cn("size-10 shrink-0 rounded-xl", className)} />;
}

/**
 * Main header logo: the wordmark for guests, the app icon (the favicon hand, as in the admin header) once
 * signed in. Pages are cached for everyone, so CSS on html[data-account] picks one (.guest-only/.member-only).
 */
export function SiteLogo({ className, markClassName, alt = "নির্দেশনা" }: { className?: string; markClassName?: string; alt?: string }) {
  return (
    <>
      <BrandLogo className={cn("guest-only", className)} alt={alt} />
      {/* lazy: hidden for guests (CSS), so they never download it */}
      <img src="/brand/app-icon.webp" alt={alt} width={40} height={40} loading="lazy" decoding="async" className={cn("member-only size-10 shrink-0 rounded-xl", markClassName)} />
    </>
  );
}
