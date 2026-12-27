import { expect, it } from "vitest";

import { CODE_RESEND_SEC, waitLeft } from "./email-code-rules";

it("a new code may go out a minute after the last one, by the server's clock", () => {
  const sent = new Date("2026-12-28T10:00:00Z");
  const at = (s: number) => waitLeft(sent, sent.getTime() + s * 1000);
  expect(at(0)).toBe(CODE_RESEND_SEC);
  expect(at(12.4)).toBe(48);
  expect(at(60)).toBe(0);
  expect(at(500)).toBe(0);
  expect(at(-30)).toBe(CODE_RESEND_SEC); // a clock slightly behind never asks for more than a minute
  expect(waitLeft(null, 0)).toBe(0);
});
