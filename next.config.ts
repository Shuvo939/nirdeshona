import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const csp = "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; upgrade-insecure-requests";

// Baseline security headers for every response.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Content-Security-Policy",
    value: csp,
  },
];

// Embeddable pages (/bn/embed/…, /en/embed/…: quizzes for other websites) may be framed anywhere.
const embedHeaders = [
  ...securityHeaders.filter((h) => h.key !== "X-Frame-Options" && h.key !== "Content-Security-Policy"),
  { key: "Content-Security-Policy", value: "frame-ancestors *; base-uri 'self'; object-src 'none'; form-action 'self'; upgrade-insecure-requests" },
];

const nextConfig: NextConfig = {
  // The type check of `next build` (76 s) is left out only where the very same code has just passed it (CI's check job;
  // .github/workflows/deploy.yml asks scripts/ci/checked.mjs). Everywhere else it runs.
  typescript: { ignoreBuildErrors: process.env.CODE_CHECKED === "1" },
  poweredByHeader: false,
  // Tailwind v4 through Turbopack (no PostCSS config needed).
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
    // Browser-only libraries (jsPDF, html-to-image) load from libs.browser.ts in the browser; the
    // server gets the stub in libs.ts, which keeps ~1 MB out of the Worker (faster startup).
    resolveAlias: {
      "@/lib/browser/libs": { browser: "./src/lib/browser/libs.browser.ts" },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.nirdeshona.com" }],
  },
  async headers() {
    const paperHeaders = [...securityHeaders.filter((h) => h.key !== "X-Frame-Options" && h.key !== "Content-Security-Policy"), { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }];
    return [
      { source: "/:path((?!(?:bn|en)/embed/|api/media/past-papers/).*)", headers: securityHeaders },
      { source: "/:lang(bn|en)/embed/:path*", headers: embedHeaders },
      // Past-paper files open beside the extracted questions on the admin check page (same site only).
      { source: "/api/media/past-papers/:path*", headers: paperHeaders },
      // Somebody else's page runs in a frame here (code studio, shared link): the frame may not go to another address.
      { source: "/:lang(bn|en)/ict/code/shared/:id", headers: [{ key: "Content-Security-Policy", value: `${csp}; frame-src 'self'` }] },
    ];
  },
};

export default nextConfig;

// Lets `next dev` read Cloudflare bindings (R2, Queues, Hyperdrive) from wrangler.jsonc.
// ND_NO_CF=1 leaves them out, as in CI, for a PC where the local Durable Objects do not start.
if (process.env.NODE_ENV === "development" && !process.env.ND_NO_CF) {
  initOpenNextCloudflareForDev().catch(() => {});
}
