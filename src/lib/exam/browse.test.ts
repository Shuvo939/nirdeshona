import { describe, expect, it } from "vitest";

import { getDict } from "@/lib/i18n/dict";

import { examScope, scopeTabs } from "./browse";

const tree = [
  { id: "hsc", slug: "hsc", nameBn: "এইচএসসি", nameEn: "HSC", parentId: null },
  { id: "adm", slug: "admission", nameBn: "ভর্তি", nameEn: "Admission", parentId: null },
  { id: "adm-a", slug: "admission-a", nameBn: "ক ইউনিট", nameEn: "Unit A", parentId: "adm" },
] as unknown as Parameters<typeof examScope>[0]["tree"];
const f = (levelId: string, levelSlug: string, slug: string, n: number) => ({ levelId, levelSlug, levelBn: levelSlug, levelEn: levelSlug, subjectId: slug, subjectSlug: slug, subjectBn: slug, subjectEn: slug, n, live: slug === "ict" ? 1 : 0 });
const facets = [f("hsc", "hsc", "bangla", 2), f("hsc", "hsc", "ict", 5), f("hsc", "hsc", "physics", 3), f("adm-a", "admission-a", "english", 4)] as unknown as Parameters<typeof examScope>[0]["facets"];
const at = (o: { level?: string; group?: string; mine?: { level: string; group: string | null }; practised?: string[] }) => examScope({ facets, tree, mine: o.mine ?? null, locale: "bn", level: o.level, group: o.group, practised: o.practised });

describe("examScope", () => {
  it("counts a sub-class under its class and lists both", () => {
    const s = at({ level: "admission-a" });
    expect(s.active?.slug).toBe("admission");
    expect(s.active?.n).toBe(4);
    expect(s.activeSub?.slug).toBe("admission-a");
    expect(s.levelIds).toEqual(["adm-a"]);
    expect(at({ level: "admission" }).levelIds).toEqual(["adm", "adm-a"]);
  });
  it("a member's own group narrows the subjects until they ask for all", () => {
    const mine = { level: "hsc", group: "humanities" };
    expect(at({ level: "hsc", mine }).subjects.map((x) => x.id)).not.toContain("physics");
    const all = at({ level: "hsc", group: "all", mine });
    expect(all.subjects.map((x) => x.id)).toContain("physics");
    expect(all.group).toBe("all");
  });
  it("opens the subject practised most", () => {
    expect(at({ level: "hsc", practised: ["ict"] }).usual).toBe("ict");
  });
  it("nothing chosen lists every class, an unknown class lists nothing", () => {
    expect(at({}).levelIds).toBeUndefined();
    expect(at({ level: "nope" }).levelIds).toHaveLength(1);
  });
  it("the tabs keep the choice in their addresses", () => {
    const s = at({ level: "hsc", group: "science" });
    const tabs = scopeTabs(s, { t: getDict("bn"), n: String, link: (p) => JSON.stringify(p), allHref: "all", allLabel: "all", allValue: "all", anySubject: true });
    expect(tabs.map((x) => x.key)).toEqual(["class", "group", "subject"]);
    expect(tabs[2].options[0]).toMatchObject({ active: true, href: '{"level":"hsc","group":"science"}' });
  });
});
