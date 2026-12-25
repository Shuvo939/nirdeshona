/**
 * Local only: make a signed-in student session for screenshots and Playwright checks.
 * Writes a Playwright storage state to .tmp-local/auth.json (git-ignored).
 *
 *   npx tsx --env-file=.env.local scripts/dev/login.mts
 *
 * Needs DATABASE_URL (local Postgres, never production) and AUTH_SECRET in .env.local.
 */
import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

import postgres from "postgres";

const url = process.env.DATABASE_URL ?? "";
if (!/localhost|127\.0\.0\.1/.test(url)) throw new Error("login.ts only runs against a local database");
const sql = postgres(url, { max: 1, prepare: false });
const id = "local-dev-student";
await sql`insert into users (id, name, email, email_verified, role) values (${id}, ${"লোকাল শিক্ষার্থী"}, ${"local-dev@example.test"}, true, ${"student"}) on conflict (id) do nothing`;
const token = randomBytes(24).toString("hex");
await sql`insert into sessions (id, user_id, token, expires_at) values (${"loc-" + token.slice(0, 8)}, ${id}, ${token}, now() + interval '1 day')`;
const [c] = await sql`select id from courses where slug = 'hsc-ict'`;
if (c) await sql`insert into enrollments (user_id, course_id) values (${id}, ${c.id}) on conflict do nothing`;
const value = encodeURIComponent(`${token}.${createHmac("sha256", process.env.AUTH_SECRET!).update(token).digest("base64")}`);
mkdirSync(".tmp-local", { recursive: true });
writeFileSync(
  ".tmp-local/auth.json",
  JSON.stringify({ cookies: [{ name: "nd.session_token", value, domain: "localhost", path: "/", expires: Math.floor(Date.now() / 1000) + 86400, httpOnly: true, secure: false, sameSite: "Lax" }], origins: [] }),
);
await sql.end();
console.log("Signed-in state written to .tmp-local/auth.json");
