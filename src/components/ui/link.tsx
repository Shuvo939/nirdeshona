"use client";

import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { type ComponentProps, useCallback, useRef } from "react";

/*
 * Every <Link> on the site goes through this wrapper. Next.js normally prefetches each link that
 * scrolls into view — 11–25 extra Worker requests per page view here (one per visible link), which
 * at 1 lakh daily users is tens of millions of billed requests a month for pages nobody opens.
 * Instead we prefetch on intent: when the pointer hovers a link, a finger touches it, or it gets
 * keyboard focus. That still happens 100–300 ms before the click, so navigation stays instant.
 * Pass prefetch={true} to keep viewport prefetching for a link that is almost always followed.
 */
type Props = ComponentProps<typeof NextLink>;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://nirdeshona.com").replace(/\/$/, "");

export default function Link({ prefetch, href: raw, onMouseEnter, onTouchStart, onFocus, ...rest }: Props) {
  // A full address on our own site is still our page: open it in place (no reload).
  const href = typeof raw === "string" && (raw === SITE || raw.startsWith(`${SITE}/`)) ? raw.slice(SITE.length) || "/" : raw;
  const router = useRouter();
  const done = useRef(false);
  const warm = useCallback(() => {
    if (done.current || typeof href !== "string" || !href.startsWith("/")) return;
    done.current = true;
    router.prefetch(href);
  }, [href, router]);

  // A full address (the blog's blog.nirdeshona.com, another site) is a plain link: a full page load.
  if (typeof href === "string" && /^https?:\/\//.test(href)) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { replace, scroll, shallow, passHref, legacyBehavior, locale, ...a } = rest as Props & Record<string, unknown>;
    return <a href={href} onMouseEnter={onMouseEnter} onTouchStart={onTouchStart} onFocus={onFocus} {...(a as ComponentProps<"a">)} />;
  }
  if (prefetch === true) return <NextLink href={href} prefetch onMouseEnter={onMouseEnter} onTouchStart={onTouchStart} onFocus={onFocus} {...rest} />;
  return (
    <NextLink
      href={href}
      prefetch={false}
      onMouseEnter={(e) => {
        warm();
        onMouseEnter?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      {...rest}
    />
  );
}
