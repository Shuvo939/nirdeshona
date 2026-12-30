import "server-only";

import { bindings } from "@/lib/env";

import type { Ready } from "./build";

/** The words of the ready letters: a file beside the site, not in the Worker's code. The pages are made at build, so it is hardly ever read later. */
let all: Promise<Record<string, Ready>> | null = null;

async function read(): Promise<Record<string, Ready>> {
  const assets = (bindings() as { ASSETS?: { fetch(url: string): Promise<Response> } }).ASSETS;
  if (assets) {
    const res = await assets.fetch("https://assets.local/_letters/letters.json");
    if (!res.ok) throw new Error(`letters: ASSETS ${res.status}`);
    return (await res.json()) as Record<string, Ready>;
  }
  const { readFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  return JSON.parse(await readFile(join(process.cwd(), "public", "_letters", "letters.json"), "utf8")) as Record<string, Ready>;
}

export async function readyLetter(key: string): Promise<Ready> {
  all ??= read().catch((err) => {
    all = null;
    throw err;
  });
  const found = (await all)[key];
  if (!found) throw new Error(`letters: no words for ${key}`);
  return found;
}
