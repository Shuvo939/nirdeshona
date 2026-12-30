import { expect, it } from "vitest";

import { placeOf } from "./areas";

it("gives the lists and single pages of the main site their sidebar", () => {
  for (const p of ["/exams", "/exams/practice", "/exams/join", "/circulars", "/circulars/x", "/courses", "/study", "/study/planner", "/institutions/x"]) expect(placeOf(p)?.area, p).toBe("learn");
  for (const p of ["/documents", "/documents/forms", "/notices/x", "/surveys", "/faq", "/contact", "/about", "/pricing", "/work-with-us", "/terms"]) expect(placeOf(p)?.area, p).toBe("info");
  expect(placeOf("/leaderboard")).toEqual({ area: "people", ownRight: false });
  expect(placeOf("/exams/ssc-math")).toEqual({ area: "learn", ownRight: true });
  expect(placeOf("/exams/join")?.ownRight).toBe(false);
  expect(placeOf("/pricing")?.ownRight).toBe(true);
});

it("leaves the pages that need the whole width, or have their own frame, alone", () => {
  for (const p of ["/", "/login", "/signup", "/search", "/exams/attempt/1", "/documents/forms/leave-letter", "/blog", "/examsx", "/certificates/1", "/me"]) expect(placeOf(p), p).toBeNull();
});
