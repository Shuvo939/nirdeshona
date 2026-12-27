import "server-only";

import { bindings, env } from "@/lib/env";

/** An address in the admin console for a staff e-mail ("/disha"): the admin's own host where there is one. */
export function adminLink(path: string): string {
  const host = process.env.ADMIN_HOST || (bindings() as { ADMIN_HOST?: string }).ADMIN_HOST;
  return `${host ? `https://${host}` : (env("NEXT_PUBLIC_SITE_URL") ?? "https://nirdeshona.com").replace(/\/$/, "")}/bn/admin${path}`;
}
