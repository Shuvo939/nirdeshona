import type { WritePaper } from "@/lib/course-kit/write";

import { EMAIL, LETTER } from "../write-letters";
import { asTopics } from "./topic";

/* Question 13 of the model tests: letters and e-mails (../write-letters.ts). Places, colleges, companies and people are made up; server only. */
const paper = (kind: "letter" | "email", p: Pick<WritePaper, "ask" | "ideas" | "openers" | "phrases" | "vocab">): WritePaper => ({ kind, words: [80, 150], minutes: 15, plan: kind === "letter" ? LETTER : EMAIL, ...p });
const ASKING = ["on behalf of", "I would like to draw your attention to", "We would be grateful if you would", "take the necessary steps", "at your earliest convenience"];

export const MODEL_LETTERS = asTopics([
  {
    title: "A canteen for the college",
    paper: paper("letter", {
      ask: "Suppose you are Tamim, a student of Meghna College. Your college has no canteen. Write an application to the Principal for opening a canteen in the college.",
      ideas: [{ q: "ক্যান্টিন না থাকায় কী হয়?", eg: "students stay hungry or eat open food outside" }, { q: "কারা বেশি কষ্ট পায়?", eg: "those who come from far villages" }, { q: "কেমন ক্যান্টিন চাও?", eg: "clean, cheap, near the library" }, { q: "কী লাভ হবে?", eg: "better health, nobody misses a class" }],
      openers: ["On behalf of the students of our college, I would like to request you to open ___.", "I am writing to request you to ___.", "We, the students of ___, have been facing ___ for a long time."],
      phrases: ASKING,
      vocab: [["canteen", "ক্যান্টিন"], ["hygienic", "স্বাস্থ্যসম্মত"], ["reasonable price", "ন্যায্য দাম"], ["stale", "বাসি"], ["attentive", "মনোযোগী"]],
    }),
    pass: [`
10 March 2027

The Principal
Meghna College
Chandpur

Subject: Application for a canteen

Sir,
I am a student of class twelve of your college. I want to tell you about a problem of the students.

There is no canteen in our college. Many students come from far villages in the morning. They feel hungry at noon. Then they go out and eat food from the roadside shops. This food is not clean, so they often fall ill. Some students do not come back to the class.

So I request you to open a canteen in our college. It will help all of us.

Yours faithfully,
Tamim
Class XII`, "কাঠামো পুরো, সমস্যা ও চাওয়া দুটোই আছে।", "Sentence-গুলো ছোট ছোট, আর কেমন ক্যান্টিন চাই তা বলা নেই।"],
    good: [`
10 March 2027

The Principal
Meghna College
Chandpur

Subject: Application for opening a canteen in the college

Sir,
On behalf of the students of your college, I would like to request you to open a canteen on the campus.

Most of us leave home before eight and stay here till three in the afternoon. As there is no canteen, we have to buy food from the open shops beside the road. The food is often stale and covered with dust. Last month several students fell ill after eating there.

A small and clean canteen near the library would solve this problem. We hope that you would kindly take the necessary steps for it.

Yours faithfully,
Tamim
On behalf of the students
Meghna College`, "নির্দিষ্ট তথ্য আছে: কতক্ষণ থাকে, কী খায়, কী হয়েছে।", "কোথায় হতে পারে, তাও বলা। চাওয়াটি ভদ্র।"],
    top: [`
10 March 2027

The Principal
Meghna College
Chandpur

Subject: Application for opening a canteen in the college

Sir,
On behalf of the students of Meghna College, I would like to draw your attention to a need that we feel every day: a canteen.

Nearly half of us come from villages across the river and spend seven hours on the campus. By noon we are hungry, and the only food within reach is sold in the open beside a busy road. Some of us eat it and fall ill; others eat nothing and cannot follow the afternoon classes.

The empty room next to the library could easily be turned into a canteen. If simple food such as bread, eggs and fruit were sold there at a reasonable price, both our health and our attendance would improve.

We would be grateful if you would kindly consider our request and take the necessary steps.

Yours faithfully,
Tamim
Class XII
On behalf of the students of Meghna College`, "সমস্যার সাথে পড়াশোনার ক্ষতি জুড়েছে, তাই কারণটি জোরালো।", "নিজেই একটি বাস্তব উপায় দেখিয়েছে: কোন ঘর, কী খাবার।", "if … were … would দিয়ে ভদ্র প্রস্তাব, sentence-এর দৈর্ঘ্যে বৈচিত্র্য।"],
  },
  {
    title: "A lost bank card",
    paper: paper("email", {
      ask: "Suppose you are Farzana. You have lost the card of your bank account. Write an e-mail to the Manager of the bank asking him to stop the card and give you a new one.",
      ideas: [{ q: "কখন, কোথায় হারাল?", eg: "yesterday evening, on a bus from Mirpur" }, { q: "ব্যাংক তোমাকে চিনবে কীভাবে?", eg: "name, branch, last four digits of the account" }, { q: "আগে কী চাও?", eg: "stop the card at once" }, { q: "পরে কী চাও?", eg: "a new card, what papers to bring" }],
      openers: ["I am writing to report that I have lost ___.", "I would like to request you to stop ___.", "I regret to inform you that ___."],
      phrases: ["I am writing to report", "as soon as possible", "I would be grateful if you could", "please let me know", "for your information"],
      vocab: [["block", "বন্ধ করে দেওয়া"], ["account", "হিসাব"], ["transaction", "লেনদেন"], ["misuse", "অপব্যবহার করা"], ["issue", "দেওয়া, ইস্যু করা"]],
    }),
    pass: [`
To: manager.mirpur@sonalipath.example
Subject: Lost bank card

Dear Sir,

I have an account in your branch. I lost my bank card yesterday evening. I think it fell from my bag on a bus.

I am afraid because another person may find it and use it. So I request you to stop the card today. The last four digits of my account are 4471. I have not taken any money with the card after Monday.

I also need a new card. Please tell me what papers I have to bring and when I can come. Thank you for your help.

Best regards,
Farzana Akter`, "আসল কথা আগে এসেছে, দরকারি তথ্যও আছে।", "stop, tell me: শব্দগুলো ঠিক, তবে একটু সাদামাটা।"],
    good: [`
To: manager.mirpur@sonalipath.example
Subject: Request to stop a lost card and issue a new one

Dear Sir or Madam,

I am writing to report that I lost my bank card yesterday at about 7 p.m. while I was travelling by bus from Mirpur to Farmgate.

My account is with your branch, and its last four digits are 4471. I used the card for the last time on Monday. If anyone has used it after that, it was without my permission.

I would be grateful if you could stop the card at once and give me a new one as soon as possible. Please let me know which papers I should bring with me.

Best regards,
Farzana Akter
Mirpur, Dhaka`, "সময়, পথ আর শেষ ব্যবহারের দিন: ব্যাংকের যা যা লাগবে সব আছে।", "I would be grateful if you could: ভদ্র, কিন্তু পরিষ্কার।"],
    top: [`
To: manager.mirpur@sonalipath.example
Subject: Urgent: please block my lost card (account ending 4471)

Dear Sir or Madam,

I regret to inform you that I lost my bank card yesterday, 14 April, at about 7 p.m. on a bus between Mirpur and Farmgate. Please block it immediately so that nobody can misuse it.

For your information, the account is in the name of Farzana Akter at your Mirpur branch and ends in 4471. My last transaction with the card was on Monday, 12 April. Any transaction after that date was not made by me.

I would also like to apply for a new card. Could you please let me know which documents I need, whether there is a fee, and how long it will take? I can visit the branch on any working day before noon.

Thank you in advance for your quick help.

Best regards,
Farzana Akter
Mirpur, Dhaka`, "Subject-এই জরুরি কথা আর হিসাবের পরিচয়, তাই ই-মেইল খুলেই কাজ শুরু করা যায়।", "পুরো নম্বর বা PIN লেখেনি: নিরাপদ অভ্যাস।", "তিনটি প্রশ্ন এক sentence-এ, গুছিয়ে।"],
  },
  {
    title: "Safe water for the village",
    paper: paper("letter", {
      ask: "Suppose you are Rafiq, an inhabitant of Char Kalia. The people of your village suffer for want of pure drinking water. Write an application to the Chairman of your Union Parishad for sinking two tube-wells.",
      ideas: [{ q: "এখন পানি আসে কোথা থেকে?", eg: "one old tube-well, the river" }, { q: "কষ্টটা কার, কতটা?", eg: "women walk a mile with pitchers" }, { q: "অসুখ হয়?", eg: "children suffer from diarrhoea" }, { q: "কোথায় বসালে ভালো?", eg: "beside the school and the mosque" }],
      openers: ["We, the inhabitants of ___, beg to draw your attention to ___.", "I am writing on behalf of the people of ___.", "For want of ___, the people of our village ___."],
      phrases: [...ASKING, "for want of"],
      vocab: [["sink a tube-well", "নলকূপ বসানো"], ["inhabitant", "বাসিন্দা"], ["pitcher", "কলসি"], ["waterborne", "পানিবাহিত"], ["relieve", "কষ্ট কমানো"]],
    }),
    pass: [`
5 April 2027

The Chairman
Char Kalia Union Parishad
Hizla, Barishal

Subject: Application for two tube-wells

Sir,
I am an inhabitant of the village Char Kalia. I am writing to you about our water problem.

About two thousand people live in our village, but there is only one tube-well. It is very old and it often goes out of order. Then the people drink water from the river. This water is not pure. Many children fall ill every month. The women have to walk a long way for a pitcher of water.

So we request you to sink two tube-wells in our village. We will be very thankful to you.

Yours faithfully,
Rafiq
Char Kalia`, "সমস্যা, কষ্ট আর চাওয়া তিনটিই আছে।", "কোথায় বসাতে হবে তা নেই, sentence-এর শুরু একঘেয়ে।"],
    good: [`
5 April 2027

The Chairman
Char Kalia Union Parishad
Hizla, Barishal

Subject: Application for sinking two tube-wells

Sir,
On behalf of the people of Char Kalia, I would like to draw your attention to our suffering for want of pure drinking water.

Our village has about two thousand people but only one tube-well, which has been out of order since February. As a result, we have to drink the water of the river. Diarrhoea has broken out in many houses, and the women walk a mile every day to fetch water from the next village.

We would be grateful if you would sink two tube-wells, one beside the primary school and the other near the mosque.

Yours faithfully,
Rafiq
On behalf of the people of Char Kalia`, "since February, a mile: মাপা যায় এমন তথ্য।", "কোথায় বসবে তা বলে দিয়েছে, তাই কাজ সহজ।"],
    top: [`
5 April 2027

The Chairman
Char Kalia Union Parishad
Hizla, Barishal

Subject: Application for sinking two tube-wells at Char Kalia

Sir,
We, the inhabitants of Char Kalia, live between two rivers, yet we do not have a glass of safe water to drink.

The only tube-well of the village has been out of order since February. Those who can afford the time walk a mile to the next village; the others drink from the river. Within the last month eleven children of our primary school have missed their classes because of diarrhoea.

We have talked among ourselves and chosen two places where everyone can come easily: the school field and the yard of the mosque. The young men of the village are ready to help with the work.

We therefore request you to sink two tube-wells there before the rainy season begins. Your kindness will save us from both thirst and disease.

Yours faithfully,
Rafiq
On behalf of the people of Char Kalia`, "প্রথম sentence-এই উল্টো দুটি কথা, পাঠক থেমে যায়।", "গ্রামের লোক নিজেরাও হাত লাগাবে: আবেদনটি দায়িত্বশীল শোনায়।", "therefore দিয়ে চাওয়া, সাথে সময়সীমাও।"],
  },
  {
    title: "Joining a debate competition",
    paper: paper("email", {
      ask: "Suppose you are Arko, captain of the debating club of Surma College. Write an e-mail to the organiser of an inter-college debate competition to register your team and ask for some information.",
      ideas: [{ q: "দলে কারা?", eg: "three speakers and a teacher" }, { q: "কোন তারিখের প্রতিযোগিতা?", eg: "20 May, Sylhet" }, { q: "কী কী জানতে চাও?", eg: "topic, fee, time, food" }, { q: "কবের মধ্যে উত্তর চাও?", eg: "by 10 May" }],
      openers: ["I am writing to register our team for ___.", "On behalf of the debating club of ___, I would like to ___.", "We were glad to learn about ___."],
      phrases: ["I am writing to register", "we would like to know", "please let us know", "I have attached", "we look forward to"],
      vocab: [["register", "নাম লেখানো"], ["organiser", "আয়োজক"], ["participant", "অংশগ্রহণকারী"], ["motion", "বিতর্কের বিষয়"], ["confirm", "নিশ্চিত করা"]],
    }),
    pass: [`
To: organiser@surmadebate.example
Subject: Registration of our debate team

Dear Sir,

I am the captain of the debating club of Surma College. We want to join your debate competition on 20 May.

There are three speakers in our team. They are Arko Das, Nusrat Jahan and Rehan Ali. Our English teacher, Mrs Dilara Begum, will come with us. We have joined two competitions before this.

We need some information. What is the topic of the debate? How much is the fee? When should we come? Please write to us soon. Thank you.

Best regards,
Arko Das
Surma College`, "দলের নাম ও তিনটি প্রশ্ন আছে।", "ছোট ছোট প্রশ্ন পরপর, একটু রুক্ষ শোনায়।"],
    good: [`
To: organiser@surmadebate.example
Subject: Registration of the Surma College debate team

Dear Sir or Madam,

I am writing to register our team for the inter-college debate competition that will be held in Sylhet on 20 May 2027.

Our speakers are Arko Das, Nusrat Jahan and Rehan Ali, all of class twelve. Mrs Dilara Begum, a teacher of English, will be with the team.

We would like to know the motion of the first round and the registration fee. Could you also tell us when the teams should arrive? Please let us know by 10 May so that we can prepare ourselves well.

Best regards,
Arko Das
Captain, Debating Club
Surma College`, "কোন প্রতিযোগিতা, কবে, কারা: প্রথম দুই paragraph-এই স্পষ্ট।", "উত্তরের তারিখ বলেছে, কারণসহ।"],
    top: [`
To: organiser@surmadebate.example
Subject: Team registration: Surma College, debate competition of 20 May

Dear Sir or Madam,

We were glad to learn about the inter-college debate competition to be held in Sylhet on 20 May 2027, and we would like to take part in it.

Our team has three speakers, Arko Das, Nusrat Jahan and Rehan Ali, and will be accompanied by Mrs Dilara Begum, teacher of English. I have attached the signed form from our Principal.

Before we confirm our tickets, three pieces of information are needed: the motion of the first round, the registration fee, and the time by which the teams must report. Could you also tell us whether lunch will be provided?

We would be thankful for a reply by 10 May. We look forward to meeting the other teams and to a lively debate.

Best regards,
Arko Das
Captain, Debating Club
Surma College`, "কোন কোন তথ্য চাই, গুনে বলেছে: উত্তর দেওয়া সহজ।", "look forward to-র পরে meeting: verb + ing ঠিক।", "প্রতিটি paragraph-এ একটি কাজ: আগ্রহ, দল, প্রশ্ন, বিদায়।"],
  },
  {
    title: "Computers for the ICT lab",
    paper: paper("letter", {
      ask: "Suppose you are Sabrina, a student of Karatoa College. The computers of your ICT lab are old and few. Write an application to the Principal for increasing the facilities of the lab.",
      ideas: [{ q: "এখন কয়টি কম্পিউটার চলে?", eg: "six, for a hundred and twenty students" }, { q: "এতে কী ক্ষতি?", eg: "nobody can practise for the practical exam" }, { q: "আর কী নেই?", eg: "internet, a projector" }, { q: "কী কী চাও?", eg: "ten computers, internet, two extra hours" }],
      openers: ["I would like to draw your attention to the condition of ___.", "On behalf of the students of class twelve, I am writing to request ___.", "Our ICT lab was set up ___ years ago, and since then ___."],
      phrases: [...ASKING, "out of order"],
      vocab: [["facility", "সুবিধা"], ["out of order", "নষ্ট"], ["practical", "ব্যবহারিক"], ["repair", "মেরামত করা"], ["up to date", "হালনাগাদ"]],
    }),
    pass: [`
2 February 2027

The Principal
Karatoa College
Bogura

Subject: Application for computers in the ICT lab

Madam,
I am a student of class twelve of your college. I want to inform you about the condition of our ICT lab.

There are only ten computers in the lab. Four of them are out of order. We are one hundred and twenty students, so we cannot practise well. There is no internet in the lab. Our practical examination will begin after three months, and we are very worried.

So I request you to buy some new computers and give us internet. Then we can do better in the examination.

Yours faithfully,
Sabrina
Class XII`, "সংখ্যা দিয়ে সমস্যা বোঝানো হয়েছে।", "শেষের চাওয়াটি মোটা দাগের: কয়টি, কখন, তা নেই।"],
    good: [`
2 February 2027

The Principal
Karatoa College
Bogura

Subject: Application for improving the ICT lab

Madam,
On behalf of the students of class twelve, I would like to draw your attention to the condition of our ICT lab.

Only six of the ten computers are working now, while there are one hundred and twenty of us. Three or four students have to share one machine, and many return without touching the keyboard. Besides, the lab has no internet connection, so we cannot see what we read about in the book.

We would be grateful if you would repair the old machines, buy five new ones and arrange an internet connection before our practical examination in May.

Yours faithfully,
Sabrina
Class XII
Karatoa College`, "সমস্যার ফল চোখে দেখা যায়: many return without touching the keyboard।", "তিনটি চাওয়া এক sentence-এ, সময়সহ।"],
    top: [`
2 February 2027

The Principal
Karatoa College
Bogura

Subject: Application for increasing the facilities of the ICT lab

Madam,
On behalf of the students of class twelve, I would like to draw your attention to our ICT lab, where one hundred and twenty students share six working computers.

The lab was set up nine years ago. Since then four machines have gone out of order, and no new one has been bought. In a class of forty minutes each of us gets hardly five minutes at the keyboard. We can write a program on paper, but few of us have ever run one.

May we request three steps before the practical examination in May? First, the broken machines may be repaired. Second, five new computers and an internet connection may be added. Finally, the lab may be kept open for an hour after class, and we ourselves will look after it.

We are sure that these steps would turn what we read into what we can do.

Yours faithfully,
Sabrina
On behalf of class XII
Karatoa College`, "প্রথম sentence-এই সবচেয়ে বড় সংখ্যাটি।", "First, Second, Finally: তিন ধাপের চাওয়া, শেষেরটিতে খরচ নেই।", "শেষ sentence-টি ছোট, কিন্তু কেন দরকার তা মনে গেঁথে দেয়।"],
  },
  {
    title: "A slow internet connection",
    paper: paper("email", {
      ask: "Suppose you are Imran. Your home internet connection has been very slow for two weeks. Write an e-mail of complaint to the customer service officer of the company.",
      ideas: [{ q: "কবে থেকে, কখন বেশি?", eg: "for two weeks, worst after 7 p.m." }, { q: "কী ক্ষতি হচ্ছে?", eg: "online classes stop again and again" }, { q: "আগে জানিয়েছ?", eg: "two phone calls, no one came" }, { q: "ঠিক কী চাও?", eg: "a technician in two days, or money back" }],
      openers: ["I am writing to complain about ___.", "I have been your customer since ___, but ___.", "For the last two weeks ___."],
      phrases: ["I am writing to complain about", "in spite of", "I would like you to", "otherwise", "I look forward to"],
      vocab: [["complaint", "অভিযোগ"], ["connection", "সংযোগ"], ["technician", "কারিগর"], ["refund", "টাকা ফেরত"], ["interrupt", "বাধা দেওয়া"]],
    }),
    pass: [`
To: service@jhornanet.example
Subject: Complaint about slow internet

Dear Sir,

I am a customer of your company. My customer number is 20815. My internet has been very slow for two weeks.

I am a student, and I have online classes in the evening. The class stops again and again because of the slow line. I called your office two times. They said that a man would come, but nobody came.

I pay my bill every month, so I want good service. Please send a technician to my house this week and solve the problem. Thank you.

Best regards,
Imran Hossain`, "গ্রাহক নম্বর, সমস্যা, আগের ফোন: দরকারি সব আছে।", "I want good service: ঠিক, তবে একটু কড়া।"],
    good: [`
To: service@jhornanet.example
Subject: Slow connection for two weeks (customer no. 20815)

Dear Sir or Madam,

I am writing to complain about my home internet connection, which has been very slow for the last two weeks.

The problem is worst between 7 and 11 p.m. As I attend online classes at that time, my studies are being badly interrupted. I phoned your office on 3 and 8 June. Both times I was told that a technician would visit, but no one has come yet.

I would like you to send someone by Thursday and check the line. Please let me know the time of the visit in advance.

Best regards,
Imran Hossain
House 12, Lake Road, Khulna`, "কখন সমস্যা, কবে ফোন করেছে: তারিখসহ।", "রাগ নয়, তথ্য: অভিযোগ এভাবেই জোর পায়।"],
    top: [`
To: service@jhornanet.example
Subject: Complaint: connection too slow since 28 May (customer no. 20815)

Dear Sir or Madam,

I am writing to complain about my home connection, which has been too slow to use since 28 May.

I pay for a speed of 20 Mbps, but every evening from 7 to 11 it falls below 2. My online classes freeze, and last Sunday I could not even submit an assignment in time. In spite of two phone calls, on 3 and 8 June, no technician has visited us. I have kept pictures of the speed tests and can send them if you need.

I would like you to do two things: send a technician by Thursday, and reduce this month's bill for the days without proper service. Otherwise I shall have to change my company, though I have been with you for three years.

I look forward to hearing from you soon.

Best regards,
Imran Hossain
House 12, Lake Road, Khulna`, "কত গতির কথা ছিল, কত পাচ্ছে: প্রমাণ দেওয়ার কথাও আছে।", "দুটি চাওয়া আলাদা করে বলা, তারপর ভদ্রভাবে শেষ কথা।", "In spite of + noun, look forward to hearing: গঠন দুটি ঠিক জায়গায়।"],
  },
  {
    title: "Observing 21 February",
    paper: paper("letter", {
      ask: "Suppose you are Lamia, secretary of the cultural club of your college. Write an application to the Principal seeking permission and help to observe International Mother Language Day.",
      ideas: [{ q: "কী কী হবে?", eg: "a procession, a wall magazine, songs, a short play" }, { q: "কোথায়, কখন?", eg: "in the hall, from 9 to 12" }, { q: "কী সাহায্য লাগবে?", eg: "the hall, a sound system, five thousand taka" }, { q: "কেন করা দরকার?", eg: "the younger students know little of 1952" }],
      openers: ["The students of our college would like to observe ___.", "On behalf of the cultural club, I am writing to seek your permission to ___.", "As the 21st of February is near, we ___."],
      phrases: ["on behalf of", "seek your permission to", "pay respect to", "we would be grateful if you would", "the necessary help"],
      vocab: [["observe", "পালন করা"], ["procession", "শোভাযাত্রা"], ["martyr", "শহিদ"], ["permission", "অনুমতি"], ["wall magazine", "দেয়ালপত্রিকা"]],
    }),
    pass: [`
25 January 2027

The Principal
Titas College
Brahmanbaria

Subject: Permission to observe Mother Language Day

Sir,
I am the secretary of the cultural club of your college. We want to observe International Mother Language Day on 21 February.

We will go to the Shaheed Minar in the morning with flowers. After that there will be a programme in the college hall. Some students will sing songs and recite poems. We will also make a wall magazine. We need the hall, a sound system and some money for the programme.

So I request you to give us permission and help us.

Yours faithfully,
Lamia
Secretary, Cultural Club`, "কী হবে আর কী লাগবে, দুটোই বলা।", "কেন করা দরকার তা নেই, will বারবার এসেছে।"],
    good: [`
25 January 2027

The Principal
Titas College
Brahmanbaria

Subject: Permission to observe International Mother Language Day

Sir,
On behalf of the cultural club, I am writing to seek your permission to observe International Mother Language Day on 21 February.

The programme will begin with a barefoot procession to the Shaheed Minar at seven in the morning. From nine to twelve there will be songs, poems and a short play in the college hall. The students of class eleven are also preparing a wall magazine on the history of 1952.

For this we need the hall, a sound system and about five thousand taka. We would be grateful if you would kindly give us permission and the necessary help.

Yours faithfully,
Lamia
Secretary, Cultural Club`, "সময় ধরে কর্মসূচি, অঙ্কসহ চাওয়া।", "seek your permission to: অনুমতি চাওয়ার ঠিক ভাষা।"],
    top: [`
25 January 2027

The Principal
Titas College
Brahmanbaria

Subject: Permission and help to observe International Mother Language Day

Sir,
The cultural club of our college would like to observe International Mother Language Day on 21 February, and I am writing to seek your permission and help.

Many of our younger students know the song of the day but not the story behind it. We have therefore planned a programme that will teach as well as touch. It will start at seven with a barefoot procession to the Shaheed Minar. From nine to twelve there will be a short play about the students of 1952, followed by songs and poems, two of them in the languages of our hill people.

May we use the college hall and the sound system that day? We also need about five thousand taka for the stage and the wall magazine. Half of it has already been raised by the members.

We hope that you will kindly permit us and honour the programme with your presence.

Yours faithfully,
Lamia
Secretary, Cultural Club
Titas College`, "কেন দরকার, এক sentence-এ মনে রাখার মতো: the song … but not the story।", "অর্ধেক টাকা নিজেরা তুলেছে, তাই চাওয়াটি যুক্তিসঙ্গত।", "শেষে আমন্ত্রণ: আবেদনটি সম্পূর্ণ হয়।"],
  },
  {
    title: "Lost certificates",
    paper: paper("letter", {
      ask: "Suppose you are Mahfuz. You have lost your SSC certificate on your way to the city. Write an application to the Officer-in-Charge of the local police station to record the loss.",
      ideas: [{ q: "কী কী হারিয়েছে?", eg: "SSC certificate, mark sheet, in a blue file" }, { q: "কখন, কোথায়?", eg: "on 6 June, on a CNG from the bus stand" }, { q: "কাগজ চেনার উপায়?", eg: "name, roll, year, board" }, { q: "কেন নথি দরকার?", eg: "to get a copy from the board" }],
      openers: ["I beg to inform you that I have lost ___.", "I am writing to report the loss of ___.", "On my way to ___, I lost ___."],
      phrases: ["I am writing to report the loss of", "on my way to", "in spite of searching everywhere", "I would request you to", "record the matter"],
      vocab: [["certificate", "সনদ"], ["General Diary", "সাধারণ ডায়েরি (জিডি)"], ["duplicate", "নকল কপি"], ["record", "নথিভুক্ত করা"], ["mark sheet", "নম্বরপত্র"]],
    }),
    pass: [`
7 June 2027

The Officer-in-Charge
Sadar Police Station
Jashore

Subject: Application for a General Diary

Sir,
I am Mahfuz Alam, a student of Kapotaksha College. I am writing to report the loss of my SSC certificate.

Yesterday at about ten in the morning I was going from the bus stand to my college by an auto-rickshaw. I had a blue file with me. The certificate and the mark sheet were in it. When I reached the college, I saw that the file was not with me. I searched for it, but I could not find it.

So I request you to record the matter in your General Diary.

Yours faithfully,
Mahfuz Alam
Phone: 01XXX-XXXXXX`, "কখন, কোথায়, কী: ঘটনাটি পরিষ্কার।", "সনদের রোল ও সাল নেই, অথচ সেটি দরকার।"],
    good: [`
7 June 2027

The Officer-in-Charge
Sadar Police Station
Jashore

Subject: Application for recording the loss of an SSC certificate

Sir,
I am writing to report the loss of my SSC certificate and mark sheet.

Yesterday, 6 June, at about 10 a.m. I took an auto-rickshaw from the bus stand to Kapotaksha College. The papers were in a blue plastic file. I left the file on the seat by mistake, and the driver had gone before I noticed it. In spite of searching everywhere, I have not found it.

The papers were in the name of Mahfuz Alam, roll 118204, of the year 2025. I would request you to record the matter in the General Diary so that I can apply to the board for duplicate copies.

Yours faithfully,
Mahfuz Alam
Kapotaksha College, Jashore`, "রোল, সাল, ফাইলের রং: খুঁজে পাওয়ার সব চিহ্ন আছে।", "কেন ডায়েরি দরকার, so that দিয়ে বলা।"],
    top: [`
7 June 2027

The Officer-in-Charge
Sadar Police Station
Jashore

Subject: Application for recording the loss of SSC certificate and mark sheet

Sir,
I am Mahfuz Alam, son of Shamsul Alam, of Ghope, Jashore. I would like to report the loss of my SSC certificate and mark sheet.

At about 10 a.m. yesterday, 6 June, I got into an auto-rickshaw at the bus stand and got down in front of Kapotaksha College. Only when the vehicle had left did I notice that my blue plastic file was still on its seat. I went back to the stand, asked the other drivers and waited there till evening, but nobody could tell me anything.

The certificate bears my name, the roll number 118204 and the year 2025. There was nothing else of value in the file.

I would request you to record the matter in the General Diary and give me a copy of it, as the board asks for one before issuing duplicates. If the file is found, please inform me at the address below.

Yours faithfully,
Mahfuz Alam
Ghope, Jashore`, "ঘটনা মিনিট ধরে সাজানো, আর খোঁজার চেষ্টাও বলা।", "Only when … did I notice: জোর দেওয়ার সুন্দর গঠন।", "পেলে কী করতে হবে, সেটিও লেখা।"],
  },
  {
    title: "A seat in the hostel",
    paper: paper("letter", {
      ask: "Suppose you are Priyanka, a first-year student of Dhansiri College. Your home is far from the college. Write an application to the Principal for a seat in the college hostel.",
      ideas: [{ q: "বাড়ি কত দূর?", eg: "thirty kilometres, two buses and a ferry" }, { q: "রোজ কত সময় যায়?", eg: "four hours" }, { q: "এতে কী ক্ষতি?", eg: "late for the first class, no time to read" }, { q: "পরিবারের অবস্থা?", eg: "father is a small farmer, cannot pay for a mess" }],
      openers: ["I am writing to request you to allot me ___.", "I would like to apply for ___.", "As my home is ___ from the college, ___."],
      phrases: ["I would like to apply for", "it takes me", "as a result", "I would be grateful if you would", "obey the rules"],
      vocab: [["allot", "বরাদ্দ দেওয়া"], ["residential", "আবাসিক"], ["distance", "দূরত্ব"], ["afford", "খরচ বহন করতে পারা"], ["guardian", "অভিভাবক"]],
    }),
    pass: [`
15 July 2027

The Principal
Dhansiri College
Jhalokathi

Subject: Application for a seat in the hostel

Sir,
I am a student of class eleven of your college. My class roll is 47. I need a seat in the college hostel.

My home is at Kathalia. It is thirty kilometres away from the college. I have to come by two buses and a ferry every day. It takes two hours to come and two hours to go back. I am often late for the first class. At night I feel tired, so I cannot read well.

My father is a farmer and he cannot rent a room for me. So I request you to give me a seat.

Yours faithfully,
Priyanka Rani
Class XI, Roll 47`, "দূরত্ব, সময় আর পরিবারের কথা: তিনটি কারণই আছে।", "give me a seat সোজা কথা, allot বললে ভালো।"],
    good: [`
15 July 2027

The Principal
Dhansiri College
Jhalokathi

Subject: Application for a seat in the college hostel

Sir,
I would like to apply for a seat in the girls' hostel of your college.

My village, Kathalia, is thirty kilometres away. I have to take two buses and a ferry, and it takes me four hours every day to come and go. As a result, I often miss the first class, and I am too tired to study at night. My father is a small farmer who cannot afford a room in the town.

I would be grateful if you would allot me a seat. I promise to obey all the rules of the hostel and to study regularly.

Yours faithfully,
Priyanka Rani
Class XI, Roll 47`, "কারণ থেকে ফল, As a result দিয়ে জোড়া।", "শেষে নিজের কথা দেওয়া আছে: নিয়ম মানবে, পড়বে।"],
    top: [`
15 July 2027

The Principal
Dhansiri College
Jhalokathi

Subject: Application for a seat in the girls' hostel

Sir,
I am a first-year student of the science group and would like to apply for a seat in the girls' hostel.

I leave my village, Kathalia, at six every morning. Two buses and a ferry bring me to the college at eight if the river is kind, and much later if it is not. I have already missed the first class nine times this month. When I return home after dark, there is little strength left for my books.

My father grows rice on a small piece of land. He can pay the hostel fee, but he cannot afford to rent a room for me in the town. My guardian's letter and my mark sheet are enclosed.

If you would kindly allot me a seat, I would be able to attend every class and use the library in the evening. I shall always obey the rules of the hostel.

Yours faithfully,
Priyanka Rani
Class XI (Science), Roll 47`, "রোজকার পথটি ছবির মতো: if the river is kind।", "ফি দিতে পারবে, ভাড়া পারবে না: সৎ ও নির্দিষ্ট।", "সিট পেলে কী বদলাবে, তা দেখানো হয়েছে; কাগজ জুড়ে দেওয়ার কথাও আছে।"],
  },
  {
    title: "Volunteering at a children's library",
    paper: paper("email", {
      ask: "Suppose you are Nafis. A children's library in your town needs volunteers for its summer reading camp. Write an e-mail to the librarian expressing your interest and telling her about yourself.",
      ideas: [{ q: "খবরটি কোথায় পেলে?", eg: "a notice on the library door" }, { q: "তুমি কে, কী পারো?", eg: "class XII, read stories to my cousins, can draw" }, { q: "কখন সময় দিতে পারবে?", eg: "Friday to Sunday, 3 to 6 p.m." }, { q: "কী জানতে চাও?", eg: "age of the children, any training" }],
      openers: ["I have seen your notice about ___ and would like to ___.", "I am writing to express my interest in ___.", "I would be happy to work as ___."],
      phrases: ["I am writing to express my interest in", "I am free on", "I have experience of", "I would be happy to", "please let me know"],
      vocab: [["volunteer", "স্বেচ্ছাসেবক"], ["experience", "অভিজ্ঞতা"], ["available", "হাতে সময় আছে এমন"], ["patience", "ধৈর্য"], ["interview", "সাক্ষাৎকার"]],
    }),
    pass: [`
To: librarian@projapoti.example
Subject: Volunteer for the reading camp

Dear Madam,

I saw a notice on the door of your library. You need volunteers for the summer reading camp. I want to work there.

I am a student of class twelve at Gomati College. I like children very much. I read stories to my little cousins every evening, and they enjoy them. I can also draw pictures. I am free from Friday to Sunday in the afternoon.

I do not want any money for this work. Please tell me when the camp will begin and what I have to do. Thank you.

Best regards,
Nafis Iqbal`, "কে, কী পারে, কখন পারবে: সবই আছে।", "I দিয়ে পরপর অনেক sentence, পড়তে একঘেয়ে।"],
    good: [`
To: librarian@projapoti.example
Subject: Volunteering at the summer reading camp

Dear Madam,

I am writing to express my interest in working as a volunteer at your summer reading camp. Your notice at the library door caught my eye yesterday.

At present I am in class twelve at Gomati College. Every evening I read stories to my three cousins and draw the characters for them, so I know how quickly children lose interest and how to win it back.

Until the end of July I am free from Friday to Sunday between 3 and 6 p.m. Please let me know how old the children are and whether there will be any training before the camp.

Best regards,
Nafis Iqbal
Gomati College, Cumilla`, "কাজটির সাথে নিজের অভিজ্ঞতা মিলিয়ে দেখিয়েছে।", "সময় স্পষ্ট, প্রশ্ন দুটি কাজের।"],
    top: [`
To: librarian@projapoti.example
Subject: Volunteer for the summer reading camp: Nafis Iqbal

Dear Madam,

Your notice about the summer reading camp reminded me of the afternoons I spent in your library as a child. I would be happy to come back to it, this time as a volunteer.

I am a student of class twelve at Gomati College. For two years I have been reading to my young cousins every evening. When a story is hard, I draw it; when they grow restless, we act it out. This has taught me patience as well as a great many voices for tigers and ghosts.

Until 31 July I am available from Friday to Sunday between three and six in the afternoon. Could you please tell me the age of the children and whether the volunteers will be trained first? I can come for an interview on any afternoon.

Thank you for keeping the library open for all of us.

Best regards,
Nafis Iqbal
Gomati College, Cumilla`, "শুরুতেই নিজের একটি স্মৃতি: ই-মেইলটি মনে থাকে।", "পারি না বলে করে দেখানো উদাহরণ: I draw it, we act it out।", "তবু সব তথ্য আছে: সময়, প্রশ্ন, দেখা করার দিন।"],
  },
]);
