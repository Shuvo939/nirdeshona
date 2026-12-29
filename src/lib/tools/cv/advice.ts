import { hasWords, lines, tagsOf, usedItem, type Doc } from "./model";

/** What would make the document better. `part`: where to write it ("person", "letter" or a section's id). */
export type TipId =
  | "name" | "phone" | "email" | "emailOdd" | "address" | "headline" | "photo" | "objective" | "objectiveLong" | "education" | "result" | "experience" | "details" | "skills" | "references"
  | "family" | "contact" | "to" | "subject" | "body" | "bodyShort" | "bodyLong" | "pages";
export type Tip = { id: TipId; part: string };

const NAMELESS = /(cool|cute|king|queen|lover|boy|girl|prince|angel|sexy|crazy)/i;

/** Every rule looks at the person's own words only; nothing is sent anywhere. `pages`: how many it has come to. */
export function advice(d: Doc, pages: number): { tips: Tip[]; percent: number } {
  const tips: Tip[] = [];
  let all = 0;
  const need = (ok: boolean, id: TipId, part = "person") => {
    all++;
    if (!ok) tips.push({ id, part });
  };
  const p = d.person;
  need(!!p.name.trim(), "name");
  need(!!p.phone.trim(), "phone");
  if (d.kind !== "biodata") {
    const mail = p.email.trim();
    need(!!mail, "email");
    if (mail) need(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) && !NAMELESS.test(mail.split("@")[0]), "emailOdd");
  }
  need(!!p.address.trim(), "address");

  if (d.kind === "letter") {
    const { to, subject, body } = d.letter;
    need(!!to.trim(), "to", "letter");
    need(!!subject.trim(), "subject", "letter");
    need(!!body.trim(), "body", "letter");
    if (body.trim()) {
      need(body.trim().length >= 200, "bodyShort", "letter");
      need(body.length <= 2500 && pages <= 1, "bodyLong", "letter");
    }
    return done();
  }

  const at = (type: string) => d.sections.find((s) => s.type === type && !s.hidden);
  const filled = (type: string, id: TipId) => {
    const s = at(type);
    // A section the person took away on purpose is not asked for again.
    if (s) need(hasWords(s), id, s.id);
    return s && hasWords(s) ? s : undefined;
  };
  const edu = filled("education", "education");
  if (edu) need(edu.items.filter(usedItem).every((i) => i.result.trim() || i.details.trim()), "result", edu.id);
  if (d.kind === "biodata") {
    need(!!p.photo, "photo");
    filled("family", "family");
    filled("contact", "contact");
    need(pages <= 2, "pages");
    return done();
  }
  need(!!p.headline.trim(), "headline");
  const aim = filled("objective", "objective");
  if (aim) need(aim.text.trim().length <= 450, "objectiveLong", aim.id);
  const jobs = filled("experience", "experience");
  if (jobs) need(jobs.items.filter(usedItem).every((i) => lines(i.details).length > 0), "details", jobs.id);
  const skills = at("skills");
  if (skills) need(tagsOf(skills.text).length >= 4, "skills", skills.id);
  filled("references", "references");
  need(pages <= 2, "pages");
  return done();

  function done() {
    return { tips, percent: Math.round(((all - tips.length) / all) * 100) };
  }
}
