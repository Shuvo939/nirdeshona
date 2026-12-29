/** The CV of the maker before the studio, as it lies in localStorage ("nd.cv.v1"). Only read, by fromOldCv(). */
type Edu = { degree: string; institute: string; year: string; result: string };
type Job = { role: string; org: string; period: string; details: string };
type Personal = { father: string; mother: string; dob: string; nationality: string; religion: string };

export type Cv = {
  lang: "bn" | "en";
  name: string;
  headline: string;
  phone: string;
  email: string;
  address: string;
  /** Small JPEG data URL, or "". */
  photo: string;
  objective: string;
  education: Edu[];
  experience: Job[];
  skills: string;
  languages: string;
  personal: Personal;
  references: string;
};

const MAX_ROWS = 8;
const MAX_TEXT = 2000;
const MAX_PHOTO = 120_000; // characters of data URL

const str = (v: unknown) => (typeof v === "string" ? v.slice(0, MAX_TEXT) : "");
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
function rows<T>(v: unknown, make: (o: Record<string, unknown>) => T): T[] {
  return Array.isArray(v) ? v.slice(0, MAX_ROWS).map((x) => make(obj(x))) : [];
}

/** Reads it safely: anything missing or of the wrong type becomes empty. */
export function parseCv(raw: unknown): Cv {
  const o = obj(raw);
  const p = obj(o.personal);
  const photo = typeof o.photo === "string" ? o.photo : "";
  return {
    lang: o.lang === "en" ? "en" : "bn",
    name: str(o.name),
    headline: str(o.headline),
    phone: str(o.phone),
    email: str(o.email),
    address: str(o.address),
    photo: photo.startsWith("data:image/") && photo.length <= MAX_PHOTO ? photo : "",
    objective: str(o.objective),
    education: rows(o.education, (e) => ({ degree: str(e.degree), institute: str(e.institute), year: str(e.year), result: str(e.result) })),
    experience: rows(o.experience, (j) => ({ role: str(j.role), org: str(j.org), period: str(j.period), details: str(j.details) })),
    skills: str(o.skills),
    languages: str(o.languages),
    personal: { father: str(p.father), mother: str(p.mother), dob: str(p.dob), nationality: str(p.nationality), religion: str(p.religion) },
    references: str(o.references),
  };
}
