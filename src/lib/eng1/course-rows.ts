import { rowKeyIn } from "@/lib/course-kit/content";
import { KITS } from "@/lib/course-kit/kit";

import { ENG1_UNITS } from "./source";

const written = ENG1_UNITS.filter((c) => c.lessons.length);

/* HSC English 1st Paper as rows of the course system, kept in step by the content seed (scripts/content/kit-courses.ts). Only units that have lessons get a row. */
export const eng1CourseRow = {
  slug: KITS.eng1.slug,
  builtin: KITS.eng1.id,
  locale: "bn",
  title: "এইচএসসি ইংরেজি ১ম পত্র (HSC English 1st Paper)",
  subtitle: "বইয়ের প্রতিটি পাঠ বোঝা আর বোর্ডের ১১টি প্রশ্ন লেখা, দুটোই এক কোর্সে।",
  description: [
    "HSC **English 1st Paper** (কোড ১০৭)-এর Reading ৬০ আর Writing ৪০ নম্বরের প্রস্তুতি এক কোর্সে।",
    "",
    "**বইয়ের পাঠ** অংশে English For Today-র প্রতিটি পাঠ: এক মিনিটে মূল কথা, অংশ ধরে বাংলা ব্যাখ্যা, উচ্চারণসহ শব্দ আর অনুশীলন। **পরীক্ষার প্রশ্ন** অংশে বোর্ডের প্রতিটি প্রশ্নের আলাদা অধ্যায় ও প্র্যাকটিস সেট, উত্তর মেলালে কারণসহ ভুল দেখা যায়।",
  ].join("\n"),
  outcomes: ["বইয়ের প্রতিটি পাঠের মূল কথা নিজের ভাষায় লিখতে পারবে", "বোর্ডের ১১টি প্রশ্নের প্রতিটির নিয়ম জেনে উত্তর দিতে পারবে", "অচেনা passage পড়ে বুঝতে পারবে"],
  requirements: ["English For Today বই (NCTB-র ওয়েবসাইটে বিনা মূল্যে)", "একটি ফোন বা কম্পিউটার"],
  category: "hsc" as const,
  difficulty: "intermediate" as const,
};

export const eng1ModuleRows = () => written.map((c) => ({ builtinKey: `u${c.n}`, title: c.title, sort: c.n }));

export const eng1LessonRows = () =>
  written.flatMap((c) =>
    c.lessons.map((l, i) => ({
      builtinKey: rowKeyIn(KITS.eng1, c, l),
      moduleKey: `u${c.n}`,
      title: l.title,
      minutes: l.minutes,
      // Room for units that are written later.
      sort: c.n * 100 + i,
      body: [`*${l.en}*`, "", ...l.objectives.map((o) => `- ${o}`)].join("\n"),
    })),
  );
