import { KITS } from "@/lib/course-kit/kit";
import { rowKeyIn } from "@/lib/course-kit/content";

import { ENG2_UNITS } from "./source";

const written = ENG2_UNITS.filter((c) => c.lessons.length);

/*
 * HSC English 2nd Paper as rows of the course system, kept in step by the content seed like HSC ICT
 * (lib/ict/course-rows.ts). Only modules that have lessons get a row.
 */
export const eng2CourseRow = {
  slug: KITS.eng2.slug,
  builtin: KITS.eng2.id,
  locale: "bn",
  title: "এইচএসসি ইংরেজি ২য় পত্র (HSC English 2nd Paper)",
  subtitle: "বোর্ড প্রশ্নের প্রতিটি অংশের আলাদা মডিউল: বাংলায় নিয়ম, ইংরেজিতে উদাহরণ, ব্যাকরণ ল্যাব আর বোর্ড-ধাঁচের সেট।",
  description: [
    "HSC **English 2nd Paper** (কোড ১০৮)-এর ব্যাকরণ ৬০ আর লেখা ৪০ নম্বরের প্রস্তুতি এক কোর্সে।",
    "",
    "প্রতিটি পাঠে একটি নিয়ম: সহজ ব্যাখ্যা, পরিচিত জীবনের উদাহরণ, ব্যতিক্রম, বোর্ডে যেভাবে আসে আর সাধারণ ভুল। প্রতিটি উত্তরের সাথে লেখা থাকে কোন নিয়মে উত্তরটি এল।",
  ].join("\n"),
  outcomes: ["ব্যাকরণের ১২টি প্রশ্নের নিয়ম বুঝে উত্তর লিখতে পারবে", "নিজের বাক্যের ভুল নিজে ধরতে পারবে", "চিঠি, ইমেইল, প্রতিবেদন, অনুচ্ছেদ ও রচনা ঠিক কাঠামোয় লিখতে পারবে"],
  requirements: ["ব্যাকরণ দুর্বল হলেও চলবে, ভিত্তি মডিউল একদম শুরু থেকে", "একটি ফোন বা কম্পিউটার"],
  category: "hsc" as const,
  difficulty: "intermediate" as const,
};

const bn = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

export const eng2ModuleRows = () => written.map((c) => ({ builtinKey: `m${c.n}`, title: `মডিউল ${bn(c.n)}: ${c.title}`, sort: c.n }));

export const eng2LessonRows = () =>
  written.flatMap((c) =>
    c.lessons.map((l, i) => ({
      builtinKey: rowKeyIn(KITS.eng2, c, l),
      moduleKey: `m${c.n}`,
      title: l.title,
      minutes: l.minutes,
      // Room for modules that are written later.
      sort: c.n * 100 + i,
      body: [`*${l.en}*`, "", ...l.objectives.map((o) => `- ${o}`)].join("\n"),
    })),
  );
