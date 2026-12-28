import { site } from "@/config/site";

/*
 * schema.org structured data (JSON-LD) for search engines: the organisation and site search
 * on the home page, articles, courses, public profiles and breadcrumbs. Pure builders; pages
 * render them with <JsonLd>. Only public facts go in (no e-mail, phone or private profile data).
 */

type Ld = Record<string, unknown>;

export const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${site.url.replace(/\/$/, "")}${path.startsWith("/") ? "" : "/"}${path}`);

const org = (): Ld => ({ "@type": "Organization", "@id": abs("/#org"), name: site.name, alternateName: site.nameBn, url: abs("/"), logo: abs("/pwa/icon-512.png") });

const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : undefined);
const clean = (o: Ld): Ld => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length)));

/** Home page: who we are and the site search box. */
export function siteLd(locale: string): Ld {
  return {
    "@context": "https://schema.org",
    "@graph": [
      org(),
      {
        // Google's site name comes from this block: the name in both scripts plus the domain, so a
        // search for "nirdeshona" (Latin) or "নির্দেশনা" both match. The url is the domain root.
        "@type": "WebSite",
        "@id": abs("/#site"),
        url: abs("/"),
        name: locale === "bn" ? site.nameBn : site.name,
        alternateName: [locale === "bn" ? site.name : site.nameBn, new URL(site.url).hostname.replace(/^www\./, "")],
        inLanguage: locale,
        publisher: { "@id": abs("/#org") },
        potentialAction: { "@type": "SearchAction", target: `${abs(`/${locale}/search`)}?q={q}`, "query-input": "required name=q" },
      },
    ],
  };
}

export function breadcrumbLd(items: { label: string; href?: string }[]): Ld {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => clean({ "@type": "ListItem", position: i + 1, name: c.label, item: c.href ? abs(c.href) : undefined })),
  };
}

type Person = { name: string; url?: string | null };
const person = (p: Person) => clean({ "@type": "Person", name: p.name, url: p.url ? abs(p.url) : undefined });

export function articleLd(a: {
  url: string;
  title: string;
  description?: string | null;
  image?: string | null;
  locale: string;
  publishedAt?: Date | string | null;
  updatedAt?: Date | string | null;
  authors: Person[];
  section?: string;
  words?: number;
}): Ld {
  return clean({
    "@context": "https://schema.org",
    "@type": "Article",
    mainEntityOfPage: abs(a.url),
    headline: a.title.slice(0, 110),
    description: a.description,
    image: a.image ? [abs(a.image)] : undefined,
    inLanguage: a.locale,
    datePublished: iso(a.publishedAt),
    dateModified: iso(a.updatedAt ?? a.publishedAt),
    author: a.authors.length ? a.authors.map(person) : [{ "@id": abs("/#org") }],
    publisher: org(),
    articleSection: a.section,
    wordCount: a.words,
  });
}

export function courseLd(c: {
  url: string;
  title: string;
  description?: string | null;
  image?: string | null;
  locale: string;
  instructor?: string | null;
  rating?: number | null;
  reviews?: number;
  lessons: number;
  minutes: number;
  /** Sold, not free: its price, or null when it comes only in a package. */
  sold?: { priceBdt: number | null } | null;
}): Ld {
  return clean({
    "@context": "https://schema.org",
    "@type": "Course",
    url: abs(c.url),
    name: c.title,
    description: c.description || c.title,
    image: c.image ? abs(c.image) : undefined,
    inLanguage: c.locale,
    provider: org(),
    offers: !c.sold ? { "@type": "Offer", category: "Free", price: 0, priceCurrency: "BDT" } : c.sold.priceBdt ? { "@type": "Offer", category: "Paid", price: c.sold.priceBdt, priceCurrency: "BDT", url: abs(c.url) } : undefined,
    hasCourseInstance: clean({
      "@type": "CourseInstance",
      courseMode: "Online",
      instructor: c.instructor ? { "@type": "Person", name: c.instructor } : undefined,
      courseWorkload: c.minutes ? `PT${Math.max(1, Math.round(c.minutes / 60))}H` : undefined,
    }),
    aggregateRating: c.rating !== null && c.rating !== undefined && (c.reviews ?? 0) > 0 ? { "@type": "AggregateRating", ratingValue: c.rating, ratingCount: c.reviews, bestRating: 5 } : undefined,
    numberOfLessons: c.lessons || undefined,
  });
}

export function profileLd(p: { url: string; name: string; username?: string | null; bio?: string | null; image?: string | null; joined?: Date | string | null }): Ld {
  return clean({
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: abs(p.url),
    dateCreated: iso(p.joined),
    mainEntity: clean({ "@type": "Person", name: p.name, alternateName: p.username ? `@${p.username}` : undefined, description: p.bio, image: p.image ? abs(p.image) : undefined, url: abs(p.url) }),
  });
}

/** Safe to drop into a <script> tag: "<" can never close it. */
export const ldString = (data: Ld | Ld[]) => JSON.stringify(data).replace(/</g, "\\u003c");

type QuoteAuthor = { name: string; slug: string | null; other?: string | null; bio?: string | null; photo?: string | null; born?: string | null; died?: string | null };
const personLd = (a: QuoteAuthor, locale: string): Ld =>
  clean({ "@type": "Person", ...(a.slug && { "@id": abs(`/quotes/authors/${a.slug}#person`), url: abs(`/${locale}/quotes/authors/${a.slug}`) }), name: a.name, alternateName: a.other && a.other !== a.name ? a.other : null, description: a.bio, image: a.photo ? abs(a.photo) : null, birthDate: a.born, deathDate: a.died });

/** A date schema.org reads: "1861-05-07", "1861", "-0469"; null when the year isn't known. */
export function lifeDate(year: number | null, day: string | null): string | null {
  if (year === null) return null;
  // Year 0 is 1 BC in ISO 8601.
  if (year < 0) return `-${String(-year - 1).padStart(4, "0")}`;
  return `${String(year).padStart(4, "0")}${day ? `-${day}` : ""}`;
}

/** One quote and who said it. An unsure source is not claimed as a citation. */
export function quotationLd(q: { text: string; author: string; authorSlug: string | null; source: string | null; checked: boolean; locale: string; path: string; topic: string | null }): Ld {
  return { "@context": "https://schema.org", ...clean({ "@type": "Quotation", "@id": abs(`${q.path}#quote`), url: abs(q.path), text: q.text, inLanguage: q.locale, about: q.topic, citation: q.checked ? q.source : null, creator: personLd({ name: q.author, slug: q.authorSlug }, q.locale) }) };
}

export function quoteAuthorLd(a: QuoteAuthor, locale: string): Ld {
  return { "@context": "https://schema.org", "@type": "ProfilePage", mainEntity: personLd(a, locale) };
}
