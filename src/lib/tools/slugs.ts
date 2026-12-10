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
