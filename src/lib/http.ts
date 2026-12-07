import "server-only";

import { NextResponse } from "next/server";

import { env } from "@/lib/env";
import { ExamError } from "@/lib/exam/service";

/** Browser POSTs must come from our own pages (CSRF guard alongside SameSite cookies). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(req.url).host;
  } catch {
    return false;
  }
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** For /api/internal/* — called only by the Worker's queue consumer and cron. */
export function isInternal(req: Request): boolean {
  const secret = env("INTERNAL_SECRET");
  if (!secret || secret.length < 16) return false;
  return safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

export function errorResponse(err: unknown) {
  if (err instanceof ExamError) {
    const status = err.code === "not_found" ? 404 : err.code === "not_yours" ? 403 : err.code === "login_required" ? 401 : err.code === "invalid" ? 400 : 409;
    return json({ error: err.code }, status);
  }
  console.error(err);
  return json({ error: "server_error" }, 500);
}
