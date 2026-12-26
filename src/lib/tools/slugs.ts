/** Addresses of the free tools (components/tools/registry.tsx renders them). */
export const TOOL_SLUGS = [
  "gpa-calculator",
  "cgpa-calculator",
  "word-counter",
  "stopwatch-timer",
  "typing-practice",
  "photo-resizer",
  "cv-maker",
  "letter-maker",
  "age-calculator",
  "taka-in-words",
  "land-converter",
  "qr-code-generator",
  "image-to-pdf",
  "percentage-calculator",
  "bangla-date",
] as const;

export type ToolSlug = (typeof TOOL_SLUGS)[number];

/** Each tool's key in the dictionary (`t.tools[key]`), for server code that needs names without the icons. */
export const TOOL_KEYS = {
  "cv-maker": "cv",
  "age-calculator": "age",
  "photo-resizer": "resizer",
  "image-to-pdf": "imgpdf",
  "letter-maker": "letter",
  "gpa-calculator": "gpa",
  "cgpa-calculator": "cgpa",
  "typing-practice": "typing",
  "word-counter": "words",
  "taka-in-words": "amount",
  "percentage-calculator": "percent",
  "land-converter": "land",
  "bangla-date": "bdate",
  "qr-code-generator": "qr",
  "stopwatch-timer": "clock",
} as const satisfies Record<ToolSlug, string>;
