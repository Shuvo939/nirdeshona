import { createHmac, randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";

import postgres from "postgres";

/*
 * Test accounts and their signed-in browser state. Users and sessions are written straight into
 * the database (no e-mail codes), with the same signed cookie Better Auth sets. Only ever against a
 * test database: DATABASE_URL must be local (CI's Postgres service) unless E2E_ALLOW_REMOTE_DB=1.
 */

export const ACCOUNTS = {
  student: { id: "e2e-student", name: "E2E Student", email: "e2e-student@example.test", role: "student" },
  admin: { id: "e2e-admin", name: "E2E Admin", email: "e2e-admin@example.test", role: "admin" },
} as const;

export const authFile = (who: keyof typeof ACCOUNTS) => `e2e/.auth/${who}.json`;

export default async function globalSetup() {
  const url = process.env.DATABASE_URL;
  const secret = process.env.AUTH_SECRET;
  if (!url || !secret) throw new Error("e2e: DATABASE_URL and AUTH_SECRET are required");
  const host = new URL(url).hostname;
  if (!["localhost", "127.0.0.1", "postgres"].includes(host) && process.env.E2E_ALLOW_REMOTE_DB !== "1") {
    throw new Error(`e2e: refusing to write test data to ${host}. Use a local/test database (or set E2E_ALLOW_REMOTE_DB=1 for a throw-away branch).`);
  }
  const base = new URL(process.env.E2E_BASE_URL ?? "http://localhost:3000");
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    mkdirSync("e2e/.auth", { recursive: true });
    for (const [who, a] of Object.entries(ACCOUNTS) as [keyof typeof ACCOUNTS, (typeof ACCOUNTS)[keyof typeof ACCOUNTS]][]) {
      await sql`insert into users (id, name, email, email_verified, role) values (${a.id}, ${a.name}, ${a.email}, true, ${a.role})
                on conflict (id) do update set role = excluded.role, banned = false`;
      // Fresh state for every run: the planner test starts from an empty routine.
      await sql`delete from study_sessions where user_id = ${a.id}`;
      await sql`delete from study_plans where user_id = ${a.id}`;
      const token = randomBytes(24).toString("hex");
      // Staff sessions count as already verified with the e-mailed sign-in code.
      await sql`insert into sessions (id, user_id, token, expires_at, two_factor_verified_at)
                values (${`e2e-${who}-${token.slice(0, 8)}`}, ${a.id}, ${token}, now() + interval '1 day', now())`;
      const value = encodeURIComponent(`${token}.${createHmac("sha256", secret).update(token).digest("base64")}`);
      writeFileSync(
        authFile(who),
        JSON.stringify({
          cookies: [{ name: "nd.session_token", value, domain: base.hostname, path: "/", expires: Math.floor(Date.now() / 1000) + 86_400, httpOnly: true, secure: false, sameSite: "Lax" }],
          origins: [],
        }),
      );
    }
    // The demo practice exam doubles as the embeddable quiz (guest access on).
    await sql`update exams set guest_access = true where slug = 'ssc-demo-practice'`;
  } finally {
    await sql.end();
  }
}
