import { expect, test } from "vitest";

import { activeTab, SPACES } from "./nav";

test("each quotes address lights up one tab", () => {
  const at = (p: string) => activeTab("quotes", p);
  expect(at("/quotes")).toBe("quotesHome");
  expect(at("/quotes/all")).toBe("quotesAll");
  expect(at("/quotes/courage")).toBe("quotesAll");
  expect(at("/quotes/courage/0b8d1f3e")).toBe("quotesAll");
  expect(at("/quotes/authors")).toBe("quoteAuthors");
  expect(at("/quotes/authors/begum-rokeya")).toBe("quoteAuthors");
  expect(at("/quotes/collections")).toBe("quoteSets");
  expect(SPACES.quotes.shown.map((t) => t.key)).toEqual(["quotesHome", "quotesAll", "quoteAuthors", "quoteSets"]);
});

test("the community's tabs are what they were", () => {
  expect(activeTab("community", "/community")).toBe("feed");
  expect(activeTab("community", "/community/groups/x")).toBe("groups");
  expect(activeTab("community", "/education")).toBe("blog");
});

test("the tools: each studio lights up its own tab", () => {
  expect(activeTab("tools", "/tools")).toBe("toolsHome");
  expect(activeTab("tools", "/tools/photo/passport")).toBe("photo");
  expect(activeTab("tools", "/tools/daily")).toBe("daily");
  expect(SPACES.tools.row).toHaveLength(9);
});
