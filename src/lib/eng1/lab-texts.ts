/* Texts of the 1st Paper's labs, our own; never a practice set's, so nothing of those is given away. Safe for the browser. */

/** Why a sentence is left out of a summary. */
export const DROPS = { example: "উদাহরণ", number: "খুঁটিনাটি সংখ্যা", again: "একই কথা আবার", speech: "কারও কথা", extra: "বাড়তি বর্ণনা" } as const;
/** A sentence of a passage: `short` is how a summary says it; `drop` is why a summary leaves it out. */
export type ShortLine = { t: string; short: string } | { t: string; drop: keyof typeof DROPS; why: string };
export const SHORT_TEXTS: { name: string; lines: ShortLine[]; /** The same points joined into one flowing summary. */ best: string }[] = [
  {
    name: "গাছ ও শহর",
    lines: [
      { t: "Trees make a city a better place to live in.", short: "Trees make a city better to live in." },
      { t: "They take in the smoke and dust that buses and factories throw out all day.", short: "They clean the air." },
      { t: "My uncle's street, for example, has forty rain trees on both sides.", drop: "example", why: "মামার রাস্তা একটি উদাহরণ। মূল কথাটি আগেই বলা হয়েছে।" },
      { t: "In summer a street with trees can be several degrees cooler than a bare one.", short: "They keep the streets cool." },
      { t: "In other words, shady roads are not as hot as open ones.", drop: "again", why: "**In other words** বলেই দিচ্ছে, আগের কথাটিই আবার।" },
      { t: "Yet many old trees are cut down every year for roads and markets.", short: "Yet many are cut down for roads and markets." },
      { t: "\"We loved that old banyan,\" says a tea seller.", drop: "speech", why: "কারও মুখের কথা summary-তে যায় না।" },
      { t: "If we do not plant new ones now, our children will grow up in hot and dirty cities.", short: "So we must plant new trees now for our children." },
    ],
    best: "Trees make a city better to live in, for they clean the air and keep the streets cool. Yet many are cut down for roads and markets, so we must plant new ones now for our children.",
  },
  {
    name: "রাত জাগা",
    lines: [
      { t: "Many students stay awake late at night before an exam.", short: "Many students stay up late before exams." },
      { t: "They think that more hours with books mean better marks.", short: "They hope for better marks." },
      { t: "Nabil, a student of class twelve, once read until 4 a.m. for three nights.", drop: "example", why: "একজনের ঘটনা, মূল কথার প্রমাণ মাত্র।" },
      { t: "In fact, the brain keeps what we read while we are asleep.", short: "But the brain stores lessons during sleep." },
      { t: "Most young people need about eight hours of sleep.", short: "Young people need about eight hours of it." },
      { t: "Without rest we forget easily, lose our temper and make silly mistakes.", short: "Without rest they forget and make mistakes." },
      { t: "Some even drink five or six cups of tea to keep their eyes open.", drop: "extra", why: "চায়ের কথা শুনতে ভালো, কিন্তু বাদ দিলে কোনো মূল কথা হারায় না।" },
      { t: "A regular routine is therefore better than a few sleepless nights.", short: "So a regular routine is better than sleepless nights." },
    ],
    best: "Many students stay up late before exams, hoping for better marks. But the brain stores lessons during sleep, and young people need about eight hours of it. Without rest they forget and make mistakes, so a regular routine is better.",
  },
  {
    name: "নদীভাঙন",
    lines: [
      { t: "River erosion makes thousands of people homeless in Bangladesh every year.", short: "Every year river erosion makes thousands homeless in Bangladesh." },
      { t: "In one night a family may lose its house, its land and its trees.", short: "Families lose their homes and land overnight." },
      { t: "Karim Mia's house was 200 yards from the river in June and 12 yards in August.", drop: "number", why: "একজনের বাড়ির মাপ, খুঁটিনাটি তথ্য।" },
      { t: "Most of these people move to the slums of big towns.", short: "They move to city slums." },
      { t: "There they pull rickshaws or work as day labourers.", short: "There they do hard work for little money." },
      { t: "Their life is very hard, and it is not easy for them at all.", drop: "again", why: "**hard** আর **not easy**, একই কথা দুবার।" },
      { t: "Their children often leave school to earn money.", short: "Their children leave school." },
      { t: "Strong banks and early warning can save many of them.", short: "Strong banks and early warning can save many." },
    ],
    best: "Every year river erosion makes thousands homeless in Bangladesh. Families lose their homes and land overnight and move to city slums, where they do hard work and their children leave school. Strong banks and early warning can save many of them.",
  },
];
export const wordCount = (t: string) => t.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
/** The summary the kept sentences make: a main one in its short form, any other as it stands. */
export const shortened = (i: number, out: number[]) => SHORT_TEXTS[i].lines.filter((_, k) => !out.includes(k)).map((l) => ("short" in l ? l.short : l.t)).join(" ");

/** How a box of a flow chart is built: every box must be built like the first. */
export const FORMS = { ing: "Verb + ing", noun: "Noun phrase", full: "পুরো sentence" } as const;
export type Form = keyof typeof FORMS;
export type FlowChip = { t: string; form: Form; /** Its box, 1 to 5 (box 0 is given); none when the passage's point is not asked. */ box?: number; why?: string };
export const FLOW_TEXTS: { name: string; passage: string; ask: string; first: { t: string; form: Form }; chips: FlowChip[] }[] = [
  {
    name: "চায়ের পাতা",
    passage: "Tea has a long journey before it reaches our cups. First, workers pick two leaves and a bud by hand. The leaves are then spread on long trays so that they lose water. After that a machine rolls them, and their juice comes out. The rolled leaves are left in a cool room, where they turn brown. Hot air dries them next. At last the tea is sorted by size and packed in boxes.",
    ask: "Make a flow chart showing the stages of making tea.",
    first: { t: "Picking the leaves by hand", form: "ing" },
    chips: [
      { t: "Drying them with hot air", form: "ing", box: 4 },
      { t: "The leaves are spread on trays", form: "full", box: 1, why: "তথ্য ঠিক, কিন্তু প্রথম ঘর **Picking** দিয়ে শুরু। তাই এখানেও **-ing** চাই।" },
      { t: "Sorting and packing the tea", form: "ing", box: 5 },
      { t: "Spreading them on trays", form: "ing", box: 1 },
      { t: "Drinking tea in the morning", form: "ing", why: "passage-এ চা খাওয়ার কোনো ধাপ নেই।" },
      { t: "Rolling them in a machine", form: "ing", box: 2 },
      { t: "Brown leaves", form: "noun", box: 3, why: "এটি noun phrase। বাকি ঘরগুলো **-ing** দিয়ে, তাই মেলে না।" },
      { t: "Leaving them to turn brown", form: "ing", box: 3 },
    ],
  },
  {
    name: "শব্দদূষণ",
    passage: "Noise is a silent enemy of our cities. It hurts our hearing little by little. People who live beside busy roads often suffer from high blood pressure. They cannot sleep well, and so they feel tired all day. Children find it hard to attend to their lessons. In the end, constant noise makes people angry and unhappy.",
    ask: "Make a flow chart showing the effects of noise on people.",
    first: { t: "Loss of hearing", form: "noun" },
    chips: [
      { t: "Tiredness all day", form: "noun", box: 3 },
      { t: "High blood pressure", form: "noun", box: 1 },
      { t: "People cannot sleep well", form: "full", box: 2, why: "পুরো sentence। প্রথম ঘরটি noun phrase, তাই **Lack of sleep** চাই।" },
      { t: "Anger and unhappiness", form: "noun", box: 5 },
      { t: "Lack of sleep", form: "noun", box: 2 },
      { t: "Busy roads in the city", form: "noun", why: "এটি কারণের জায়গা, ফল নয়। প্রশ্ন চেয়েছে effects।" },
      { t: "Lack of attention to lessons", form: "noun", box: 4 },
      { t: "Becoming angry", form: "ing", box: 5, why: "**-ing** দিয়ে শুরু, বাকিগুলো noun phrase।" },
    ],
  },
  {
    name: "সফল মানুষ",
    passage: "Nobody becomes successful in a day. A successful person sets a clear goal. He makes a plan to reach it. He works every day, even when he does not feel like it. He learns from his mistakes instead of hiding them. He takes advice from people who know more. Above all, he never gives up.",
    ask: "Make a flow chart showing what a successful person does.",
    first: { t: "Sets a clear goal", form: "full" },
    chips: [
      { t: "Works every day", form: "full", box: 2 },
      { t: "Learning from mistakes", form: "ing", box: 3, why: "প্রথম ঘর **Sets**, অর্থাৎ verb-এর সাথে **s**। **Learns** চাই।" },
      { t: "Never gives up", form: "full", box: 5 },
      { t: "Makes a plan", form: "full", box: 1 },
      { t: "Takes advice", form: "full", box: 4 },
      { t: "Becomes successful in a day", form: "full", why: "passage উল্টো কথা বলেছে: **Nobody** becomes successful in a day." },
      { t: "Learns from mistakes", form: "full", box: 3 },
      { t: "A good plan", form: "noun", box: 1, why: "এটি noun phrase। **Makes a plan** লিখলে প্রথম ঘরের মতো হয়।" },
    ],
  },
];
/** What is right or wrong with a chip in a box: the fact, and then how it is built. */
export const boxed = (i: number, chip: number, box: number): "right" | "form" | "place" | "none" => {
  const c = FLOW_TEXTS[i].chips[chip];
  return c.box === undefined ? "none" : c.box !== box ? "place" : c.form !== FLOW_TEXTS[i].first.form ? "form" : "right";
};

export const KINDS = { noun: "Noun", verb: "Verb", adj: "Adjective", adv: "Adverb", prep: "Preposition", link: "Connector", det: "Article বা determiner" } as const;
export type Kind = keyof typeof KINDS;
/** A gap: the words near it that tell its kind, and every word that fits. `near`: exactly as written in the piece before or after. */
export type LabGap = { kind: Kind; near: string[]; say: string; answers: string[]; why: string };
export const GAP_TEXTS: { name: string; pieces: string[]; gaps: LabGap[] }[] = [
  {
    name: "বৃষ্টির দিন",
    pieces: ["It was a rainy day in July. The sky was full ", " dark clouds. Rina had no umbrella, ", " she waited under a shop roof. An old man was selling hot nuts there. He looked very ", " and his shirt was wet. Rina ", " some nuts from him and gave him her dry scarf. The man smiled ", " and thanked her for her ", "."],
    gaps: [
      { kind: "prep", near: ["full", "dark clouds"], say: "**full** আর একটি noun-এর মাঝে ছোট শব্দ।", answers: ["of"], why: "**full of** একসাথে বসে।" },
      { kind: "link", near: ["had no umbrella", "she waited"], say: "দুই পাশে দুটি পুরো কথা: প্রথমটি কারণ, পরেরটি ফল।", answers: ["so"], why: "ছাতা নেই, **তাই** অপেক্ষা। ফল বোঝাতে **so**।" },
      { kind: "adj", near: ["looked very"], say: "**very**-র পরে, আর **looked**-এর পরে মানুষটি কেমন।", answers: ["tired", "weak", "cold", "poor", "sad", "ill", "sick", "old"], why: "**looked** + adjective। ভেজা জামার মানুষ, তাই **tired**, **cold**, **weak**।" },
      { kind: "verb", near: ["Rina", "some nuts from him", "gave"], say: "subject **Rina**-র ঠিক পরে, আর পরে **gave** আছে।", answers: ["bought", "took", "purchased"], why: "**from him** মানে তার কাছ থেকে কেনা। **gave**-এর মতো past: **bought**।" },
      { kind: "adv", near: ["smiled"], say: "**smiled**-এর পরে, কীভাবে হাসল।", answers: ["happily", "brightly", "gratefully", "warmly", "sweetly", "softly", "gently", "broadly", "kindly"], why: "verb **smiled**-কে বোঝায়, তাই adverb: **happily**।" },
      { kind: "noun", near: ["for her"], say: "**her**-এর পরে, sentence-এর শেষে।", answers: ["kindness", "help", "gift", "generosity", "scarf"], why: "**her** + noun। সে দয়া দেখিয়েছে: **kindness**।" },
    ],
  },
  {
    name: "বই পড়া",
    pieces: ["Reading is ", " good habit. A book can take us to places we have ", " seen. It also gives us new words and ", ". ", " many young people read very little today. They ", " hours on their phones. If they kept one book ", " their bed, they would soon enjoy it."],
    gaps: [
      { kind: "det", near: ["is", "good habit"], say: "**good habit** singular, গোনা যায়।", answers: ["a", "one"], why: "Singular countable noun-এর আগে **a**।" },
      { kind: "adv", near: ["have", "seen"], say: "**have** আর **seen**-এর মাঝখানে।", answers: ["never", "not"], why: "না-দেখা জায়গায় নিয়ে যায়: **have never seen**।" },
      { kind: "noun", near: ["new words and"], say: "**and**-এর আগে noun **words**, তাই পরেও তেমন শব্দ।", answers: ["ideas", "knowledge", "thoughts", "information", "facts"], why: "**and** দুই পাশে একই ধরনের শব্দ চায়: **words and ideas**।" },
      { kind: "link", near: ["many young people read very little"], say: "sentence-এর শুরুতে। আগের কথার উল্টো কথা আসছে।", answers: ["but", "yet", "still"], why: "বই ভালো, **কিন্তু** কম পড়া হয়। পরে কমা নেই, তাই **However** নয়, **Yet** বা **But**।" },
      { kind: "verb", near: ["They", "hours on"], say: "subject **They**-র পরে, সামনে সময়: **hours**।", answers: ["spend", "waste"], why: "সময় কাটানো **spend hours on**।" },
      { kind: "prep", near: ["one book", "their bed"], say: "বই আর বিছানার জায়গার সম্পর্ক।", answers: ["beside", "by", "near", "on", "under"], why: "পাশে বোঝাতে **beside** বা **by**।" },
    ],
  },
];
export const fits = (g: LabGap, given: string) => g.answers.includes(given.trim().toLowerCase());

/** The four places of a story and the ways to fill each. `ok`: it can follow what stands before it. */
export const STAGES = [["শুরু", "কে, কোথায়, কেমন ছিল"], ["সমস্যা", "কী বিপদ বা বাধা এল"], ["মোড়", "কে কী করল, কী বদলে গেল"], ["শেষ", "কী হলো, কী শেখা গেল"]] as const;
export type PlotChoice = { t: string; ok: boolean; why: string };
export const PLOTS: { name: string; cue: string; title: string; moral: string; stages: [PlotChoice[], PlotChoice[], PlotChoice[], PlotChoice[]] }[] = [
  {
    name: "মাঝির ছেলে",
    title: "The Boatman's Son",
    cue: "There was a poor boatman in a village. He had a son named Babu.",
    moral: "Courage and presence of mind save lives.",
    stages: [
      [
        { t: "Babu went to school in the morning and helped his father on the boat in the evening.", ok: true, why: "কে আর কেমন ছিল, এক sentence-এ জানা গেল। **নৌকা** পরে কাজে লাগবে।" },
        { t: "Boats are made of wood and are used in many countries.", ok: false, why: "এটি তথ্য, গল্প নয়। Babu-র কোনো কথাই নেই।" },
        { t: "Babu goes to school and helps his father.", ok: false, why: "শুরুটি past-এ (**was**, **had**)। **goes**, **helps** present, তাই মেলে না।" },
      ],
      [
        { t: "One evening a storm rose, and a small launch began to sink in the middle of the river.", ok: true, why: "**One evening** দিয়ে বিপদ এল। এবার পাঠক জানতে চায় কী হবে।" },
        { t: "One evening they ate rice and fish and went to bed.", ok: false, why: "কোনো বাধা নেই, তাই গল্প এগোয় না।" },
        { t: "One evening Babu found a lamp, and a giant came out of it.", ok: false, why: "বাস্তব গল্পের মাঝে হঠাৎ জাদু: শুরুর সাথে মেলে না।" },
      ],
      [
        { t: "His father was ill, so Babu took the boat alone, tied a rope to the launch and brought the people out one by one.", ok: true, why: "নায়ক নিজে কিছু করল, আর শুরুর **নৌকা** কাজে লাগল।" },
        { t: "Babu was very sad and cried on the bank.", ok: false, why: "নায়ক কিছুই করল না, বিপদও কাটল না।" },
        { t: "Suddenly the storm stopped and everybody was safe.", ok: false, why: "বিপদ নিজে নিজে কেটে গেলে গল্পের মোড় থাকে না।" },
      ],
      [
        { t: "Eleven people lived that night, and the villagers still tell his story to their children.", ok: true, why: "বিপদের ফল বলা হলো, গল্পও শেষ হলো।" },
        { t: "Then another storm came.", ok: false, why: "নতুন বিপদ শুরু হলো, শেষ হলো না।" },
        { t: "Babu was a good boy. He was a very good boy.", ok: false, why: "ঘটনার ফল নেই, একই কথা দুবার।" },
      ],
    ],
  },
  {
    name: "দুই বন্ধু ও ফোন",
    title: "The Phone on the Bus",
    cue: "Sadia and Mitu were going home by bus after college. Sadia saw a phone under the seat.",
    moral: "Honesty brings its own reward.",
    stages: [
      [
        { t: "It was new and costly, and nobody was sitting near them.", ok: true, why: "জিনিসটি দামি, কেউ দেখছে না: লোভের জায়গা তৈরি হলো।" },
        { t: "A phone has a camera, a clock and many games.", ok: false, why: "ফোনের রচনা হয়ে গেল, গল্প থেমে রইল।" },
        { t: "She will give it back tomorrow.", ok: false, why: "**will** future, আর শেষটা আগেই বলে দিচ্ছে।" },
      ],
      [
        { t: "\"Keep it,\" said Mitu. \"Your own phone is broken, and no one has seen us.\"", ok: true, why: "বাধাটি এখানে মনের ভেতরে: রাখবে, না ফেরত দেবে?" },
        { t: "The bus stopped and they bought some nuts.", ok: false, why: "ফোনের কথা হারিয়ে গেল, কোনো টানাপোড়েন নেই।" },
        { t: "The bus fell into a canal and everyone died.", ok: false, why: "সবাই মারা গেলে গল্প আর এগোয় না।" },
      ],
      [
        { t: "Just then the phone rang, and a weak voice said, \"My mother's medicine list is in it.\" Sadia got off the bus at once.", ok: true, why: "একটি ঘটনা তাকে সিদ্ধান্ত নিতে বাধ্য করল।" },
        { t: "They thought about it for a long time and then thought again.", ok: false, why: "ভাবা চলছে, কিন্তু কিছু বদলাচ্ছে না।" },
        { t: "A policeman took the phone away from them.", ok: false, why: "সিদ্ধান্তটি তাদের হাতে রইল না, তাই শিক্ষাও থাকে না।" },
      ],
      [
        { t: "The owner, a young man, held her hands and could not speak. That night Mitu sent a message: \"You were right.\"", ok: true, why: "মালিক ফোন পেল, বন্ধুও বুঝল। শিক্ষাটি না বলেও বোঝা যায়।" },
        { t: "So we should use phones carefully.", ok: false, why: "গল্পটি সততার, ফোন ব্যবহারের নয়।" },
        { t: "I woke up. It was only a dream.", ok: false, why: "স্বপ্ন বলে শেষ করলে পুরো গল্প বাতিল হয়ে যায়। আর **I** তো গল্পে ছিলই না।" },
      ],
    ],
  },
  {
    name: "অলস কৃষক",
    title: "The Treasure in the Field",
    cue: "Once there was an old farmer. He had three sons who were very lazy.",
    moral: "Hard work is the real treasure.",
    stages: [
      [
        { t: "He worked in the field alone while they slept under a tree all day.", ok: true, why: "**lazy** কথাটি দেখানো হলো, শুধু বলা হলো না।" },
        { t: "He had a cow, two goats, six hens and a pond with fish.", ok: false, why: "লম্বা তালিকা, কিন্তু ছেলেদের কথা এগোল না।" },
        { t: "His sons are working in the field now.", ok: false, why: "tense বদলে গেছে, আর **lazy**-র উল্টো কথা।" },
      ],
      [
        { t: "One day he fell ill and knew that the land would soon be left without care.", ok: true, why: "বিপদ এল, আর সেটি অলস ছেলেদের সাথেই জড়িত।" },
        { t: "One day he was very happy.", ok: false, why: "খুশির খবরে কোনো সমস্যা নেই।" },
        { t: "One day a king gave him a thousand gold coins.", ok: false, why: "সমস্যার বদলে সমাধান চলে এল।" },
      ],
      [
        { t: "\"There is a treasure under our field,\" he told them. They dug every corner of it but found nothing, so they sowed some rice there.", ok: true, why: "কৌশলটিই মোড়: না বুঝে তারা পুরো জমি চষে ফেলল।" },
        { t: "He shouted at them, and they went back to sleep.", ok: false, why: "কিছুই বদলাল না।" },
        { t: "They sold the field and bought a car.", ok: false, why: "জমি না থাকলে গল্পের শেষটি দাঁড়ায় না।" },
      ],
      [
        { t: "That year the field gave twice as much rice as before, and the sons understood what the treasure was.", ok: true, why: "ধাঁধার উত্তর মিলল, শিক্ষাও এল।" },
        { t: "They never found the treasure and were angry with him for ever.", ok: false, why: "কৌশলটির কোনো ফল রইল না।" },
        { t: "The moral is that digging is good for health.", ok: false, why: "শিক্ষাটি গল্প থেকে আসে না।" },
      ],
    ],
  },
];
