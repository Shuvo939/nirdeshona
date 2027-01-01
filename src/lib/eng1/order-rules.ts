/* How one sentence shows its place (question 6): the rule behind every sentence of a rearranging set, and the lesson it leads to. Safe for the browser. */
export const ORDER_RULES = {
  first: { name: "প্রথম sentence", why: "যে sentence কারও ওপর ভর করে না: পুরো নাম, পরিচয় বা সংজ্ঞা দেয়।", lesson: "first-sentence" },
  name: { name: "নামের পরে he, she, it", why: "Pronoun তার noun-এর পরে বসে, আগে নয়।", lesson: "names-and-pronouns" },
  again: { name: "a-এর পরে the, this", why: "প্রথমবার a বা an, পরেরবার the, this, such।", lesson: "names-and-pronouns" },
  time: { name: "সময়ের ক্রম", why: "বয়স, সাল, বা then, after, finally-র মতো শব্দ কোনটি আগে কোনটি পরে বলে দেয়।", lesson: "time-and-events" },
  event: { name: "ঘটনার ক্রম", why: "যে কাজ না হলে পরেরটি হতে পারে না, সেটি আগে।", lesson: "time-and-events" },
  talk: { name: "প্রশ্ন ও উত্তর", why: "আগে প্রশ্ন বা কথা, পরে তার উত্তর।", lesson: "time-and-events" },
  link: { name: "Connector", why: "But, So, Besides, For example তার ঠিক আগের কথার সাথে জোড়া।", lesson: "topic-pattern" },
  last: { name: "শেষ sentence", why: "ফল, শিক্ষা বা সারকথা সবার শেষে।", lesson: "topic-pattern" },
} as const;
export type OrderRule = keyof typeof ORDER_RULES;
