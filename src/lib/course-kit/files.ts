import "server-only";

import { env } from "@/lib/env";
import { getText, putText } from "@/lib/storage/r2";

/*
 * Where a course's files are: the private bucket (courses/…) on the Worker, the folder .course-files everywhere else (a build,
 * tests, `next dev`, `next start`), made from the same texts by scripts/courses/build.ts. The only module that knows the difference.
 */
export const COURSE_DIR = ".course-files";
/** The staging copy (scripts/loadtest) has the same bucket as the live site: it keeps to a folder of its own. */
const root = () => (env("STAGING") === "1" ? "courses-staging" : "courses");
const onWorker = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

async function disk() {
  const [fs, path] = await Promise.all([import("node:fs/promises"), import("node:path")]);
  return { fs, at: (name: string) => path.join(/* turbopackIgnore: true */ process.cwd(), COURSE_DIR, name) };
}

/** The file's text; null when there is no such file. Throws when it can't be known (the bucket doesn't answer). */
export async function readFile(name: string): Promise<string | null> {
  if (onWorker()) return getText("private", `${root()}/${name}`);
  const { fs, at } = await disk();
  return fs.readFile(/* turbopackIgnore: true */ at(name), "utf8").catch((e: NodeJS.ErrnoException) => {
    if (e.code === "ENOENT") return null;
    throw e;
  });
}

export async function writeFile(name: string, text: string): Promise<void> {
  if (onWorker()) return putText("private", `${root()}/${name}`, text, "application/json");
  const { fs, at } = await disk();
  const file = at(name);
  await fs.mkdir(file.slice(0, Math.max(file.lastIndexOf("/"), file.lastIndexOf("\\"))), { recursive: true });
  // Whole or not at all: a build reads while it writes.
  const part = `${file}.${Math.random().toString(36).slice(2)}`;
  await fs.writeFile(part, text);
  await fs.rename(part, file);
}
