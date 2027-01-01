import type { WriteTopic } from "@/lib/course-kit/write";

/*
 * The writing studio, question 13: formal letters and e-mails (8 marks). Eight topics, three model answers each: one that passes,
 * a good one, a full one. Places, colleges and people are made up. The models pass the studio's own checks (eng2.test.ts).
 */
export const LETTER = [
  { part: "তারিখ", say: "প্রথম লাইনে: 12 May 2027" },
  { part: "প্রাপক", say: "পদ, প্রতিষ্ঠান, ঠিকানা: তিন লাইনে" },
  { part: "Subject", say: "এক লাইনে পুরো চাওয়া, ১০টির মতো শব্দে" },
  { part: "সম্বোধন", say: "Dear Sir, বা Sir, শেষে কমা" },
  { part: "Paragraph ১", say: "তুমি কে, আর চিঠি কেন" },
  { part: "Paragraph ২", say: "সমস্যা বা কারণ, দুই-তিনটি নির্দিষ্ট কথা" },
  { part: "Paragraph ৩", say: "ভদ্রভাবে কী চাও, আর তাতে কী ভালো হবে" },
  { part: "শেষ", say: "Yours faithfully, তারপর নাম ও পরিচয়" },
];
export const EMAIL = [
  { part: "To", say: "প্রাপকের ঠিকানা" },
  { part: "Subject", say: "ছোট, নির্দিষ্ট: পড়েই যেন কাজটি বোঝা যায়" },
  { part: "সম্বোধন", say: "Dear Sir or Madam, শেষে কমা" },
  { part: "Paragraph ১", say: "প্রথম sentence-এই আসল কথা" },
  { part: "Paragraph ২", say: "দরকারি তথ্য: তারিখ, নম্বর, কী হয়েছে" },
  { part: "Paragraph ৩", say: "কী চাও, কবে চাও, ধন্যবাদ" },
  { part: "শেষ", say: "Best regards, তারপর নাম, প্রতিষ্ঠান, ফোন" },
];

export const LETTER_TOPICS: WriteTopic[] = [
  {
    id: "01", title: "A reading club for the college", level: 1,
    paper: {
      kind: "letter", words: [80, 150], minutes: 15,
      ask: "Suppose you are Nabila, a student of Sundarpur College. Write an application to the Principal for setting up an English reading club in your college.",
      plan: LETTER,
      ideas: [
        { q: "ক্লাবটি কেন দরকার?", eg: "students fear speaking English, no chance to practise" },
        { q: "ক্লাবে কী হবে?", eg: "read a story every week, talk about it" },
        { q: "কী কী লাগবে?", eg: "one room, thirty books, a teacher to guide" },
        { q: "কখন বসবে?", eg: "Thursday, after class" },
      ],
      openers: ["On behalf of the students of our college, I would like to request you to ___.", "I am writing to request your kind permission to ___.", "We, the students of ___, would be grateful if you would set up ___."],
      phrases: ["on behalf of", "I would like to draw your attention to", "It would help us to", "We would be grateful if you would", "kind consideration", "take the necessary steps"],
      vocab: [["set up", "প্রতিষ্ঠা করা"], ["fluent", "সাবলীল"], ["confidence", "আত্মবিশ্বাস"], ["guidance", "দিকনির্দেশনা"], ["habit", "অভ্যাস"]],
    },
    models: {
      pass: { text: `12 May 2027

The Principal
Sundarpur College
Sundarpur

Subject: Application for an English reading club

Sir,
I am a student of class twelve of your college. I am writing this letter for a reading club.

Many students of our college are weak in English. They do not read English books at home. They feel shy when they speak. There is no place in the college where they can practise together. A reading club can solve this problem. We will read one story every week and talk about it.

So I request you to give us a room and some books. Then we will be able to learn English in a better way.

Yours faithfully,
Nabila
Class XII`, why: ["কাঠামো ঠিক আছে, আর চাওয়াটি বোঝা যায়।", "Sentence-গুলো ছোট ও একই ধাঁচের, কারণ কম।"] },
      good: { text: `12 May 2027

The Principal
Sundarpur College
Sundarpur

Subject: Application for setting up an English reading club

Dear Sir,
On behalf of the students of our college, I would like to request you to set up an English reading club.

Our students study English for the examination only. They rarely read a book for pleasure, so their store of words stays small and they are afraid to speak. A reading club would change this. We could meet every Thursday after class, read a short story and discuss it in English. A teacher could guide us.

We need only a room and about thirty easy story books to begin with. I hope that you will kindly consider our request and take the necessary steps.

Yours faithfully,
Nabila
Class XII, Humanities`, why: ["কবে, কীভাবে, কী লাগবে: নির্দিষ্ট তথ্য আছে।", "ভদ্র ভাষা (would like to, kindly) আছে।", "আরও ভালো হতো যদি ছাত্ররা নিজেরা কী করবে, সেটিও থাকত।"] },
      top: { text: `12 May 2027

The Principal
Sundarpur College
Sundarpur

Subject: Application for setting up an English reading club

Dear Sir,
On behalf of the students of our college, I would like to request you to set up an English reading club.

Most of us study English only to pass the examination. As a result, we seldom read a book for pleasure, and many of us lose our confidence the moment we have to speak. A reading club would give us what the classroom cannot: time to read, talk and make mistakes without fear. We could meet every Thursday after class, read a short story and discuss it in English under the guidance of a teacher.

A room and about thirty easy books would be enough. We ourselves would keep the register, take care of the books and welcome new members.

I would therefore be grateful if you would kindly allow us to begin next month.

Yours faithfully,
Nabila
Class XII, Humanities
On behalf of the students of Sundarpur College`, why: ["দ্বিতীয় paragraph-এ কারণ থেকে ফল, তারপর সমাধান: চিন্তা ধাপে ধাপে এগোয়।", "“time to read, talk and make mistakes without fear”: নিজের কথা, মুখস্থ sentence নয়।", "চাওয়ার সঙ্গে নিজেদের দায়িত্বও আছে, তাই অনুরোধটি বিশ্বাসযোগ্য।"] },
    },
  },
  {
    id: "02", title: "More books for the library", level: 1,
    paper: {
      kind: "letter", words: [80, 150], minutes: 15,
      ask: "Suppose you are Tanvir, a student of Char Alipur College. Write an application to the Principal for more books and longer opening hours in the college library.",
      plan: LETTER,
      ideas: [
        { q: "লাইব্রেরির এখন কী অবস্থা?", eg: "old editions, one copy for forty students" },
        { q: "কোন সময়ে বন্ধ থাকে, তাতে কার অসুবিধা?", eg: "closes at one, science students have practical classes" },
        { q: "কোন বই সবচেয়ে দরকার?", eg: "reference books, dictionaries, science magazines" },
        { q: "কতক্ষণ খোলা চাও?", eg: "until four o'clock" },
      ],
      openers: ["I would like to draw your kind attention to ___.", "I am writing to you about the present condition of ___.", "With due respect, I request you to ___."],
      phrases: ["draw your kind attention to", "out of date", "are not able to afford", "It is difficult for us to", "within a short time", "remain open until"],
      vocab: [["edition", "সংস্করণ"], ["reference book", "সহায়ক বই"], ["out of date", "পুরোনো, অচল"], ["borrow", "ধার নেওয়া"], ["afford", "কেনার সামর্থ্য থাকা"]],
    },
    models: {
      pass: { text: `3 August 2027

The Principal
Char Alipur College
Char Alipur

Subject: Application for more books in the library

Sir,
I am a student of your college. I want to tell you about the problems of our library.

Our library has very few books. Most of them are old. When we need a book, we do not find it. Poor students cannot buy books, so they suffer the most. The library also closes at one o'clock. At that time we are in class. So we cannot go there and read.

I request you to buy some new books and keep the library open until four o'clock. It will help us very much.

Yours faithfully,
Tanvir
Class XI`, why: ["দুটি সমস্যা আর দুটি চাওয়া, দুটিই আছে।", "কোন বই লাগবে তা বলা নেই, sentence খুব সরল।"] },
      good: { text: `3 August 2027

The Principal
Char Alipur College
Char Alipur

Subject: Application for more books and longer library hours

Dear Sir,
I would like to draw your kind attention to the present condition of our college library.

The library has only a few reference books, and most of them are out of date. Often there is one copy of a book for a whole class. Many students are not able to buy costly books, so the library is their only hope. Besides, it closes at one o'clock, when the science students are still in their practical classes.

I therefore request you to add new reference books, dictionaries and science magazines, and to keep the library open until four o'clock.

Yours faithfully,
Tanvir
Class XI, Science`, why: ["কোন বই লাগবে, কারা ভুগছে: নির্দিষ্ট।", "Besides, therefore দিয়ে কথাগুলো জোড়া।", "শেষে ফল কী হবে, সেটি থাকলে আরও জোরালো হতো।"] },
      top: { text: `3 August 2027

The Principal
Char Alipur College
Char Alipur

Subject: Application for more books and longer library hours

Dear Sir,
I would like to draw your kind attention to the present condition of our college library.

At present the library has a single copy of most reference books, and many of them are out of date. When one student borrows a book, forty others have to wait. Those who can afford it buy their own copies; those who cannot simply go without. Moreover, the library closes at one o'clock, while the science students are still in their practical classes.

Two steps would make a great difference: new copies of the main reference books, dictionaries and science magazines, and opening hours until four o'clock. If a librarian is not available in the afternoon, some of us are ready to help by turns.

I hope that you will kindly consider our needs and take the necessary steps.

Yours faithfully,
Tanvir
Class XI, Science`, why: ["একটি ছোট ছবি (একজন নিলে চল্লিশজন অপেক্ষা) সমস্যাটি চোখে দেখায়।", "“those who cannot simply go without”: ছোট sentence-এ বড় কথা।", "সম্ভাব্য আপত্তির (লোক নেই) উত্তরও দেওয়া আছে।"] },
    },
  },
  {
    id: "03", title: "A broken road", level: 2,
    paper: {
      kind: "letter", words: [80, 150], minutes: 15,
      ask: "Suppose you are Rafi of Madhupara village. Write an application to the Chairman of your Union Parishad for repairing the road that leads to the local school and market.",
      plan: LETTER,
      ideas: [
        { q: "কোন রাস্তা, কত লম্বা?", eg: "from the bridge to the market, two kilometres" },
        { q: "এখন কী অবস্থা?", eg: "full of holes, under water after rain" },
        { q: "কারা, কীভাবে কষ্ট পায়?", eg: "patients, school children, farmers with vegetables" },
        { q: "কবে চাও?", eg: "before the rainy season" },
      ],
      openers: ["We, the people of ___, would like to draw your attention to ___.", "I am writing on behalf of the villagers of ___ about ___.", "The road that joins ___ and ___ has become ___."],
      phrases: ["in a miserable condition", "goes under water", "to our great suffering", "carry patients to hospital", "before the rainy season begins", "without delay"],
      vocab: [["repair", "মেরামত"], ["miserable", "শোচনীয়"], ["pothole", "রাস্তার গর্ত"], ["passer-by", "পথচারী"], ["urgent", "জরুরি"]],
    },
    models: {
      pass: { text: `20 March 2027

The Chairman
Madhupara Union Parishad
Madhupara

Subject: Application for repairing the village road

Sir,
I am a villager of Madhupara. I want to say something about our road.

The road from the bridge to the market is very bad now. There are many holes in it. When it rains, water stands on the road. School children fall down and their clothes become dirty. Rickshaws and vans often break. Sick people cannot reach the hospital in time. Farmers cannot take their vegetables to the market easily.

So please repair the road before the rainy season. All the people of our village will thank you.

Yours faithfully,
Rafi
Madhupara`, why: ["কোন রাস্তা আর কী কষ্ট, দুটিই স্পষ্ট।", "There are, When, So দিয়ে সরল sentence; ভাষা একটু কথ্য (please)।"] },
      good: { text: `20 March 2027

The Chairman
Madhupara Union Parishad
Madhupara

Subject: Application for repairing the road from the bridge to the market

Dear Sir,
We, the people of Madhupara, would like to draw your attention to the miserable condition of our only road.

The two kilometres from the bridge to the market are full of potholes. After an hour of rain the road goes under water, and passers-by cannot see the holes. Last month two vans turned over. Children miss their classes, farmers lose the price of fresh vegetables, and patients suffer most of all.

We therefore request you to have the road repaired before the rainy season begins.

Yours faithfully,
Rafi
On behalf of the villagers of Madhupara`, why: ["কত কিলোমিটার, কী ঘটেছে: প্রমাণ আছে।", "have the road repaired: ঠিক গঠন।", "শেষটা আরেকটু ভদ্র আর নির্দিষ্ট হতে পারত।"] },
      top: { text: `20 March 2027

The Chairman
Madhupara Union Parishad
Madhupara

Subject: Application for repairing the road from the bridge to the market

Dear Sir,
We, the people of Madhupara, would like to draw your attention to the miserable condition of the road that joins our village to the school and the market.

This road is only two kilometres long, but nearly three thousand people depend on it. It is now full of potholes, and after an hour of rain it goes under water. Last month two vans turned over, and a sick woman had to be carried to the hospital on a cot because no driver would come. Every week farmers watch their vegetables go bad on the way.

The rainy season is less than three months away. If the work begins now, it can be finished in time; if it waits, the road may be lost completely.

We therefore request you to visit the place and have the road repaired without delay.

Yours faithfully,
Rafi
On behalf of the villagers of Madhupara`, why: ["একজন অসুস্থ মানুষের ঘটনা যুক্তির চেয়ে বেশি নাড়া দেয়।", "“If the work begins now …; if it waits …”: জোড়া sentence-এ তাড়া বোঝানো।", "নিজে এসে দেখার অনুরোধ: পরের ধাপটি পরিষ্কার।"] },
    },
  },
  {
    id: "04", title: "A study tour", level: 2,
    paper: {
      kind: "letter", words: [80, 150], minutes: 15,
      ask: "Suppose you are Samira, a student of Nodia Mohila College. Write an application to the Principal for permission and financial help to go on a study tour to a historical place.",
      plan: LETTER,
      ideas: [
        { q: "কোথায় যেতে চাও, কেন সেখানেই?", eg: "Paharpur, it is in our history book" },
        { q: "কয়জন, কয়দিন?", eg: "forty students, one day" },
        { q: "সঙ্গে কে থাকবেন?", eg: "two teachers of history" },
        { q: "খরচের কতটা নিজেরা দেবে?", eg: "half of the bus fare" },
      ],
      openers: ["We, the students of ___, have decided to go on ___.", "I am writing to seek your kind permission for ___.", "On behalf of my classmates, I request you to allow us to ___."],
      phrases: ["seek your kind permission", "gather practical knowledge", "see with our own eyes", "bear half of the cost", "accompany us", "outside the classroom"],
      vocab: [["permission", "অনুমতি"], ["accompany", "সঙ্গে যাওয়া"], ["historical", "ঐতিহাসিক"], ["bear the cost", "খরচ বহন করা"], ["monastery", "বিহার"]],
    },
    models: {
      pass: { text: `8 November 2027

The Principal
Nodia Mohila College
Nodia

Subject: Application for permission to go on a study tour

Madam,
We are the students of class twelve of your college. We want to go on a study tour to Paharpur.

Paharpur is a historical place. We have read about it in our book, but we have not seen it. If we go there, we will learn many things. We will also enjoy the day together. Forty students want to go. Two teachers have agreed to go with us. We will come back on the same day.

So we request you to give us permission. We also need some money for the bus.

Yours faithfully,
Samira
Class XII`, why: ["কোথায়, কয়জন, কে সঙ্গে: সব আছে।", "শেষ sentence-এ টাকার কথা হঠাৎ এসেছে, ভাষাও তেমন ভদ্র নয়।"] },
      good: { text: `8 November 2027

The Principal
Nodia Mohila College
Nodia

Subject: Application for permission and help for a study tour

Dear Madam,
On behalf of my classmates, I am writing to seek your kind permission for a study tour to Paharpur.

We have read about the great Buddhist monastery in our history class. A visit would let us see it with our own eyes and gather practical knowledge that no book can give. Forty students are interested, and two of our teachers have agreed to accompany us. We would leave early in the morning and return the same evening.

We are ready to bear half of the cost. We therefore request you to allow the tour and to help us with the bus fare.

Yours faithfully,
Samira
Class XII, Humanities`, why: ["bear half of the cost: নিজেদের অংশ বলা আছে।", "ভাষা ভদ্র ও সাবলীল।", "ভ্রমণ শেষে কী করবে, থাকলে আরও ভালো হতো।"] },
      top: { text: `8 November 2027

The Principal
Nodia Mohila College
Nodia

Subject: Application for permission and help for a study tour to Paharpur

Dear Madam,
On behalf of my classmates, I am writing to seek your kind permission for a one-day study tour to Paharpur.

This year we have studied the Buddhist monastery at Paharpur in our history class. We know its age and its plan by heart, yet none of us has ever stood in front of it. A visit would turn those lines of the book into something real. Forty students have given their names, and two teachers have kindly agreed to accompany us. We would leave at six in the morning and return the same evening.

We can bear half of the cost ourselves. After the tour we shall prepare a wall magazine, so that the whole college may share what we learn.

We therefore request you to allow the tour and to help us with the bus fare.

Yours faithfully,
Samira
Class XII, Humanities`, why: ["“yet none of us has ever stood in front of it”: কারণটি এক sentence-এই মনে থাকে।", "সময়, সংখ্যা, দায়িত্ব: অধ্যক্ষের সব প্রশ্নের উত্তর আগেই আছে।", "wall magazine: পুরো কলেজ কী পাবে, সেটিও বলা।"] },
    },
  },
  {
    id: "05", title: "Applying for a job", level: 3,
    paper: {
      kind: "letter", words: [80, 150], minutes: 15,
      ask: "Suppose you are Imran Hossain. A new book shop, Pata Books, needs a part-time sales assistant. Write an application to the Manager for the post.",
      plan: LETTER,
      ideas: [
        { q: "বিজ্ঞাপন কোথায় দেখেছ?", eg: "on the notice board of my college" },
        { q: "এই কাজের জন্য তোমার কী আছে?", eg: "I love books, good at keeping accounts" },
        { q: "আগে এমন কিছু করেছ?", eg: "ran a stall at the college book fair" },
        { q: "কখন কাজ করতে পারবে?", eg: "every day after three" },
      ],
      openers: ["With reference to your advertisement in ___, I would like to apply for ___.", "I am writing to apply for the post of ___.", "I have learnt from ___ that you need ___."],
      phrases: ["with reference to your advertisement", "apply for the post of", "I am confident that", "I would be glad to attend an interview", "at any time that suits you", "I am enclosing"],
      vocab: [["part-time", "খণ্ডকালীন"], ["advertisement", "বিজ্ঞাপন"], ["experience", "অভিজ্ঞতা"], ["punctual", "সময়নিষ্ঠ"], ["customer", "ক্রেতা"]],
    },
    models: {
      pass: { text: `15 January 2027

The Manager
Pata Books
College Road, Bogura

Subject: Application for the post of sales assistant

Sir,
I have seen your notice in our college. You need a sales assistant for your book shop. I want to do this job.

I am a student of class twelve. I like books very much. I am honest and I come on time. I can speak Bangla and English. I can also use a computer. I worked at a book stall in our college fair, so I know how to talk to customers. I can work every day after three o'clock.

I hope you will give me the job. I will do my work with care.

Yours faithfully,
Imran Hossain`, why: ["পদের নাম, যোগ্যতা, সময়: সব আছে।", "I দিয়ে পরপর অনেক sentence শুরু, পড়তে একঘেয়ে।"] },
      good: { text: `15 January 2027

The Manager
Pata Books
College Road, Bogura

Subject: Application for the post of part-time sales assistant

Dear Sir,
With reference to the notice on our college board, I would like to apply for the post of part-time sales assistant.

I am a student of class twelve, and books have been my friends since childhood. Last year I ran a stall at our college book fair for three days, so I have some experience of dealing with customers and keeping accounts. I am punctual, and I can use a computer. As my classes end at two, I can work from three to eight every day.

I would be glad to attend an interview at any time that suits you.

Yours faithfully,
Imran Hossain
Phone: 01XXXXXXXXX`, why: ["সাক্ষাৎকারের কথা দিয়ে শেষ: চাকরির চিঠির ঠিক রীতি।", "দাবির পাশে প্রমাণ আছে (তিন দিনের স্টল)।", "দোকানের কী লাভ হবে, সেটি বলা নেই।"] },
      top: { text: `15 January 2027

The Manager
Pata Books
College Road, Bogura

Subject: Application for the post of part-time sales assistant

Dear Sir,
With reference to the notice on our college board, I would like to apply for the post of part-time sales assistant at Pata Books.

I am a student of class twelve and a regular reader, so I can help a customer find not only a book but the right book. Last year I ran a stall at our college book fair. In three days we sold more than two hundred copies, and the accounts were correct to the last taka. The work taught me to be patient, quick and polite, even at the busiest hour.

My classes end at two, and I am free from three to eight every day, including Fridays. I am confident that I can be useful to your new shop from the first week.

I would be glad to attend an interview at any time that suits you.

Yours faithfully,
Imran Hossain
Phone: 01XXXXXXXXX`, why: ["“not only a book but the right book”: এই দোকানের জন্যই লেখা, সব চাকরির জন্য নয়।", "সংখ্যা দিয়ে কাজের ফল দেখানো।", "প্রতিটি paragraph-এর একটিই কাজ: কেন লিখছি, কী পারি, কখন পারি, এরপর কী।"] },
    },
  },
  {
    id: "06", title: "An e-mail about a wrong order", level: 2,
    paper: {
      kind: "email", words: [60, 130], minutes: 12,
      ask: "You ordered two English dictionaries from an online book shop, but received the wrong books. Write an e-mail to the shop explaining the problem and saying what you want.",
      plan: EMAIL,
      ideas: [
        { q: "অর্ডার নম্বর আর তারিখ?", eg: "order 4521, placed on 2 June" },
        { q: "কী চেয়েছিলে, কী এসেছে?", eg: "two dictionaries, got two cookery books" },
        { q: "কী চাও: বদল না টাকা ফেরত?", eg: "send the right books, take these back" },
        { q: "কবের মধ্যে দরকার?", eg: "before 15 June, exam" },
      ],
      openers: ["I am writing about my order no. ___.", "I ordered ___ on ___, but I have received ___.", "There is a mistake in the order that ___."],
      phrases: ["I am writing about", "Unfortunately", "I am attaching a photo of", "Please let me know", "at no extra cost", "I look forward to your reply"],
      vocab: [["receive", "পাওয়া"], ["replace", "বদলে দেওয়া"], ["refund", "টাকা ফেরত"], ["attach", "সঙ্গে জুড়ে দেওয়া"], ["delivery", "পৌঁছে দেওয়া"]],
    },
    models: {
      pass: { text: `To: help@boighor.example
Subject: Wrong books in my order

Dear Sir or Madam,
I ordered two English dictionaries from your shop on 2 June. My order number is 4521. Today I got the parcel, but there are two cookery books in it.

I do not need these books. I need the dictionaries for my examination. Please send me the right books as soon as possible. Please also tell me how I can return the wrong books. I do not want to pay any more money for the delivery.

Thank you for your help. I am waiting for your answer.

Regards,
Mitu
Phone: 01XXXXXXXXX`, why: ["নম্বর, তারিখ, কী এসেছে: সব আছে।", "Please দিয়ে পরপর sentence, আর জোড়া দেওয়ার শব্দ কম।"] },
      good: { text: `To: help@boighor.example
Subject: Wrong books in order no. 4521

Dear Sir or Madam,
I am writing about my order no. 4521, placed on 2 June. I ordered two English dictionaries, but the parcel that came today had two cookery books in it.

I am attaching a photo of the books and the bill. Could you please send me the dictionaries before 15 June? I need them for my examination. I would also like to know how to return the wrong books at no extra cost.

I look forward to your reply.

Best regards,
Mitu Akter
Phone: 01XXXXXXXXX`, why: ["Subject-এই অর্ডার নম্বর: দোকান সঙ্গে সঙ্গে খুঁজে পাবে।", "Could you please … কবে দরকার, তা-ও বলা।", "না পারলে কী চাও, সেটি নেই।"] },
      top: { text: `To: help@boighor.example
Subject: Wrong books in order no. 4521

Dear Sir or Madam,
I am writing about order no. 4521, which I placed on 2 June. I ordered two copies of an English dictionary; unfortunately, the parcel that arrived this morning had two cookery books in it. A photo of the books and the bill is attached.

As my examination begins on 20 June, could you please send the dictionaries by the 15th and let me know how to return the other books at no extra cost? If the dictionaries are not in stock, I would prefer a full refund, so that I can buy them elsewhere in time.

Thank you for your help. I look forward to your reply.

Best regards,
Mitu Akter
Phone: 01XXXXXXXXX`, why: ["রাগ নেই, দোষ চাপানো নেই, শুধু তথ্য: তাই উত্তর পাওয়ার সম্ভাবনা বেশি।", "দুটি পথ দেওয়া (বই, নইলে টাকা ফেরত), দোকানের আর প্রশ্ন করা লাগবে না।", "দুই paragraph-এ সব: কী হয়েছে, কী চাই।"] },
    },
  },
  {
    id: "07", title: "An e-mail to a blood donors' group", level: 2,
    paper: {
      kind: "email", words: [60, 130], minutes: 12,
      ask: "You want to arrange a blood donation day at your college. Write an e-mail to the coordinator of a blood donors' group asking for information and help.",
      plan: EMAIL,
      ideas: [
        { q: "কবে, কোথায়?", eg: "21 February, college hall" },
        { q: "কতজন আসতে পারে?", eg: "about a hundred students and teachers" },
        { q: "তাদের কাছে কী জানতে চাও?", eg: "who can give blood, how many doctors, any cost" },
        { q: "তোমরা কী দেবে?", eg: "a room, water, volunteers" },
      ],
      openers: ["I am a student of ___, and I am writing to ask for ___.", "We are planning to arrange ___ on ___.", "I have heard about the work of your group, and ___."],
      phrases: ["We are planning to", "I would like to know", "Could you please tell us", "from our side", "It would be a great help if", "Looking forward to hearing from you"],
      vocab: [["donate", "দান করা"], ["volunteer", "স্বেচ্ছাসেবক"], ["coordinator", "সমন্বয়কারী"], ["arrange", "আয়োজন করা"], ["available", "পাওয়া যায় এমন"]],
    },
    models: {
      pass: { text: `To: coordinator@roktobondhu.example
Subject: Blood donation day at our college

Dear Sir,
I am a student of Tilakpur College. We want to have a blood donation day in our college on 21 February.

About one hundred students and teachers will come. We do not know much about this work, so we need your help. Who can give blood? How many doctors will come? Do we have to pay any money? We have a big hall in the college. We can also give water and food.

Please tell us if you can come on that day. We will be happy to work with you.

Best regards,
Arif
Tilakpur College`, why: ["তারিখ, জায়গা, প্রশ্ন: সব আছে।", "প্রশ্নগুলো কাটা কাটা; এক sentence-এ গুছিয়ে লেখা যেত।"] },
      good: { text: `To: coordinator@roktobondhu.example
Subject: Request for help with a blood donation day on 21 February

Dear Sir or Madam,
I am a student of Tilakpur College. We are planning to arrange a blood donation day in our college hall on 21 February, and I am writing to ask for your help.

We expect about a hundred students and teachers. Could you please tell us who can give blood, how many of your members would come, and whether there is any cost? From our side, we can offer a clean hall, drinking water and twenty volunteers.

It would be a great help if you could reply by the end of this month.

Best regards,
Arif Rahman
Class XII, Tilakpur College`, why: ["তিনটি প্রশ্ন এক ভদ্র sentence-এ।", "নিজেরা কী দেবে, সেটিও আছে।", "কেন এই দিন বা এই দল, বলা থাকলে টান বাড়ত।"] },
      top: { text: `To: coordinator@roktobondhu.example
Subject: Request for help with a blood donation day on 21 February

Dear Sir or Madam,
I am a student of Tilakpur College. To honour the language martyrs in a useful way, we are planning to arrange a blood donation day in our college hall on 21 February. We would be glad to have your group with us.

About a hundred students and teachers have shown interest, but most of them have never given blood. Could you please let us know who is able to donate, how many of your members could come, and whether there is any cost? From our side, we can offer a clean hall, drinking water, light food and twenty volunteers.

If possible, we would also like one of your members to speak to our students a week before, because fear is often the only thing that holds people back.

I look forward to hearing from you.

Best regards,
Arif Rahman
Class XII, Tilakpur College`, why: ["দিনটি বেছে নেওয়ার কারণ আছে, তাই অনুরোধটি আলাদা মনে থাকে।", "প্রশ্ন, নিজেদের প্রস্তুতি আর বাড়তি একটি অনুরোধ: আলাদা paragraph-এ।", "“fear is often the only thing that holds people back”: পরিণত, সত্যি কথা।"] },
    },
  },
  {
    id: "08", title: "An e-mail for a testimonial", level: 1,
    paper: {
      kind: "email", words: [60, 130], minutes: 12,
      ask: "You have passed the HSC examination and need a testimonial for university admission. You now live in another city. Write an e-mail to the Principal of your college requesting it.",
      plan: EMAIL,
      ideas: [
        { q: "তোমার পরিচয়: বিভাগ, রোল, পাসের বছর?", eg: "Science, roll 214, HSC 2027" },
        { q: "কেন লাগবে, কবে?", eg: "admission on 10 December" },
        { q: "নিজে আসতে পারছ না কেন?", eg: "living in Chattogram for coaching" },
        { q: "কীভাবে নেবে?", eg: "my father will collect it" },
      ],
      openers: ["I was a student of your college and passed ___ in ___.", "I am writing to request a testimonial for ___.", "I need a testimonial from the college because ___."],
      phrases: ["I was a student of", "I need a testimonial for", "on my behalf", "I am attaching a copy of", "at your earliest convenience", "I would be grateful"],
      vocab: [["testimonial", "প্রশংসাপত্র"], ["admission", "ভর্তি"], ["collect", "সংগ্রহ করা"], ["on behalf of", "কারও পক্ষে"], ["deadline", "শেষ সময়"]],
    },
    models: {
      pass: { text: `To: principal@shalbancollege.example
Subject: Request for a testimonial

Dear Sir,
I was a student of your college. I passed the HSC examination this year from the Science group. My roll number was 214.

I want to get admitted to a university. For this I need a testimonial from the college. The last date is 10 December. I live in Chattogram now, so I cannot come to the college. My father will go there and take it for me. I am sending a copy of my mark sheet with this mail.

Please give me the testimonial before that date. I will be thankful to you.

Yours sincerely,
Sadia
Science, Roll 214`, why: ["পরিচয়, কারণ, শেষ তারিখ: সব আছে।", "I দিয়ে অনেক sentence, তথ্য একটার পর একটা সাজানো শুধু।"] },
      good: { text: `To: principal@shalbancollege.example
Subject: Request for a testimonial (Science, Roll 214, HSC 2027)

Dear Sir,
I was a student of the Science group of your college and passed the HSC examination this year. I am writing to request a testimonial for university admission.

The papers have to reach the university by 10 December. As I am living in Chattogram at present, my father will collect the testimonial on my behalf. I am attaching a copy of my mark sheet and his identity card.

I would be grateful if it could be ready by the first week of December.

Yours sincerely,
Sadia Islam
Roll 214, Session 2025-26`, why: ["Subject-এ রোল আর বিভাগ: অফিস সহজে খুঁজে পাবে।", "কে নেবেন, প্রমাণসহ বলা।", "কোন দিন নিতে আসবেন, ঠিক করে বললে আরও ভালো।"] },
      top: { text: `To: principal@shalbancollege.example
Subject: Request for a testimonial (Science, Roll 214, HSC 2027)

Dear Sir,
I was a student of the Science group of Shalban College and passed the HSC examination this year. I am writing to request a testimonial, which I need for admission to a university.

The university must receive my papers by 10 December. As I am living in Chattogram at present, I am not able to come myself. If you kindly allow it, my father, Mr Nurul Islam, will collect the testimonial on my behalf on any working day before 5 December. Copies of my mark sheet and his identity card are attached.

Please let me know if anything else is needed. I shall always remember with gratitude what my teachers have done for me.

Yours sincerely,
Sadia Islam
Roll 214, Session 2025-26
Phone: 01XXXXXXXXX`, why: ["অফিসকে আর একটি প্রশ্নও করতে হবে না: কে, কবে, কী কাগজ।", "“If you kindly allow it”: অনুমতি চাওয়া, ধরে নেওয়া নয়।", "শেষ sentence-এ কৃতজ্ঞতা, কিন্তু বাড়াবাড়ি নয়।"] },
    },
  },
];
