import type { Kind } from "./model";

/** Names, one-line help and a starter example per kind (admin editor + docs). */
export const KIND_INFO: Record<Kind, { en: string; bn: string; help: string; example: string }> = {
  choice: {
    en: "Multiple choice",
    bn: "বহুনির্বাচনি",
    help: "Question first. Then one option per line: `* right`, `- wrong`. Two or more `*` = pick several. Optional tip after `::`.",
    example: "বাংলাদেশের রাজধানী কোনটি?\n* ঢাকা\n- চট্টগ্রাম :: চট্টগ্রাম বন্দরনগরী, রাজধানী নয়।\n- খুলনা\n- রাজশাহী",
  },
  true_false: {
    en: "True / false",
    bn: "সত্য / মিথ্যা",
    help: "The statement, then a last line `= true` or `= false` (সত্য / মিথ্যা).",
    example: "পানি ১০০ ডিগ্রি সেলসিয়াসে ফোটে (সমুদ্রপৃষ্ঠে)।\n= সত্য",
  },
  blanks: {
    en: "Fill in the blanks",
    bn: "শূন্যস্থান পূরণ",
    help: "Answers between asterisks: `*Dhaka*`. Alternatives with `/`: `*Dhaka/ঢাকা*`. Add wrong choices with `|` to make that blank a dropdown: `*Dhaka|Khulna|Sylhet*`.",
    example: "বাংলাদেশের রাজধানী *ঢাকা/Dhaka*। দেশের সবচেয়ে বড় সমুদ্রবন্দর *চট্টগ্রাম|মোংলা|পায়রা*।",
  },
  drag_words: {
    en: "Drag the words",
    bn: "শব্দ বসাও",
    help: "Words to drag between asterisks. Optional extra (wrong) words on a line starting with `+ `, comma-separated.",
    example: "সালোকসংশ্লেষণে গাছ *কার্বন ডাই-অক্সাইড* ও *পানি* থেকে খাদ্য তৈরি করে এবং *অক্সিজেন* ছাড়ে।\n+ নাইট্রোজেন, হিলিয়াম",
  },
  mark_words: {
    en: "Mark the words",
    bn: "শব্দ চিহ্নিত করো",
    help: "Optional task, then a line `---`, then the text. Right words between asterisks.",
    example: "নিচের বাক্যে সব বিশেষ্য পদ চিহ্নিত করো।\n---\n*রহিম* প্রতিদিন *স্কুলে* যায় এবং *বই* পড়ে।",
  },
  matching: {
    en: "Matching",
    bn: "মিলকরণ",
    help: "Optional task line, then one pair per line: `left = right`. Extra wrong right-side items: `= item`.",
    example: "দেশের সাথে রাজধানী মেলাও।\nবাংলাদেশ = ঢাকা\nভারত = নয়াদিল্লি\nনেপাল = কাঠমান্ডু\n= করাচি",
  },
  ordering: {
    en: "Put in order",
    bn: "ক্রমানুসারে সাজাও",
    help: "Optional task line, then the items in the right order: `1. …`, `2. …`.",
    example: "ঘটনাগুলো সময় অনুযায়ী সাজাও।\n1. ভাষা আন্দোলন\n2. ছয় দফা\n3. মুক্তিযুদ্ধ",
  },
  grouping: {
    en: "Sort into groups",
    bn: "দলে ভাগ করো",
    help: "Optional task line. Each group: `# Name`, then its items, one per line.",
    example: "ফল আর সবজি আলাদা করো।\n# ফল\nআম\nকলা\n# সবজি\nআলু\nবেগুন",
  },
  short_answer: {
    en: "Short answer",
    bn: "সংক্ষিপ্ত উত্তর",
    help: "Question, then accepted answers: `= answer`, one per line.",
    example: "বাংলাদেশের জাতীয় ফুলের নাম কী?\n= শাপলা\n= water lily",
  },
  numeric: {
    en: "Number answer",
    bn: "সংখ্যা উত্তর",
    help: "Question, then `= value`, optional `~ tolerance` and `unit: kg, কেজি`.",
    example: "৫ কেজি চালের দাম ৩৫০ টাকা হলে ১ কেজির দাম কত?\n= 70\nunit: টাকা, tk",
  },
  summary: {
    en: "Summary",
    bn: "সারসংক্ষেপ",
    help: "Optional task line, empty line, then groups separated by empty lines. In each group mark the true statement with `* `.",
    example: "পাঠের মূল কথাগুলো বেছে নাও।\n\n* পানি জীবনের জন্য অপরিহার্য।\nপানির কোনো প্রয়োজন নেই।\n\n* বিশুদ্ধ পানি রোগ প্রতিরোধে সাহায্য করে।\nযেকোনো পানি পান করা নিরাপদ।",
  },
  flashcards: {
    en: "Flashcards",
    bn: "ফ্ল্যাশকার্ড",
    help: "One card per line: `front | back`.",
    example: "Abundant | প্রচুর\nBenevolent | দয়ালু\nCandid | স্পষ্টবাদী",
  },
  memory: {
    en: "Memory game",
    bn: "মেমোরি গেম",
    help: "2–12 pairs, one per line: `a | b`.",
    example: "H₂O | পানি\nNaCl | লবণ\nCO₂ | কার্বন ডাই-অক্সাইড",
  },
  write_compare: {
    en: "Write, then compare",
    bn: "লিখে মিলিয়ে দেখো",
    help: "The task, a line `---`, the model answer, then optional `keywords: a, b, c`.",
    example: "সালোকসংশ্লেষণ কী? দুই-তিন বাক্যে লেখো।\n---\nসবুজ উদ্ভিদ সূর্যের আলোর উপস্থিতিতে পানি ও কার্বন ডাই-অক্সাইড থেকে শর্করা তৈরি করে এবং অক্সিজেন ত্যাগ করে।\nkeywords: সূর্যের আলো, পানি, কার্বন ডাই-অক্সাইড, অক্সিজেন",
  },
  set: {
    en: "Question set",
    bn: "প্রশ্নসেট",
    help: "Several questions with a total score. Start each with `=== type` (choice, true_false, blanks, drag_words, mark_words, matching, ordering, grouping, short_answer, numeric), then that type's text.",
    example: "=== choice\n২ + ৩ = ?\n* ৫\n- ৬\n- ৪\n=== true_false\nসূর্য পূর্ব দিকে ওঠে।\n= সত্য\n=== short_answer\nবাংলাদেশের জাতীয় পাখি কী?\n= দোয়েল",
  },
  timeline: {
    en: "Timeline",
    bn: "সময়রেখা",
    help: "Optional title line, then one event per line: `date | title | details (optional)`.",
    example: "বাংলাদেশের স্বাধীনতার পথে\n1952 | ভাষা আন্দোলন | ২১ ফেব্রুয়ারি মাতৃভাষার দাবিতে আন্দোলন।\n1966 | ছয় দফা\n1971 | মুক্তিযুদ্ধ | ২৬ মার্চ স্বাধীনতার ঘোষণা, ১৬ ডিসেম্বর বিজয়।",
  },
  hotspot: {
    en: "Find the spot (image)",
    bn: "ছবিতে জায়গা খোঁজো",
    help: "`image: <uploaded file or link>`, the question, then areas in percent of the picture: `* x, y, width, height label` (right) or `- …` (wrong), optional tip after `::`.",
    example: "image: /exercises/solar-system.svg\nছবিতে পৃথিবী কোনটি?\n* 46, 40, 8, 20 পৃথিবী\n- 59, 41, 7, 18 মঙ্গল :: এটি মঙ্গল, লাল রঙের গ্রহ।\n- 33, 41, 7, 18 শুক্র :: এটি শুক্র, সূর্য থেকে দ্বিতীয় গ্রহ।",
  },
  video: {
    en: "Interactive video",
    bn: "ইন্টারঅ্যাকটিভ ভিডিও",
    help: "`video: <YouTube link>`, then for each question a line `=== time type` (time like 1:30; type: choice, true_false, blanks, drag_words, mark_words, matching, ordering, grouping, short_answer, numeric), then that type's text. The video pauses there until the question is answered.",
    example: "video: https://www.youtube.com/watch?v=aqz-KE-bpKQ\n=== 0:30 choice\nভিডিওর প্রধান চরিত্র কোন প্রাণী?\n* খরগোশ\n- হাতি\n- বাঘ\n=== 1:00 true_false\nভিডিওটি একটি অ্যানিমেশন।\n= সত্য",
  },
  labelling: {
    en: "Label the picture",
    bn: "ছবিতে নাম বসাও",
    help: "`image: <uploaded file or link>`, optional task, then points in percent: `@ x, y = label`. Extra wrong labels: `+ a, b`.",
    example: "image: /exercises/plant-cell.svg\nউদ্ভিদকোষের অংশগুলোর নাম বসাও।\n@ 50, 50 = নিউক্লিয়াস\n@ 7, 50 = কোষপ্রাচীর\n@ 25, 30 = ক্লোরোপ্লাস্ট\n@ 70, 55 = কোষগহ্বর\n+ মাইটোকন্ড্রিয়া",
  },
};
