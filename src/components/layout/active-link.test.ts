import { expect, it } from "vitest";

import { activeHref } from "./active-link";

const links = ["/bn/exams", "/bn/exams/practice", "/bn/courses", "/bn/contact", "/bn/contact?topic=report"].map((href) => ({ href }));

it("marks one link: the closest one", () => {
  expect(activeHref(links, "/bn/exams")).toBe("/bn/exams");
  expect(activeHref(links, "/bn/exams/practice")).toBe("/bn/exams/practice");
  expect(activeHref(links, "/bn/exams/ssc-math")).toBe("/bn/exams");
  expect(activeHref(links, "/bn/contact")).toBe("/bn/contact");
  expect(activeHref(links, "/bn/coursesx")).toBeNull();
  expect(activeHref(links, "/bn")).toBeNull();
});
