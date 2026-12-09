import type { BlogPair } from "./types";

const NOTE_BN =
  "\n\n---\n\n*এই গল্পটি কয়েকজন মানুষের বাস্তব অভিজ্ঞতা মিলিয়ে লেখা; গোপনীয়তার জন্য নাম ও কিছু বিবরণ বদলানো হয়েছে।*";
const NOTE_EN =
  "\n\n---\n\n*This story combines the real experiences of several people; names and some details have been changed for privacy.*";

export const STORIES: BlogPair[] = [
  {
    category: "stories",
    slug: "from-village-school-to-university",
    bn: {
      title: "গ্রামের স্কুল থেকে বিশ্ববিদ্যালয়: রুমানার পথচলা",
      excerpt: "কোচিং নেই, ইন্টারনেট দুর্বল, বাড়িতে কেউ ভর্তি পরীক্ষার নিয়ম জানে না — তবু রুমানা পৌঁছেছিল। কী কাজে লেগেছিল, আর কী সে অন্যভাবে করত।",
      body: `রুমানার স্কুলে বিজ্ঞান বিভাগে সেবার শিক্ষার্থী ছিল এগারো জন। পদার্থবিজ্ঞানের শিক্ষক ছিলেন একজন, তিনি গণিতও পড়াতেন। বিশ্ববিদ্যালয় ভর্তি পরীক্ষা কীভাবে হয়, কোন বই পড়তে হয় — বাড়িতে কেউ জানত না।

## প্রথম ধাক্কা

এইচএসসির পর এক আত্মীয় বললেন, “শহরে কোচিং না করলে হবে না।” সেই টাকা ছিল না। রুমানা প্রথম কয়েক সপ্তাহ শুধু দুশ্চিন্তায় কাটাল।

## যা কাজে লেগেছিল

### পুরোনো প্রশ্ন
এক বড় ভাইয়ের কাছ থেকে আগের দশ বছরের ভর্তি পরীক্ষার প্রশ্ন জোগাড় করল। সেগুলো বিশ্লেষণ করে দেখল কোন অধ্যায় থেকে বারবার প্রশ্ন আসে। পড়ার তালিকা সেভাবে সাজাল।

### পাঠ্যবই আগে
গাইড বইয়ের পাহাড় না কিনে মূল পাঠ্যবই আবার শুরু থেকে পড়ল। পরে বুঝেছিল, বেশির ভাগ প্রশ্নের ভিত্তি সেখানেই।

### দিনের সময় ভাগ
সকালে কঠিন বিষয়, দুপুরে সংসারের কাজে মাকে সাহায্য, বিকেলে পুরোনো প্রশ্নের সমাধান, রাতে ভুলগুলোর খাতা। প্রতিদিন একই ছক।

### ফোনের সীমিত ডেটা
ভিডিও ক্লাস দেখার মতো ডেটা ছিল না। তাই সপ্তাহে একদিন বাজারের দোকানের ওয়াই-ফাই থেকে দরকারি ক্লাস নামিয়ে রাখত।

### একজন সঙ্গী
পাশের গ্রামের এক মেয়েও প্রস্তুতি নিচ্ছিল। দুজনে সপ্তাহে দুদিন একসঙ্গে বসে একে অপরকে প্রশ্ন করত। একা থাকলে হয়তো মাঝপথে থেমে যেত।

## পরীক্ষার দিন

শহরে প্রথমবার একা যাওয়া। আগের দিন গিয়ে কেন্দ্র দেখে এসেছিল, যাতে সকালে খুঁজতে না হয়। প্রথম পছন্দের জায়গায় হয়নি, কিন্তু দ্বিতীয় পরীক্ষায় একটি সরকারি বিশ্ববিদ্যালয়ে সুযোগ পেল।

## রুমানা আজ কী বলে

- “কোচিং না থাকা মানে সুযোগ না থাকা নয়; গোছানো পরিকল্পনা না থাকাটাই আসল ঘাটতি।”
- “একটা জায়গায় না হলে ভেঙে পড়ো না — আবেদন কয়েক জায়গায় করো।”
- “অন্যভাবে করলে আরও আগে শুরু করতাম, আর লজ্জা না পেয়ে শিক্ষকদের বেশি প্রশ্ন করতাম।”

এখন ছুটিতে বাড়ি গেলে সে গ্রামের স্কুলে গিয়ে ছোটদের জন্য একটা প্রশ্নব্যাংক রেখে আসে।${NOTE_BN}`,
    },
    en: {
      title: "From a village school to university: Rumana's journey",
      excerpt: "No coaching, weak internet, nobody at home who knew how admission tests worked — and still Rumana made it. What helped, and what she'd do differently.",
      body: `That year, Rumana's school had eleven science students. There was one physics teacher, who also taught maths. Nobody at home knew how university admission tests worked or which books to read.

## The first blow

After her HSC, a relative said, “You won't make it without coaching in the city.” There was no money for that. Rumana spent the first few weeks just worrying.

## What helped

### Past papers
She got ten years of past admission papers from an older student. By going through them she saw which chapters came up again and again, and organised her study list around them.

### Textbooks first
Instead of buying a mountain of guidebooks, she reread the core textbooks from the start. Later she realised that's where most questions came from.

### A divided day
Hard subjects in the morning, helping her mother with housework at midday, past papers in the afternoon, and a notebook of mistakes at night. The same pattern every day.

### Limited phone data
She didn't have the data to stream video classes, so once a week she downloaded the ones she needed over the Wi-Fi at a shop in the market.

### A study partner
A girl from the next village was preparing too. Twice a week they sat together and tested each other. Alone, Rumana might have stopped halfway.

## Exam day

Her first trip to the city alone. She went the day before to find the centre so she wouldn't be searching in the morning. She didn't get her first choice, but in her second test she won a place at a public university.

## What Rumana says today

- “Not having coaching doesn't mean not having a chance; not having an organised plan is the real gap.”
- “If one place doesn't work out, don't fall apart — apply to several.”
- “If I did it again I'd start earlier, and I'd ask my teachers more questions without being shy.”

Now, whenever she's home for the holidays, she visits her old school and leaves a question bank for the younger students.${NOTE_EN}`,
    },
  },
  {
    category: "stories",
    slug: "first-salary-lessons",
    bn: {
      title: "প্রথম বেতনের তিন মাস: তানভীর যা শিখেছিল",
      excerpt: "প্রথম মাসে বেতন শেষ হয়েছিল ২০ তারিখে, দ্বিতীয় মাসে ধার করতে হয়েছিল। তৃতীয় মাসে বদলাল কৌশল — একজন নতুন চাকরিজীবীর টাকার শিক্ষা।",
      body: `প্রথম চাকরির প্রথম বেতন যেদিন অ্যাকাউন্টে এলো, তানভীরের মনে হয়েছিল সব সমস্যার সমাধান হয়ে গেছে। মাস শেষ হওয়ার দশ দিন আগেই বুঝল, হয়নি।

## প্রথম মাস: উৎসব

পরিবারের জন্য উপহার, বন্ধুদের ট্রিট, নতুন জুতা, কয়েকটা অনলাইন অর্ডার। কোনোটাই অযৌক্তিক নয়, কিন্তু হিসাব ছিল না। ২০ তারিখে মানিব্যাগ প্রায় খালি।

## দ্বিতীয় মাস: ধার

বাসাভাড়া আর যাতায়াতের টাকা কম পড়ল। এক সহকর্মীর কাছ থেকে ধার নিতে হলো। টাকাটা বড় নয়, কিন্তু লজ্জাটা বড় ছিল।

## তৃতীয় মাস: নিয়ম

এক বড় ভাই পরামর্শ দিলেন একটা সহজ নিয়মের:

1. **বেতন আসার দিনই** একটা নির্দিষ্ট অংশ আলাদা সঞ্চয় অ্যাকাউন্টে।
2. তারপর নির্দিষ্ট খরচ — ভাড়া, বাড়িতে পাঠানো টাকা, যাতায়াত।
3. যা বাকি থাকে, সেটাই মাসের স্বাধীন খরচ — সপ্তাহে ভাগ করে।

তানভীর একটা খাতায় চার সপ্তাহের চারটা ঘর বানাল। সপ্তাহের টাকা শেষ হলে পরের সপ্তাহ পর্যন্ত অপেক্ষা।

## যা বদলেছিল

- মাসের শেষ দিনেও কিছু টাকা থাকত।
- অনলাইন কেনাকাটার আগে “২৪ ঘণ্টা অপেক্ষা” নিয়ম — অর্ধেক জিনিস আর কিনতে ইচ্ছাই করত না।
- ছয় মাসে একটা ছোট জরুরি তহবিল জমল, যেটা পরে বাবার চিকিৎসার সময় কাজে লেগেছিল।

## তানভীরের পরামর্শ

> “প্রথম বেতনে আনন্দ করো, পরিবারকে উপহার দাও — কিন্তু প্রথম মাস থেকেই সঞ্চয়ের অভ্যাস শুরু করো, পরিমাণ যত ছোটই হোক। অভ্যাসটাই আসল, অঙ্কটা পরে বাড়ে।”

আর সেই সহকর্মীর ধার? তৃতীয় মাসের বেতনের দিনই শোধ করেছিল — প্রথম কাজ হিসেবে।${NOTE_BN}`,
    },
    en: {
      title: "Three months of a first salary: what Tanvir learned",
      excerpt: "In month one the salary ran out on the 20th; in month two he had to borrow. In month three he changed tactics — a new earner's lesson about money.",
      body: `The day the first salary from his first job landed in his account, Tanvir felt every problem had been solved. Ten days before the month ended, he knew it hadn't.

## Month one: celebration

Gifts for the family, a treat for friends, new shoes, a few online orders. None of it unreasonable, but there was no plan. By the 20th his wallet was nearly empty.

## Month two: borrowing

He came up short on rent and travel and had to borrow from a colleague. The amount wasn't big, but the embarrassment was.

## Month three: a rule

An older friend suggested a simple rule:

1. **On payday itself**, move a fixed share into a separate savings account.
2. Then the fixed costs — rent, money sent home, travel.
3. Whatever is left is the month's free spending — split by week.

Tanvir drew four boxes in a notebook for the four weeks. When a week's money was gone, he waited until the next week.

## What changed

- There was still money on the last day of the month.
- A “wait 24 hours” rule before online purchases — half the time he no longer wanted the thing.
- In six months a small emergency fund built up, which later helped when his father needed treatment.

## Tanvir's advice

> “Enjoy your first salary and buy your family gifts — but start the saving habit from the very first month, however small the amount. The habit is what matters; the number grows later.”

And the colleague's loan? He paid it back on his third payday — the first thing he did.${NOTE_EN}`,
    },
  },
  {
    category: "stories",
    slug: "failed-three-times-then",
    bn: {
      title: "তিনবার ব্যর্থ, তারপর: সাকিবের সরকারি চাকরির প্রস্তুতি",
      excerpt: "প্রথমবার প্রিলিমিনারিতে বাদ, দ্বিতীয়বার লিখিততে, তৃতীয়বার ভাইভায়। চতুর্থবার কী বদলেছিল — আর ব্যর্থতাকে কীভাবে তথ্য হিসেবে দেখতে শিখেছিল।",
      body: `সাকিব যখন প্রথম সরকারি চাকরির পরীক্ষায় বসে, ভেবেছিল অনার্সের ভালো ফলই যথেষ্ট। প্রিলিমিনারির ফলে নিজের রোল নম্বর না দেখে সারা দিন ঘর থেকে বের হয়নি।

## প্রথম ব্যর্থতা: প্রিলিমিনারি

পরে বসে খাতা মিলিয়ে দেখল — সাধারণ জ্ঞান আর গণিতে নম্বর সবচেয়ে কম। সে পড়েছিল যা ভালো লাগে, যা দরকার তা নয়।

**শিক্ষা:** সিলেবাস আর নম্বর বণ্টন দেখে সময় ভাগ করা।

## দ্বিতীয় ব্যর্থতা: লিখিত

প্রিলিমিনারি পার হলো, কিন্তু লিখিত পরীক্ষায় সময় শেষ হয়ে গেল, শেষ দুটো প্রশ্ন ছুঁতেই পারেনি। জানত অনেক, কিন্তু নির্দিষ্ট সময়ে লেখার অনুশীলন ছিল না।

**শিক্ষা:** ঘড়ি ধরে পুরো পরীক্ষার অনুশীলন — সপ্তাহে অন্তত একবার।

## তৃতীয় ব্যর্থতা: ভাইভা

এবার লিখিতও পার হলো। কিন্তু ভাইভা বোর্ডে নিজের জেলার একটি সাধারণ প্রশ্নে আটকে গেল, তারপর ঘাবড়ে বাকিগুলোও এলোমেলো হলো।

**শিক্ষা:** ভাইভাও প্রস্তুতির বিষয় — নিজের পড়াশোনা, জেলা, বর্তমান ঘটনা নিয়ে বন্ধুদের সামনে মক ভাইভা।

## চতুর্থবার যা আলাদা ছিল

- প্রতিটি ব্যর্থতার পর একটা পাতায় লিখেছিল: কী ভালো গেছে, কী খারাপ, পরেরবার একটা কী বদলাবে।
- প্রস্তুতির পাশাপাশি একটা খণ্ডকালীন টিউশন চালিয়ে গেছে, যাতে টাকার চাপ আর অপরাধবোধ কিছুটা কমে।
- একটা নির্দিষ্ট সময়সীমা ঠিক করেছিল — এরপর না হলে বিকল্প পথে যাবে। এতে প্রস্তুতি অনন্তকালের মনে হয়নি।

চতুর্থবার সে উত্তীর্ণ হলো।

## সাকিব যা বলে

> “প্রতিবার ব্যর্থ হওয়ার পর মনে হয়েছিল আমি অযোগ্য। এখন দেখি, প্রতিটা ব্যর্থতা আমাকে ঠিক একটা দুর্বলতা দেখিয়ে দিয়েছিল। ব্যর্থতাকে রায় না ভেবে রিপোর্ট কার্ড ভাবলে পরের পদক্ষেপটা পরিষ্কার হয়।”

আর একটা কথা সে সবসময় যোগ করে: সবার পথ একই নয়। তার কয়েকজন বন্ধু একই সময়ে বেসরকারি চাকরি বা ব্যবসায় গিয়ে ভালো করছে। সফলতার একটাই দরজা নেই।${NOTE_BN}`,
    },
    en: {
      title: "Failed three times, then: Sakib's government-job journey",
      excerpt: "Out at the preliminary the first time, the written exam the second, the viva the third. What changed the fourth time — and how he learned to treat failure as information.",
      body: `When Sakib sat his first government job exam, he thought good honours results would be enough. When he didn't see his roll number in the preliminary results, he didn't leave his room all day.

## Failure one: the preliminary

Later he sat down and checked his answers — general knowledge and maths were his weakest scores. He had studied what he enjoyed, not what was needed.

**Lesson:** divide your time by the syllabus and the mark distribution.

## Failure two: the written exam

He passed the preliminary, but in the written exam he ran out of time and never reached the last two questions. He knew a lot, but hadn't practised writing to a time limit.

**Lesson:** practise full exams against the clock — at least once a week.

## Failure three: the viva

This time he passed the written exam too. But in front of the viva board he got stuck on a simple question about his own district, panicked, and the rest fell apart.

**Lesson:** the viva needs preparation too — mock vivas with friends about your studies, your district and current affairs.

## What was different the fourth time

- After each failure he wrote one page: what went well, what went badly, and one thing to change next time.
- He kept a part-time tutoring job alongside his preparation, which eased the money pressure and some of the guilt.
- He set a deadline — if it didn't work out by then, he'd take another path. That stopped the preparation feeling endless.

The fourth time, he passed.

## What Sakib says

> “After every failure I felt I wasn't good enough. Now I see that each failure showed me exactly one weakness. If you treat failure as a report card instead of a verdict, the next step becomes clear.”

And he always adds one thing: not everyone's path is the same. Several of his friends went into private jobs or business at the same time and are doing well. Success doesn't have just one door.${NOTE_EN}`,
    },
  },
  {
    category: "stories",
    slug: "small-business-from-home",
    bn: {
      title: "ঘর থেকে ছোট ব্যবসা: নাসরিনের আচারের পেজ",
      excerpt: "মায়ের রেসিপির আচার দিয়ে শুরু, প্রথম মাসে অর্ডার সাতটা। দাম ঠিক করা, প্যাকেজিং, ভুয়া অর্ডার আর ধৈর্যের গল্প।",
      body: `নাসরিন প্রথম আচারের বয়ামগুলো বানিয়েছিল আত্মীয়দের উপহার দেওয়ার জন্য। একজন জিজ্ঞেস করলেন, “বিক্রি করো না কেন?” সেখান থেকেই একটা ফেসবুক পেজ।

## শুরু: সাতটা অর্ডার

প্রথম মাসে অর্ডার এলো সাতটা, বেশির ভাগ পরিচিতদের কাছ থেকে। উৎসাহ ছিল, কিন্তু হিসাব করে দেখল — লাভ প্রায় শূন্য। দাম ঠিক করেছিল আন্দাজে।

## দাম ঠিক করা

এক বান্ধবীর পরামর্শে সব খরচ লিখল:

| খরচ | উদাহরণ |
|---|---|
| কাঁচামাল | আম, তেল, মসলা |
| বয়াম ও লেবেল | প্রতিটি বয়ামের খরচ |
| গ্যাস ও সময় | যা আগে হিসাবেই ধরেনি |
| ডেলিভারি | কুরিয়ার বা রাইডার |

সব যোগ করে, তার ওপর লাভ রেখে নতুন দাম ঠিক করল। কয়েকজন ক্রেতা চলে গেল, কিন্তু যারা থাকল তারা মানের জন্যই থাকল।

## যে ভুলগুলো থেকে শিখল

- **আগাম টাকা ছাড়া দূরের অর্ডার:** কয়েকবার ক্রেতা ফোন ধরেনি, পার্সেল ফেরত এলো, ডেলিভারি খরচ গেল নিজের পকেট থেকে। এরপর দূরের অর্ডারে অন্তত ডেলিভারি চার্জ আগে নেওয়া শুরু করল।
- **লিক হওয়া বয়াম:** প্রথম দিকের এক পার্সেলে তেল বেরিয়ে গিয়েছিল। এরপর ঢাকনার নিচে পলিথিন আর বাড়তি মোড়ক।
- **সব আইটেম একসঙ্গে:** দশ রকম আচার বানাতে গিয়ে কোনোটাই ঠিকমতো হচ্ছিল না। তিনটায় নেমে এলো — যেগুলোর চাহিদা সবচেয়ে বেশি।

## যা সত্যিই কাজ করেছিল

- রান্নার ছোট ভিডিও — হাতে-কলমে কীভাবে বানায় তা দেখানো, ক্রেতার বিশ্বাস বাড়ায়।
- প্রতিটি পার্সেলে হাতে লেখা ছোট ধন্যবাদ কার্ড।
- খুশি ক্রেতাদের অনুমতি নিয়ে তাদের মতামত পোস্ট করা।
- পরিচ্ছন্নতা: রান্নাঘর, বয়াম জীবাণুমুক্ত করা আর লেবেলে তৈরির তারিখ।

## এক বছর পর

এখন মাসে নিয়মিত অর্ডার আসে, আর মৌসুমে আগাম বুকিং নিতে হয়। আয়টা সংসারে বড় সাহায্য, কিন্তু নাসরিন সবচেয়ে বেশি বলে আত্মবিশ্বাসের কথা:

> “প্রথম সাতটা অর্ডারের পর থেমে গেলে আজ এখানে থাকতাম না। ছোট থেকে শুরু করো, হিসাব রাখো, আর প্রতিটা অভিযোগকে উন্নতির সুযোগ ভাবো।”

খাবার বিক্রির আগে স্থানীয় নিয়ম অনুযায়ী প্রয়োজনীয় লাইসেন্স বা নিবন্ধন সম্পর্কে খোঁজ নিতে সে নতুনদের বিশেষভাবে বলে।${NOTE_BN}`,
    },
    en: {
      title: "A small business from home: Nasrin's pickle page",
      excerpt: "It started with her mother's pickle recipe and seven orders in the first month. A story about pricing, packaging, fake orders and patience.",
      body: `Nasrin made her first jars of pickle as gifts for relatives. One of them asked, “Why don't you sell these?” That's how the Facebook page began.

## The start: seven orders

Seven orders came in the first month, mostly from people she knew. She was excited, but when she did the sums, the profit was almost zero. She had guessed her prices.

## Setting the price

On a friend's advice she wrote down every cost:

| Cost | Example |
|---|---|
| Ingredients | Mangoes, oil, spices |
| Jars and labels | The cost of each jar |
| Gas and time | Which she hadn't counted before |
| Delivery | Courier or rider |

She added it all up, put a profit on top and set new prices. A few customers left, but the ones who stayed stayed for the quality.

## Mistakes she learned from

- **Distant orders with nothing paid up front:** a few times the customer didn't answer the phone, the parcel came back and the delivery cost came out of her own pocket. After that she took at least the delivery charge in advance for distant orders.
- **Leaking jars:** oil leaked out of one early parcel. After that: a plastic seal under the lid and extra wrapping.
- **Everything at once:** trying to make ten kinds of pickle meant none came out quite right. She cut down to three — the ones in highest demand.

## What really worked

- Short cooking videos — showing how it's made by hand builds customers' trust.
- A small handwritten thank-you card in every parcel.
- Posting happy customers' feedback, with their permission.
- Cleanliness: a clean kitchen, sterilised jars and the date made on every label.

## A year later

Orders now come in steadily every month, and in season she has to take advance bookings. The income is a big help at home, but what Nasrin talks about most is confidence:

> “If I'd stopped after those first seven orders, I wouldn't be here today. Start small, keep accounts, and treat every complaint as a chance to improve.”

She especially tells beginners to check what licence or registration local rules require before selling food.${NOTE_EN}`,
    },
  },
  {
    category: "stories",
    slug: "the-teacher-who-changed-me",
    bn: {
      title: "যে শিক্ষক আমাকে বদলে দিয়েছিলেন",
      excerpt: "ক্লাসের পেছনের বেঞ্চের ছেলেটাকে একজন শিক্ষক একদিন বলেছিলেন, “তোমার প্রশ্নগুলো ভালো।” একটা বাক্য কীভাবে একটা জীবনের দিক বদলায়।",
      body: `অষ্টম শ্রেণিতে আরিফ বসত পেছনের বেঞ্চে। অঙ্কে বারবার ফেল, ক্লাসে প্রশ্ন করলে সবাই হাসত, তাই প্রশ্ন করাই ছেড়ে দিয়েছিল। নিজেকে সে মনে করত “পড়াশোনায় খারাপ” ছেলে।

## নতুন শিক্ষক

সেই বছর গণিতে এলেন নতুন একজন শিক্ষক — আমরা তাকে হাসান স্যার বলব। প্রথম সপ্তাহেই তিনি একটা নিয়ম চালু করলেন: ক্লাসের শেষ পাঁচ মিনিট শুধু প্রশ্নের জন্য, আর “বোকা প্রশ্ন” বলে কিছু নেই।

একদিন আরিফ সাহস করে জিজ্ঞেস করল, ভগ্নাংশ ভাগ করার সময় উল্টে গুণ করতে হয় কেন। কয়েকজন হাসল। স্যার বোর্ডে পুরো ব্যাখ্যা করলেন, তারপর বললেন:

> “এই প্রশ্নটা ভালো। বেশির ভাগ মানুষ নিয়মটা মুখস্থ করে, কেন তা জানতে চায় না।”

## যা বদলাল

### প্রশ্ন করার সাহস
সেই এক বাক্যে আরিফ বুঝল, না বোঝা লজ্জার নয়। সে প্রতি ক্লাসে একটা করে প্রশ্ন লিখে নিয়ে যেতে শুরু করল।

### ভুলের খাতা
স্যার বলেছিলেন প্রতিটা ভুল উত্তরের পাশে লিখতে — ভুলটা কোথায়, আর ঠিকটা কী। আরিফ পরে বুঝেছিল, এই খাতাটাই তার সবচেয়ে কাজের বই।

### ছোট লক্ষ্য
“পরের পরীক্ষায় পাস করো” নয়, স্যার বলতেন, “এই সপ্তাহে শুধু ভগ্নাংশটা আয়ত্ত করো।” ছোট জয়গুলো জমতে থাকল।

### বিশ্বাস
একবার আরিফ একটা পরীক্ষায় খারাপ করার পর স্যার তাকে আলাদা ডেকে বকেননি, জিজ্ঞেস করেছিলেন, “কোন অংশটা কঠিন লেগেছে?” সেই প্রশ্নে অভিযোগ ছিল না, ছিল আগ্রহ।

## বছরগুলো পরে

এসএসসিতে গণিতে আরিফ ভালো নম্বর পেল। পরে প্রকৌশল পড়ল। এখন সে নিজেও সপ্তাহে দুদিন পাড়ার বাচ্চাদের বিনা পয়সায় অঙ্ক দেখায়, আর ক্লাসের শেষ পাঁচ মিনিট রাখে প্রশ্নের জন্য।

## আমাদের জন্য শিক্ষা

শিক্ষক, অভিভাবক, বড় ভাই-বোন — যে-ই হোন, একটা উৎসাহের বাক্য কারও কাছে অনেক বড় হতে পারে। আর যদি আপনি এখন পেছনের বেঞ্চের সেই শিক্ষার্থী হন, মনে রাখুন: “খারাপ ছাত্র” কোনো স্থায়ী পরিচয় নয়, অনেক সময় শুধু ঠিক পদ্ধতিটা না পাওয়ার ফল।

আপনার জীবনে এমন কোনো শিক্ষক আছেন? মন্তব্যে তাঁর কথা লিখুন — হয়তো আজই তাঁকে একটা ধন্যবাদ জানানোর দিন।${NOTE_BN}`,
    },
    en: {
      title: "The teacher who changed me",
      excerpt: "One day a teacher told the boy on the back bench, “Your questions are good.” How a single sentence can change the direction of a life.",
      body: `In class eight, Arif sat on the back bench. He kept failing maths, and when he asked questions in class everyone laughed, so he stopped asking. He thought of himself as the boy who was “bad at studies”.

## A new teacher

That year a new maths teacher arrived — we'll call him Hasan Sir. In the first week he started a rule: the last five minutes of class were just for questions, and there was no such thing as a “stupid question”.

One day Arif found the courage to ask why you flip the fraction and multiply when dividing. A few people laughed. Sir explained the whole thing on the board, then said:

> “That's a good question. Most people memorise the rule and never ask why.”

## What changed

### The courage to ask
With that one sentence, Arif understood that not understanding isn't shameful. He began bringing one written question to every class.

### A mistakes notebook
Sir told him to write, next to every wrong answer, where the mistake was and what the right answer was. Arif later realised that notebook was his most useful book.

### Small goals
Not “pass the next exam” — Sir would say, “This week, just master fractions.” The small wins added up.

### Belief
Once, after Arif did badly in a test, Sir called him aside — not to scold him, but to ask, “Which part felt hard?” There was no accusation in that question, only interest.

## Years later

Arif got good marks in maths in his SSC. Later he studied engineering. Now he helps the neighbourhood children with maths for free twice a week, and he keeps the last five minutes for questions.

## The lesson for us

Teacher, parent, older brother or sister — whoever you are, one encouraging sentence can mean a great deal to someone. And if you're the student on the back bench right now, remember: “bad student” isn't a permanent identity. Often it's just the result of not yet finding the right method.

Is there a teacher like this in your life? Write about them in the comments — maybe today is the day to thank them.${NOTE_EN}`,
    },
  },
];
