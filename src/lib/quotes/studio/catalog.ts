/*
 * Everything the picture studio offers: fonts, backgrounds, ornaments, sizes and ready templates. Plain data:
 * a new font, background or template is one more row here (fonts can also be added in the admin: ./fonts.ts).
 * Licences: public/fonts/LICENCES-quote-fonts.txt for the fonts, `by` and `from` for the photos; all else is
 * drawn by our own code (components/quotes/studio/paint.ts).
 */

export const SIZES = {
  post: [1080, 1350],
  story: [1080, 1920],
  square: [1080, 1080],
  phone: [1080, 2340],
  a4: [1240, 1754],
  /** Links show this one; it is drawn by staff browsers, never offered in the studio. */
  wide: [1200, 630],
} as const;
export type Size = keyof typeof SIZES;
export const STUDIO_SIZES = ["post", "story", "square", "phone", "a4"] as const satisfies Size[];

export type FontKind = "poster" | "hand" | "script" | "book" | "modern" | "old";
export type StudioFont = {
  id: string;
  bn: string;
  en: string;
  kind: FontKind;
  family: string;
  weight: number;
  /** Line height that keeps signs above and below the letters apart. */
  line: number;
  /** Drawn at this share of the usual size: some fonts are bigger or smaller on their body. */
  scale?: number;
  /** public/fonts/<file>-bengali.woff2; null: the site's own font. */
  file: string | null;
  /** False: no Latin letters of its own, `pair` lends them. */
  latin?: boolean;
  pair?: string;
  /** A font added in the admin: one file, wherever it is kept. */
  url?: string;
};
export const FONTS: StudioFont[] = [
  { id: "mridul", bn: "মৃদুল", en: "Mridul", kind: "poster", family: "ND Q Mridul", weight: 400, line: 1.42, file: "quote-mridul", latin: true },
  { id: "baloo", bn: "বালু", en: "Baloo", kind: "poster", family: "ND Q Baloo", weight: 400, line: 1.4, file: "quote-baloo", latin: true },
  { id: "december", bn: "১৬ ডিসেম্বর", en: "16 December", kind: "poster", family: "ND Q December", weight: 400, line: 1.4, scale: 0.9, file: "quote-december", latin: true },
  { id: "sadia", bn: "সাদিয়া মুনতাহা", en: "Sadia Moontaha", kind: "hand", family: "ND Q Sadia", weight: 400, line: 1.42, scale: 1.04, file: "quote-sadia", pair: "atma" },
  { id: "atma", bn: "আত্মা", en: "Atma", kind: "hand", family: "ND Q Atma", weight: 400, line: 1.42, file: "quote-atma", latin: true },
  { id: "punarbhaba", bn: "পুনর্ভবা", en: "Punarbhaba", kind: "hand", family: "ND Q Punarbhaba", weight: 400, line: 1.45, scale: 1.06, file: "quote-punarbhaba", latin: true },
  { id: "galada", bn: "গালাদা", en: "Galada", kind: "script", family: "ND Q Galada", weight: 400, line: 1.45, file: "quote-galada", latin: true },
  { id: "sumit", bn: "সুমিত", en: "Sumit", kind: "script", family: "ND Q Sumit", weight: 400, line: 1.45, file: "quote-sumit", latin: true },
  { id: "tiro", bn: "তিরো", en: "Tiro", kind: "book", family: "ND Q Tiro", weight: 400, line: 1.45, file: "quote-tiro", latin: true },
  { id: "serif", bn: "নোটো সেরিফ", en: "Noto Serif", kind: "book", family: "ND Q Serif", weight: 400, line: 1.52, file: "quote-serif", latin: true },
  { id: "hind", bn: "হিন্দ শিলিগুড়ি", en: "Hind Siliguri", kind: "modern", family: "Hind Siliguri", weight: 700, line: 1.45, file: null, latin: true },
  { id: "bornomala", bn: "বর্ণমালা", en: "Bornomala", kind: "old", family: "ND Q Bornomala", weight: 400, line: 1.45, scale: 0.96, file: "quote-bornomala", latin: true },
];

export type BackKind = "plain" | "gradient" | "pattern" | "paper" | "photo";
export type Back = {
  id: string;
  kind: BackKind;
  bn: string;
  en: string;
  /** Main colour, or the first of a gradient. */
  bg: string;
  to?: string[];
  fg: string;
  accent: string;
  /** Photos: who made it and where it comes from, all CC0. */
  by?: string;
  from?: string;
  /** Photos: the part kept when the sides are cut, 0 to 1. */
  at?: number;
};
const commons = (f: string) => `https://commons.wikimedia.org/wiki/File:${f}`;
export const BACKS: Back[] = [
  { id: "ink", kind: "plain", bn: "কালি", en: "Ink", bg: "#141416", fg: "#ffffff", accent: "#e8746c" },
  { id: "white", kind: "plain", bn: "সাদা", en: "White", bg: "#ffffff", fg: "#17171a", accent: "#b8453f" },
  { id: "cream", kind: "plain", bn: "ক্রিম", en: "Cream", bg: "#faf4e8", fg: "#2a2118", accent: "#b1552c" },
  { id: "sand", kind: "plain", bn: "বালি", en: "Sand", bg: "#ecd9b6", fg: "#3a2915", accent: "#9c4a17" },
  { id: "blush", kind: "plain", bn: "গোলাপি", en: "Blush", bg: "#f8dcd8", fg: "#5a1f2a", accent: "#b93a55" },
  { id: "sky", kind: "plain", bn: "আকাশি", en: "Sky", bg: "#cfe5f3", fg: "#12324a", accent: "#1f6d9e" },
  { id: "mustard", kind: "plain", bn: "সর্ষে", en: "Mustard", bg: "#f2b62b", fg: "#241a05", accent: "#8c2a12" },
  { id: "brick", kind: "plain", bn: "পোড়ামাটি", en: "Terracotta", bg: "#a8452b", fg: "#fff4e6", accent: "#ffd28a" },
  { id: "crimson", kind: "plain", bn: "আলতা", en: "Crimson", bg: "#7d1f2b", fg: "#fff5f0", accent: "#ffc2ad" },
  { id: "bottle", kind: "plain", bn: "সবুজ", en: "Bottle green", bg: "#0f4a38", fg: "#f3faf2", accent: "#f0c75e" },
  { id: "navy", kind: "plain", bn: "নীল", en: "Navy", bg: "#16305a", fg: "#f0f6ff", accent: "#9fd0ff" },
  { id: "plum", kind: "plain", bn: "বেগুনি", en: "Plum", bg: "#3f2358", fg: "#f9f2ff", accent: "#f0b8e0" },

  { id: "dawn", kind: "gradient", bn: "ভোর", en: "Dawn", bg: "#ffd9a0", to: ["#ff9d7e", "#e8628a"], fg: "#40121f", accent: "#8a1c42" },
  { id: "mango", kind: "gradient", bn: "আম", en: "Mango", bg: "#ffd55a", to: ["#f8941e"], fg: "#33190a", accent: "#8c2a12" },
  { id: "lotus", kind: "gradient", bn: "শাপলা", en: "Lotus", bg: "#fbe3f0", to: ["#d9d3f7", "#bfdcf5"], fg: "#33265a", accent: "#a6417f" },
  { id: "sea", kind: "gradient", bn: "সাগর", en: "Sea", bg: "#0b3b52", to: ["#177a83"], fg: "#f0fbfa", accent: "#a5efdc" },
  { id: "leaf", kind: "gradient", bn: "পাতা", en: "Leaf", bg: "#0e3f35", to: ["#3b8258"], fg: "#f5fbef", accent: "#d8f08c" },
  { id: "evening", kind: "gradient", bn: "সন্ধ্যা", en: "Evening", bg: "#1b1140", to: ["#5b2a72", "#c2536b"], fg: "#fff6f2", accent: "#ffc98f" },
  { id: "midnight", kind: "gradient", bn: "রাত", en: "Midnight", bg: "#090f1f", to: ["#1f3a5f"], fg: "#eef4ff", accent: "#f2d58a" },
  { id: "ember", kind: "gradient", bn: "আগুন", en: "Ember", bg: "#260b0c", to: ["#8e2422"], fg: "#fff2ea", accent: "#ffb26b" },

  { id: "kantha", kind: "pattern", bn: "নকশি কাঁথা", en: "Nakshi kantha", bg: "#8a2331", fg: "#fff6ea", accent: "#ffd79b" },
  { id: "jamdani", kind: "pattern", bn: "জামদানি", en: "Jamdani", bg: "#f6efe0", fg: "#1f2f52", accent: "#2c4c8c" },
  { id: "alpona", kind: "pattern", bn: "আলপনা", en: "Alpana", bg: "#b04a2a", fg: "#fffaf0", accent: "#fff3dc" },
  { id: "rickshaw", kind: "pattern", bn: "রিকশাচিত্র", en: "Rickshaw art", bg: "#0c6a6d", fg: "#fffbe8", accent: "#ffd23f" },
  { id: "stars8", kind: "pattern", bn: "জ্যামিতিক", en: "Geometric", bg: "#0d4538", fg: "#f7f9ec", accent: "#e6c36a" },
  { id: "grid", kind: "pattern", bn: "গ্রিড", en: "Grid", bg: "#17181c", fg: "#ffffff", accent: "#ff8a7d" },
  { id: "waves", kind: "pattern", bn: "ঢেউ", en: "Waves", bg: "#e2eff2", fg: "#123845", accent: "#1f7f93" },
  { id: "flag", kind: "pattern", bn: "লাল-সবুজ", en: "Red and green", bg: "#00573f", fg: "#ffffff", accent: "#ffd66b" },

  { id: "oldpage", kind: "paper", bn: "পুরোনো কাগজ", en: "Old paper", bg: "#e6cfa3", fg: "#3b2612", accent: "#7c3417" },
  { id: "ruled", kind: "paper", bn: "খাতার পাতা", en: "Notebook", bg: "#fcfaf2", fg: "#1c2f66", accent: "#d2443f" },
  { id: "kraft", kind: "paper", bn: "দেয়ালিকা", en: "Wall board", bg: "#c89b66", fg: "#2b1c10", accent: "#b3312c" },
  { id: "wash", kind: "paper", bn: "জলরং", en: "Watercolour", bg: "#fbf8f1", fg: "#24324a", accent: "#c8574a" },

  { id: "boat", kind: "photo", bn: "নদী ও নৌকা", en: "River and boat", bg: "#43698f", fg: "#ffffff", accent: "#ffd9a0", by: "Md Shuvo Sheikh", from: commons("A_river_beside_boat,_sunset_moment.jpg") },
  { id: "paddy", kind: "photo", bn: "ধানখেত", en: "Paddy field", bg: "#907c6e", fg: "#ffffff", accent: "#ffe0c2", by: "Tripathi107", from: commons("Paddy_field_in_evening_light.jpg") },
  { id: "clouds", kind: "photo", bn: "মেঘ", en: "Clouds", bg: "#5b7599", fg: "#ffffff", accent: "#ffe9a8", by: "Aaron Guzman", from: commons("Clouds_(Unsplash).jpg") },
  { id: "above", kind: "photo", bn: "মেঘের ওপরে", en: "Above the clouds", bg: "#a69b91", fg: "#ffffff", accent: "#ffe2b8", by: "Liane Metzler", from: commons("Summer_above_the_clouds_(Unsplash).jpg") },
  { id: "stars", kind: "photo", bn: "তারাভরা রাত", en: "Starry night", bg: "#3b1d3b", fg: "#ffffff", accent: "#ffcfa8", by: "Vincentiu Solomon", from: commons("Sublime_purple_night_sky_(Unsplash).jpg") },
  { id: "mist", kind: "photo", bn: "কুয়াশা", en: "Mist", bg: "#4a5f77", fg: "#ffffff", accent: "#cfe4f5", by: "Ted Moravec", from: commons("Foggy_forest_-_Rinderschinken,_St._Jakob_in_Defereggen,_Tyrol.jpg") },
  { id: "rain", kind: "photo", bn: "বৃষ্টি", en: "Rain", bg: "#525152", fg: "#ffffff", accent: "#cfe0ea", by: "W.carter", from: commons("Raindrops_on_a_window_in_Brastad_3.jpg") },
  { id: "rose", kind: "photo", bn: "গোলাপ", en: "Rose", bg: "#2a1d1c", fg: "#ffffff", accent: "#ffc6b8", by: "Sheelah Brennan", from: commons("In_Bloom_(Unsplash).jpg"), at: 0.38 },
  { id: "books", kind: "photo", bn: "পুরোনো বই", en: "Old books", bg: "#3d2e24", fg: "#ffffff", accent: "#ffcf9a", by: "Roman Kraft", from: commons("Old_books_on_a_shelf_(Unsplash).jpg"), at: 0.45 },
  { id: "dhaka", kind: "photo", bn: "রাতের ঢাকা", en: "Dhaka at night", bg: "#383738", fg: "#ffffff", accent: "#ffd58c", by: "DeloarAkram", from: commons("Mirpur_1_night_view_03.jpg") },
];
/** A look as counted in feed_uses: l:t:<template>, l:f:<font>, l:b:<background>. Fonts of the admin start with "x-". */
export const isLook = (item: string) => {
  const [l, kind, id] = item.split(":");
  if (l !== "l" || !id) return false;
  return kind === "t" ? TEMPLATES.some((t) => t.id === id) : kind === "b" ? BACKS.some((b) => b.id === id) : FONTS.some((f) => f.id === id) || /^x-[a-z0-9-]{2,36}$/.test(id);
};
/** The reader's own photo: it stays in the browser. */
export const OWN = "own";

/** Colours for the words; "auto" is the background's own. */
export const INKS = ["#ffffff", "#141416", "#ffd23f", "#ff8a5c", "#e5484d", "#f59ec0", "#b18cff", "#6cb8ff", "#46c7b0", "#9bd651", "#7c3417", "#16305a"] as const;

export const DECOS = ["mark", "line", "frame", "corner", "flower", "alpana"] as const;
export type Deco = (typeof DECOS)[number];
/** Each has this many forms, 1 to 3; 0 or nothing: not used. */
export const DECO_FORMS = 3;

export const AUTHOR_STYLES = ["line", "dash", "pill", "plain", "font"] as const;
export type AuthorStyle = (typeof AUTHOR_STYLES)[number];

export type Align = "left" | "center" | "right";
export type Design = {
  template: string;
  size: Size;
  font: string;
  bg: string;
  /** Photos, 0 to 100. */
  blur: number;
  dim: number;
  align: Align;
  /** Percent of the size the words get by themselves. */
  scale: number;
  /** Percent of the font's own line height. */
  line: number;
  /** Moved from the middle, in thousandths of the width and height. */
  x: number;
  y: number;
  /** "auto" or a colour; `ink2` makes it a gradient. */
  ink: string;
  ink2: string | null;
  shadow: boolean;
  outline: boolean;
  band: boolean;
  /** Numbers of the words after which a new line starts. */
  breaks: number[];
  /** Numbers of the words that look different, and how. */
  marked: number[];
  markInk: string;
  markScale: number;
  markFont: string | null;
  author: AuthorStyle;
  deco: Partial<Record<Deco, number>>;
  logo: Align;
};
export const BASE: Omit<Design, "template" | "font" | "bg"> = {
  size: "post", blur: 0, dim: 30, align: "center", scale: 100, line: 100, x: 0, y: 0, ink: "auto", ink2: null, shadow: false, outline: false, band: false,
  breaks: [], marked: [], markInk: "accent", markScale: 100, markFont: null, author: "line", deco: {}, logo: "left",
};

export type TemplateKind = "minimal" | "deshi" | "literary" | "inspire" | "nature" | "love" | "islamic" | "country" | "wall";
export type Template = { id: string; kind: TemplateKind; bn: string; en: string; /** Topics of quotes it suits, best first. */ topics: string[]; look: Pick<Design, "font" | "bg"> & Partial<Omit<Design, "template" | "size" | "breaks" | "marked">> };
export const TEMPLATES: Template[] = [
  { id: "ink", kind: "minimal", bn: "কালি", en: "Ink", topics: ["philosophy", "humanity", "time"], look: { font: "hind", bg: "ink", align: "left", deco: { mark: 1 } } },
  { id: "quiet", kind: "minimal", bn: "নিরিবিলি", en: "Quiet", topics: ["philosophy", "literature", "life"], look: { font: "tiro", bg: "cream", deco: { line: 1 }, author: "plain", logo: "center" } },
  { id: "grid", kind: "minimal", bn: "গ্রিড", en: "Grid", topics: ["learning", "success", "humanity"], look: { font: "baloo", bg: "grid", align: "left", deco: { mark: 2 }, author: "pill" } },
  { id: "kantha", kind: "deshi", bn: "নকশি কাঁথা", en: "Nakshi kantha", topics: ["parents", "proverbs", "love"], look: { font: "galada", bg: "kantha", author: "plain", logo: "center" } },
  { id: "alpona", kind: "deshi", bn: "আলপনা", en: "Alpana", topics: ["proverbs", "parents", "homeland"], look: { font: "punarbhaba", bg: "alpona", author: "dash", logo: "center" } },
  { id: "rickshaw", kind: "deshi", bn: "রিকশাচিত্র", en: "Rickshaw art", topics: ["proverbs", "friendship", "life"], look: { font: "mridul", bg: "rickshaw", ink: "#ffd23f", outline: true, author: "pill", logo: "center" } },
  { id: "page", kind: "literary", bn: "পুরোনো পাতা", en: "Old page", topics: ["literature", "time", "philosophy"], look: { font: "bornomala", bg: "oldpage", deco: { frame: 1, line: 2 }, author: "dash", logo: "center" } },
  { id: "notebook", kind: "literary", bn: "খাতার পাতা", en: "Notebook", topics: ["learning", "friendship", "sorrow"], look: { font: "sadia", bg: "ruled", align: "left", author: "dash" } },
  { id: "dawn", kind: "inspire", bn: "ভোর", en: "Dawn", topics: ["inspiration", "patience", "friendship"], look: { font: "baloo", bg: "dawn", align: "left", deco: { mark: 3 }, author: "pill" } },
  { id: "bold", kind: "inspire", bn: "জোরালো", en: "Bold", topics: ["success", "inspiration", "patience"], look: { font: "mridul", bg: "mustard", align: "left", deco: { corner: 3 }, author: "line", logo: "center" } },
  { id: "river", kind: "nature", bn: "নদী", en: "River", topics: ["life", "time", "homeland"], look: { font: "atma", bg: "boat", dim: 35, shadow: true, author: "dash" } },
  { id: "mist", kind: "nature", bn: "কুয়াশা", en: "Mist", topics: ["sorrow", "patience", "life"], look: { font: "serif", bg: "mist", dim: 25, deco: { line: 1 }, author: "plain", logo: "center" } },
  { id: "rose", kind: "love", bn: "গোলাপ", en: "Rose", topics: ["love", "sorrow"], look: { font: "galada", bg: "rose", dim: 50, author: "dash", logo: "center" } },
  { id: "noor", kind: "islamic", bn: "নূর", en: "Noor", topics: ["faith"], look: { font: "sumit", bg: "stars8", deco: { frame: 2 }, author: "plain", logo: "center" } },
  { id: "flag", kind: "country", bn: "লাল-সবুজ", en: "Red and green", topics: ["homeland"], look: { font: "december", bg: "flag", author: "line", logo: "center" } },
  { id: "wall", kind: "wall", bn: "দেয়ালিকা", en: "Wall magazine", topics: ["learning", "humanity", "homeland", "literature"], look: { font: "december", bg: "kraft", deco: { flower: 1 }, author: "pill", logo: "center" } },
];
