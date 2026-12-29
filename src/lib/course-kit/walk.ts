import * as React from "react";
import { isValidElement, type ReactNode } from "react";

/*
 * For tests: everything a page would send to the browser. Server components are run as Next runs them; at a client component
 * its props are what goes out (the RSC payload), so every text in them counts, shown or not.
 */
// The one hook server components may use.
const hooks = (React as unknown as Record<string, { H: unknown }>).__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
let ids = 0;

export async function sentBy(node: ReactNode | Promise<ReactNode>, out = new Set<string>()): Promise<Set<string>> {
  const x = await node;
  if (typeof x === "string") out.add(x);
  else if (Array.isArray(x)) for (const y of x) await sentBy(y, out);
  else if (isValidElement(x)) {
    const type = x.type as unknown;
    if (typeof type === "function" && !("client" in type)) {
      hooks.H = { useId: () => `id${ids++}` };
      await sentBy((type as (p: unknown) => ReactNode)(x.props), out);
    } else await props(x.props, out);
  } else if (x && typeof x === "object") await props(x, out);
  return out;
}

async function props(p: unknown, out: Set<string>, depth = 0): Promise<void> {
  if (typeof p === "string") out.add(p);
  else if (p && typeof p === "object") {
    if (isValidElement(p) || p instanceof Promise) await sentBy(p as ReactNode, out);
    else if (depth < 12) for (const [key, v] of Object.entries(p)) if (key !== "className") await props(v, out, depth + 1);
  }
}
