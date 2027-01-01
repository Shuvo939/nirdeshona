import type { WriteTopic } from "@/lib/course-kit/write";

/* The writing studio, question 16: compositions (14 marks). Eight topics, three model answers each, all our own; no statistics are quoted, because none were checked. */
const words: [number, number] = [180, 300];
export const plan = (body: [string, string][]) => [{ part: "শিরোনাম", say: "প্রশ্নের বিষয়টিই" }, { part: "শুরু", say: "একটি ছবি, প্রশ্ন বা ছোট ঘটনা, তারপর মূল কথা" }, ...body.map(([part, say]) => ({ part, say })), { part: "শেষ", say: "In short / Therefore …: মূল কথা নতুন শব্দে, সামনে তাকিয়ে" }];

export const COMPOSITION_TOPICS: WriteTopic[] = [
  {
    id: "01", title: "The duties of a student", level: 1,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “The Duties of a Student”.",
      plan: plan([["পড়ার দায়িত্ব", "শুধু পরীক্ষার জন্য নয়, কেন"], ["শরীর ও পরিবার", "খেলা, ঘুম, বাবা-মাকে সাহায্য"], ["সমাজ", "একটি বা দুটি ছোট কাজ, উদাহরণ"]]),
      ideas: [{ q: "ছাত্রের প্রথম দায়িত্ব কী, কেন?", eg: "to study, because the mind is ready now" }, { q: "পরিবারের জন্য কী করতে পারো?", eg: "teach my younger brother, share the work" }, { q: "সমাজের জন্য একটি কাজ?", eg: "teach an old man to sign his name" }, { q: "কোন ছবি দিয়ে শুরু করবে?", eg: "a farmer sowing in the right season" }],
      openers: ["Student life is often compared to ___.", "A farmer who misses the season ___.", "What does a student owe to ___?"],
      phrases: ["the first and foremost duty", "seed time of life", "in addition to", "take care of", "for example", "on the whole"],
      vocab: [["duty", "দায়িত্ব"], ["obey", "মেনে চলা"], ["character", "চরিত্র"], ["discipline", "শৃঙ্খলা"], ["illiterate", "নিরক্ষর"]],
    },
    models: {
      pass: { text: `The Duties of a Student

Student life is the best time of our life. It is called the seed time because what we learn now will help us in future. So a student has many duties.

The first duty of a student is to study. He should read his lessons every day and go to college regularly. He should not waste his time by using the phone. If he studies only before the examination, he cannot learn well. Moreover, he should read good books and newspapers to know about the world.

A student should also take care of his health because a weak person cannot work hard. For example, he should play some games in the afternoon and sleep in time. He should obey his parents and teachers. When his mother is busy, he can help her in the house.

Besides, a student has some duties to the society. He can teach illiterate people in his village during the holidays. He can plant trees and clean the roads. When there is a flood, he can collect money for the victims. However, he should not neglect his study for these works.

In conclusion, the students of today will lead the country tomorrow. Therefore, they should do their duties honestly from now. Then their life will be successful and the nation will be happy.`, why: ["শুরু, তিনটি দিক, শেষ: কাঠামো ঠিক।", "should অনেকবার, আর উদাহরণগুলো সবার চেনা।"] },
      good: { text: `The Duties of a Student

A farmer who misses the season cannot blame the soil. Student life is the sowing season of a human life, and its duties are the seeds. Those who do them in time seldom regret it later.

The first and foremost duty of a student is to learn. Learning, however, is more than passing an examination. A good student asks why a rule works, because an answer that is understood stays with him, whereas a memorised one leaves after the test. He also reads outside the syllabus. For example, a newspaper will teach him geography, grammar and patience at the same time.

He owes something to his body and his family as well. An hour in the field keeps the mind fresh, and a fixed time for sleep does more than a cup of tea at midnight. At home, he can teach his younger sister or carry the shopping. Such work costs little, but it tells his parents that their labour has been noticed.

Finally, a student belongs to a society that paid for his school. He may spend a few evenings teaching his neighbours to write their names, or join others in cleaning a blocked canal. In addition, he can simply refuse to cheat, which is perhaps the hardest service of all.

In short, books make a student learned, but duties make him useful. If he learns to carry small ones today, he will not be afraid of large ones tomorrow.`, why: ["বীজ বোনার ছবিটি শুরুতেই লেখাকে একটি সুর দেয়।", "“refuse to cheat” আলাদা একটি ভাবনা।", "একজন সত্যিকারের মানুষের গল্প থাকলে আরও ভালো হতো।"] },
      top: { text: `The Duties of a Student

Every evening, in the house next to ours, a boy of sixteen lights a lamp and teaches his grandfather the alphabet. Nobody has told him to do it. When I think of the duties of a student, I think of that lamp, because it holds all of them together.

First of all, the boy can teach only because he has learnt. To study is therefore the root of every other duty. It does not mean counting pages before an examination. It means staying with a hard question until it opens. A student who copies an answer has finished his work, but he has not done it.

Secondly, he comes to the lamp with a fresh mind. He plays in the afternoon, sleeps on time and keeps his phone in another room while he reads. Discipline of this kind looks small, yet it decides the shape of a life. Our habits at sixteen are usually our habits at sixty.

Then there is the grandfather himself. A student eats food that others have grown and sits in a school that others have built. As a result, he is in debt long before he earns anything. He can pay a little of it every day by carrying water for his mother or by standing beside a classmate who is laughed at. Helping one old man to read the name of his own village is another payment.

Some people say that such work steals time from study. I believe the opposite, for we never understand a lesson so well as when we explain it to somebody.

In short, a student’s duty is to receive light and to pass it on. Last week the old man signed his name for the first time. The boy’s hands were shaking more than his.`, why: ["একটি সত্যিকারের ছবি দিয়ে শুরু, শেষেও সেই ছবি।", "প্রতিটি দায়িত্ব ওই ছবির সঙ্গেই বাঁধা, তাই তালিকা মনে হয় না।", "বিপরীত মতটিও এনেছে এবং উত্তর দিয়েছে।"] },
    },
  },
  {
    id: "02", title: "Climate change and Bangladesh", level: 3,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “Climate Change and Bangladesh”.",
      plan: plan([["কেন হচ্ছে", "ধোঁয়া, বন কাটা, সহজ ভাষায়"], ["বাংলাদেশে কী হচ্ছে", "লবণ পানি, নদীভাঙন, ঋতু বদল"], ["কী করা যায়", "দেশে কী, পৃথিবী কী"]]),
      ideas: [{ q: "তোমার এলাকায় কোন বদল দেখেছ?", eg: "the rain comes late, the summer is longer" }, { q: "উপকূলে কী হচ্ছে?", eg: "salt water in the fields and ponds" }, { q: "দোষ কার বেশি?", eg: "rich countries burn more fuel" }, { q: "আমরা কী করছি, আর কী করতে পারি?", eg: "shelters, salt-tolerant rice, trees on the coast" }],
      openers: ["The farmers of our village no longer trust ___.", "Climate change is not ___ for us; it is ___.", "Bangladesh has done little to ___, yet ___."],
      phrases: ["global warming", "rising sea level", "low-lying country", "natural disasters", "cut down on", "adapt to"],
      vocab: [["emission", "নির্গমন"], ["cyclone", "ঘূর্ণিঝড়"], ["embankment", "বেড়িবাঁধ"], ["salinity", "লবণাক্ততা"], ["renewable", "নবায়নযোগ্য"]],
    },
    models: {
      pass: { text: `Climate Change and Bangladesh

Climate change means the change of weather of the world for a long time. It is now a great problem for all countries. Bangladesh is one of the countries that suffer most because it is a low land beside the sea.

There are many causes of climate change. Mills, factories and cars produce smoke. This smoke keeps the heat of the sun near the earth, so the world becomes hotter. People also cut down trees, and as a result the harmful gas increases. The rich countries are mainly responsible for this.

The effects can be seen in our country. The ice of the mountains is melting and the sea is rising. Therefore, salt water enters the fields of the coast and farmers cannot grow rice. Cyclones and floods come more often than before. Many poor people lose their houses and go to the cities. The seasons are also changing. For example, the rain does not come in time.

We should do something to face this problem. First of all, we have to plant more trees, especially near the sea. We should use solar power in place of coal. The government has built many cyclone shelters and embankments. Moreover, the rich countries should help us with money because they have done more harm.

In conclusion, climate change is a danger for our future. If all the nations work together, the world can be saved from it.`, why: ["কারণ, ফল, সমাধান: তিনটিই আছে ও ঠিক ক্রমে।", "নিজের দেখা কিছু নেই, তাই যেকোনো বইয়ের মতো শোনায়।"] },
      good: { text: `Climate Change and Bangladesh

The farmers of our village no longer trust the calendar. The rains that once came in Asharh now arrive late and leave in a hurry. Climate change may sound like a subject for scientists, but in Bangladesh it has already entered the kitchen.

The cause is well known. When coal, oil and gas are burnt, they leave a blanket of gas around the earth, and the heat cannot escape. Forests, which used to clean the air, are being cleared at the same time. Bangladesh has added very little to this blanket, yet it feels the heat among the first.

Our land is flat and low, so even a small rise of the sea matters. In the south, salt water creeps into ponds and paddy fields. Women walk for hours to bring drinking water, while their husbands leave for the brick fields of distant towns. Rivers break their banks more suddenly, and cyclones gather strength over a warmer bay. As a result, a family may lose in one night what it built in twenty years.

However, we are not only victims. Early warnings and shelters now save many lives, and scientists have developed rice that can stand some salt. We should add to this a belt of trees along the coast, solar pumps and stronger embankments. In addition, the countries that burnt the most must share the cost.

In short, we cannot move our country to a higher place. Therefore we must learn to live with the water, and ask the world to stop raising it.`, why: ["“entered the kitchen”: বড় বিষয়কে ঘরের করে তোলা।", "ভুক্তভোগী থেকে সমাধানকারী: লেখার মোড় আছে।", "উপকূলের একজন মানুষের কথা থাকলে আরও ছুঁয়ে যেত।"] },
      top: { text: `Climate Change and Bangladesh

My aunt lives in a village near the southern coast, and she keeps a mark on her wall. It shows how high the water stood after the storm in which she lost her cows. The next year she had to draw a second mark, a hand above the first. For her, climate change is not a theory. It is a line that climbs.

Far from her village, chimneys and engines send gas into the air every hour of the day. The gas holds the heat of the sun, just as a closed window holds the heat of a room. Because the earth grows warmer, ice melts, the sea swells and the seasons lose their way. Countries that have never heard the name of her village have helped to raise the water in it.

The damage does not end when a storm is over. Salt stays in the soil, so the rice turns yellow before it ripens. Ponds become useless, and girls miss school because someone must fetch sweet water. One by one, families fold their lives into a few sacks and take a launch to Dhaka. In this way a change in the sky becomes a crowd in the city.

Yet the same coast has something to teach the world. Volunteers with hand-held loudspeakers now empty a whole village before a cyclone arrives. Farmers grow vegetables on floating beds, and some have moved from rice to crops that bear salt. These answers are cheap, clever and our own. They need more support, and they also need time, which only the large polluters can give by burning less.

In conclusion, Bangladesh asks for no pity. It asks for fairness, and it offers its experience in return. My aunt has planted a row of keora trees beyond the embankment. She says that she wants her wall to have no third mark.`, why: ["দেয়ালের দাগটি পুরো বিষয়ের প্রতীক, শেষে আবার ফেরে।", "ফলের শিকল: আকাশ থেকে মাটি, মাটি থেকে শহর।", "“asks for no pity. It asks for fairness”: পরিষ্কার একটি অবস্থান।"] },
    },
  },
  {
    id: "03", title: "Technology in education", level: 2,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “The Role of Technology in Education”.",
      plan: plan([["কী দিয়েছে", "দূরের শিক্ষক, বারবার দেখা, নিজের গতিতে"], ["কোথায় সমস্যা", "মনোযোগ, খরচ, নকল"], ["কীভাবে ব্যবহার করব", "শিক্ষক আর যন্ত্র, কার কী কাজ"]]),
      ideas: [{ q: "প্রযুক্তি তোমাকে কী শিখতে সাহায্য করেছে?", eg: "a video of the human heart" }, { q: "গ্রামের ছাত্রের কী লাভ?", eg: "hears the same teacher as a city student" }, { q: "কী ক্ষতি দেখেছ?", eg: "opened the phone to study, watched games" }, { q: "শিক্ষকের কাজ কি ফুরিয়ে গেছে?", eg: "no, a machine cannot see a sad face" }],
      openers: ["Twenty years ago, a student who missed a class ___.", "A phone can be a library or ___.", "Technology has changed ___, but it has not changed ___."],
      phrases: ["at one’s own pace", "with the help of", "a click away", "on the other hand", "the digital divide", "make proper use of"],
      vocab: [["access", "ব্যবহারের সুযোগ"], ["distract", "মনোযোগ সরানো"], ["device", "যন্ত্র"], ["interactive", "পারস্পরিক সাড়া দেয় এমন"], ["reliable", "নির্ভরযোগ্য"]],
    },
    models: {
      pass: { text: `The Role of Technology in Education

We live in an age of science. Technology is now used in every field of our life, and education is one of them. It has made learning easy and interesting.

There are many advantages of technology in education. A student can find any information on the internet within a minute. He can watch the videos of good teachers from home. For example, if he does not understand a chapter of physics, he can watch a lesson again and again. In many colleges, teachers use a projector, so the students can see pictures and enjoy the class. Moreover, books can be read on a phone without buying them.

On the other hand, technology has some disadvantages. Many students use the phone for games and social media, and as a result their results become bad. Some of them copy their homework from the internet. Too much use of the screen is also harmful to our eyes. Besides, poor students cannot buy a laptop or pay for the internet.

We should use technology in the right way. Parents and teachers should guide the young learners. The government should give a good internet connection to the villages. Students should fix a time for the screen and another time for books.

To sum up, technology is a good friend of education if we use it properly. However, it can never take the place of a good teacher.`, why: ["ভালো-মন্দ দুই দিক, তারপর করণীয়।", "উদাহরণ একটি, বাকিটা সাধারণ কথা।"] },
      good: { text: `The Role of Technology in Education

Twenty years ago, a student who missed a class lost it for ever. Today the same lesson may be waiting in his pocket. Technology has opened the door of the classroom, although not everybody has walked through it yet.

Its greatest gift is access. With the help of a cheap phone, a girl in a haor village can listen to the teacher who once taught only in the capital. She can stop him, go back and learn at her own pace. Difficult ideas have become visible, too. A moving picture of the heart explains in one minute what three pages could not. In addition, simple software can correct a hundred sums while the teacher sits with the two students who are lost.

However, the same phone can also steal an evening. Between a lesson and a game there is only the movement of a thumb. Some students copy answers and believe that they have learnt them. There is another danger as well: where electricity and data are costly, those who are behind may fall further behind.

Therefore, technology needs rules, just as fire does. A fixed hour, a clear purpose and a phone left outside the bedroom are enough for most of us. Schools, for their part, should share devices, train teachers and keep the library alive.

In short, a machine can carry knowledge, but it cannot care whether we understand it. The best classroom of the future will still have a teacher in it, only with better tools in her hands.`, why: ["“only the movement of a thumb”: ছোট, সত্যি, মনে থাকে।", "প্রযুক্তিকে আগুনের সঙ্গে তুলনা: নিয়ম কেন লাগে বোঝা যায়।", "নিজের অভিজ্ঞতার একটি ঘটনা থাকলে আরও আপন হতো।"] },
      top: { text: `The Role of Technology in Education

Last winter the only mathematics teacher of my cousin’s school fell ill. For five weeks a tablet stood on his table, and forty students learnt geometry from a woman they had never met. They passed. Yet on the day the old man returned, they stood up and clapped. Those two facts together say almost everything about technology in education.

The tablet did what no notice from the office could have done. It brought a good lesson to a place that had none. It repeated a proof as often as anyone wished, without sighing. Because it was never in a hurry, the slow students were not ashamed. In thousands of villages where trained teachers do not stay, this is not a luxury but a rescue.

However, my cousin noticed something else. When she laughed at a joke, the screen went on talking. When a boy in the corner began to copy, nobody lifted an eyebrow. A device answers the question we ask, whereas a teacher often answers the one we are afraid to ask. Besides, the tablet had come from a kind uncle abroad. The next school had no such uncle, and so it had five weeks of silence.

What, then, should we do? First of all, we should send technology where it is most needed and not where it looks best. Secondly, we should teach students how to use it: how to check a source, how to close a window, how to be alone with a page. Above all, we should spend on teachers at least as much as we spend on machines, since a tool is only as good as the hand that holds it.

In conclusion, technology can take the lesson to every child, but someone must still take the child to the lesson. Forty students clapped because they knew the difference.`, why: ["সত্যিকারের ঘটনার মতো শুরু, আর দুটি তথ্যেই মূল কথা।", "প্রতিটি paragraph আগেরটির উত্তর বা প্রশ্ন।", "শেষ sentence-এ হাততালির মানে নতুন করে বোঝা যায়।"] },
    },
  },
  {
    id: "04", title: "Women’s education", level: 2,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “The Importance of Women’s Education”.",
      plan: plan([["পরিবারে কী বদলায়", "মা, স্বাস্থ্য, সন্তানের পড়া"], ["দেশে কী বদলায়", "কাজ, আয়, সিদ্ধান্ত"], ["কী বাধা, কী করা যায়", "অল্প বয়সে বিয়ে, পথের নিরাপত্তা, বৃত্তি"]]),
      ideas: [{ q: "একজন শিক্ষিত মা কী বদলান?", eg: "reads the medicine label, checks homework" }, { q: "মেয়েরা কেন স্কুল ছাড়ে?", eg: "early marriage, unsafe road, no toilet" }, { q: "তোমার চেনা কেউ?", eg: "a cousin who became a nurse" }, { q: "একটি বাস্তব সমাধান?", eg: "bicycles, a female teacher in each school" }],
      openers: ["When a girl leaves school, ___.", "A bird cannot fly with ___.", "My grandmother could count ___, but ___."],
      phrases: ["half of the population", "stand on her own feet", "early marriage", "decision-making", "side by side with", "drop out of school"],
      vocab: [["empower", "ক্ষমতায়ন করা"], ["equal", "সমান"], ["obstacle", "বাধা"], ["stipend", "উপবৃত্তি"], ["contribute", "অবদান রাখা"]],
    },
    models: {
      pass: { text: `The Importance of Women’s Education

Education is the right of every human being. Half of the population of our country are women. If they remain uneducated, the country cannot develop. So women’s education is very important.

First of all, an educated mother can bring up her children well. She knows about health, food and cleanliness. When the children are sick, she can take the right step. She can also teach them at home. Therefore, it is said that an educated mother makes an educated nation.

Besides, an educated woman can earn money and stand on her own feet. Now women are working as teachers, doctors, police officers and pilots. For example, many women of our country work in banks and offices side by side with men. As a result, their families live better. An educated woman can also protect herself from injustice.

However, there are some problems in the way of women’s education. Many girls are married at an early age. Some parents are poor and they think that a girl does not need higher education. In some places the road to school is not safe.

The government gives stipends and free books to the girls. It is a good step, but it is not enough. Parents must change their thinking and society must give safety to the girls.

To conclude, a bird cannot fly with one wing. In the same way, a nation cannot go forward if its women are kept behind.`, why: ["পরিবার, কাজ, বাধা, করণীয়: সম্পূর্ণ।", "“bird with one wing” খুব চেনা উপমা, নিজের কিছু হলে ভালো।"] },
      good: { text: `The Importance of Women’s Education

My grandmother could count a hundred eggs without a mistake, but she could not read the price written on the basket. The trader could, and so she always sold them cheap. That is what a lack of education costs a woman: not only knowledge, but a fair price for her own work.

When a woman is educated, the change begins at home. She reads the label before she gives medicine to a child, and she sits beside him when he does his sums. Because she knows the value of school, she rarely lets a daughter leave it. One educated mother, therefore, is worth several health camps.

The change soon crosses the doorstep. A woman who earns has a voice in the family, and she spends most of her income on food and schooling. In offices, hospitals and garment factories, women already carry a large share of the nation’s work. With better education, they could also carry more of its decisions.

However, many girls still stop halfway. Some are married before they finish school, while others are kept at home because the road is unsafe. Poverty adds to it, for a family with one bicycle usually gives it to the son.

These obstacles are not mountains. Stipends, safe transport and more female teachers have already kept many girls in class. In addition, fathers must be a part of the talk, since the decision is often theirs.

In short, teaching a girl to read does not take anything from anybody. It simply gives the basket of eggs its true price.`, why: ["দাদির ডিমের ঘটনায় বিষয়টি হাতে ধরা যায়।", "শেষে একই ঝুড়ি ফিরে এসেছে।", "বিপরীত মতটির উত্তর থাকলে আরও জোর পেত।"] },
      top: { text: `The Importance of Women’s Education

There were eleven girls in my mother’s class when she was twelve. There were three when she was sixteen. Nobody had failed. They had been married, or needed at home, or simply told that eight years of school were enough. My mother still says their names, as people do of those who left on a long journey.

What was lost with those eight girls? First of all, eight people lost the chance to discover what they were good at. One of them could solve any riddle, and another drew maps from memory. We speak so often of what an educated woman can do for her family that we forget the simplest reason of all: she has a mind, and it is hers.

Their families lost something as well. A mother who can read a prescription, a bank form or a newspaper stands between her children and a good deal of harm. Moreover, she passes the habit on. Of the three who stayed, all have daughters in college.

The country, in its turn, lost workers, voters and leaders. We are proud of the women who fly aeroplanes and win matches, but we should also ask how many more there might have been. A nation that trains half of its people is like a boat rowed on one side; it moves, but it moves in a circle.

Fortunately, much has changed since then. Stipends, free books and women teachers have filled the benches again. However, a full bench at twelve is not enough. The test is how many are still there at eighteen. For that we need safer roads, stricter action against child marriage, and fathers who boast of their daughters’ results as loudly as of their sons’.

In conclusion, women’s education is not a favour to women. It is a debt, and it is long overdue. My mother keeps an old photograph of eleven girls. I hope my daughter’s will show the same eleven, all grown up.`, why: ["সংখ্যা দুটিই (এগারো, তিন) পুরো সমস্যা বলে দেয়।", "“she has a mind, and it is hers”: চেনা যুক্তির বাইরে গিয়ে মূল কথাটি।", "নৌকার উপমা নতুন, আর ছবিটি শেষে আশা হয়ে ফেরে।"] },
    },
  },
  {
    id: "05", title: "Tourism in Bangladesh", level: 2,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “Tourism in Bangladesh: Prospects and Problems”.",
      plan: plan([["কী আছে", "সমুদ্র, বন, চা-বাগান, পুরোনো ইমারত"], ["কী লাভ", "কাজ, আয়, নিজের দেশ চেনা"], ["সমস্যা ও সমাধান", "রাস্তা, আবর্জনা, দাম, নিরাপত্তা"]]),
      ideas: [{ q: "তুমি কোথায় গিয়েছ, কী দেখেছ?", eg: "Cox's Bazar at sunrise, plastic at noon" }, { q: "স্থানীয় মানুষের কী লাভ?", eg: "boatmen, food sellers, craft makers" }, { q: "কোন সমস্যা চোখে পড়েছে?", eg: "high price in holidays, dirty beach" }, { q: "একটি সমাধান?", eg: "fixed price list, bins, local guides" }],
      openers: ["Few countries of this size can offer ___.", "At sunrise, ___ belongs to ___.", "A visitor to Bangladesh can ___ in the morning and ___ in the evening."],
      phrases: ["natural beauty", "the longest sea beach", "source of income", "places of interest", "take proper measures", "local people"],
      vocab: [["prospect", "সম্ভাবনা"], ["attraction", "আকর্ষণ"], ["heritage", "ঐতিহ্য"], ["accommodation", "থাকার ব্যবস্থা"], ["preserve", "সংরক্ষণ করা"]],
    },
    models: {
      pass: { text: `Tourism in Bangladesh: Prospects and Problems

Bangladesh is a land of natural beauty. It has rivers, hills, forests and a long sea beach. So it has a great prospect of tourism.

There are many places of interest in our country. Cox’s Bazar has the longest sea beach in the world. The Sundarbans is the home of the Royal Bengal Tiger. In Sylhet there are green tea gardens, and in the hill districts there are lakes and waterfalls. Besides, we have old places like Mahasthangarh and Paharpur. People can learn our history from them.

Tourism is good for our country in many ways. It is a source of income. When tourists come, they need hotels, food and transport, so many people get jobs. For example, boatmen and shopkeepers earn money from them. Moreover, we can show our culture to the world.

However, this sector has some problems. The roads to many places are not good. Hotels take a high price during the holidays. Many visitors throw plastic and paper on the beach. Some tourists do not feel safe at night.

We should take proper measures to solve these problems. The government should build good roads and keep tourist police everywhere. Visitors should not make the places dirty. We should also give more information on the internet.

In conclusion, tourism can change the economy of our country. Therefore, all of us should work together to develop it.`, why: ["সম্ভাবনা, লাভ, সমস্যা, সমাধান: শিরোনামের দুটি অংশই আছে।", "জায়গার নামের তালিকা আছে, কোনো একটির ছবি নেই।"] },
      good: { text: `Tourism in Bangladesh: Prospects and Problems

A visitor to Bangladesh can watch the sun rise out of the sea and, a day later, drink tea among green hills in the rain. Few countries of this size can offer so much within a night’s journey. Yet most of the world, and many of us, hardly know it.

Our attractions are of every kind. There is the long beach of Cox’s Bazar, the mangrove forest of the Sundarbans and the wide water of the haors. For those who love history, the ruins at Paharpur are older than many famous cities. In addition, we have something that no brochure can print: strangers here still invite a traveller to lunch.

Tourism spreads money better than most trades. When a family visits an island, the boatman, the cook, the fisherman and the girl who sells shells all earn something. It also gives people a reason to protect what they have, because nobody pays to see a dead river.

However, we often spoil the feast ourselves. Prices double in the holidays, buses are late, and by evening the beach is covered with packets. Women who travel alone still feel uneasy. As a result, many visitors do not come a second time.

The remedy is not only to build large hotels. Clean toilets, honest price lists, trained local guides and strict rules about waste would do more. Besides, each of us could begin by carrying our own rubbish home.

In short, nature has already done its part. Therefore, what remains is to become good hosts, first to one another and then to the world.`, why: ["প্রথম sentence-এ দুটি জায়গা, চোখের সামনে।", "“nobody pays to see a dead river”: অর্থনীতি আর পরিবেশ এক সুতোয়।", "একটি জায়গায় নিজে গিয়ে দেখা ঘটনা থাকলে আরও ভালো।"] },
      top: { text: `Tourism in Bangladesh: Prospects and Problems

At six in the morning the beach of Cox’s Bazar belongs to the crabs. They draw thousands of tiny patterns on the wet sand, and the sea wipes them away without hurry. By noon the patterns are of another kind: paper cups, plastic spoons, a single blue sandal. I saw both on the same day, and I have never found a better picture of tourism in our country.

The morning shows what we have. From the mangroves of the Sundarbans to the tea slopes of Sylhet, Bangladesh offers a great deal to anyone with a little time. There are the old bricks of Paharpur, and there is a boat asleep on a haor. Moreover, its people are curious and generous, which is why travellers remember our villages longer than our hotels.

It could also feed many of us. A single busload of visitors gives work to drivers, cooks, weavers and storytellers. Unlike a factory, a waterfall needs no raw material. It asks only to be left as it is.

The noon shows what we do with it. Holiday prices rise without shame, roads end before the beauty begins, and loudspeakers follow us into the forest. Because no one feels like the owner, no one feels guilty either. However, the visitors are not the only ones to blame. Hotels pour waste into the same sea that fills their rooms.

What should be done is neither secret nor costly. First of all, let local people share the income, for a boatman who earns from a clean river will guard it better than any signboard. Secondly, limit the crowd in places that cannot bear it. Finally, let schools take children to see their own country before they dream of others.

In conclusion, we do not need to make Bangladesh beautiful. We need to stop being careless with it, so that the crabs may still have a clean page to write on.`, why: ["সকাল আর দুপুর: শিরোনামের prospects আর problems দুটি ছবিতে।", "পুরো composition ওই দুই ছবি ধরে সাজানো।", "শেষের “clean page” শুরুতে ফিরিয়ে নিয়ে যায়।"] },
    },
  },
  {
    id: "06", title: "Games and sports", level: 1,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “The Importance of Games and Sports”.",
      plan: plan([["শরীর ও মন", "কী বদলায়, উদাহরণ"], ["চরিত্র", "হারতে শেখা, দলে খেলা"], ["এখনকার সমস্যা", "মাঠ নেই, পর্দা, কী করা যায়"]]),
      ideas: [{ q: "খেলে তুমি কী শিখেছ?", eg: "to lose without anger" }, { q: "শরীরের কী লাভ?", eg: "sleep, appetite, strength" }, { q: "এখন বাচ্চারা কম খেলে কেন?", eg: "no field, coaching, phone" }, { q: "একটি খেলার মুহূর্ত মনে আছে?", eg: "we lost by one goal in the rain" }],
      openers: ["All work and no play ___.", "We lost the match, but ___.", "There was once a field ___."],
      phrases: ["physical exercise", "team spirit", "obey the rules", "a sound mind in a sound body", "win or lose", "waste of time"],
      vocab: [["opponent", "প্রতিপক্ষ"], ["referee", "রেফারি"], ["stamina", "দম, শক্তি"], ["cooperate", "সহযোগিতা করা"], ["refresh", "সতেজ করা"]],
    },
    models: {
      pass: { text: `The Importance of Games and Sports

Games and sports are a necessary part of our life. We cannot work or study all the time. We need some play to refresh our body and mind.

First of all, games keep our body fit. When we run or swim, our blood moves well and our muscles become strong. A person who plays regularly does not fall ill easily. There is a proverb that a sound mind lives in a sound body. So a student who plays in the afternoon can study better at night.

Games also teach us many good things. In a football match we have to obey the referee and follow the rules. As a result, we learn discipline. We learn to work with others because one man cannot win a match alone. Moreover, we learn to accept defeat with a smile. For example, the captain of the losing team shakes hands with the winner.

Besides, good players bring honour to the country. When our cricket team wins a match, all the people become happy together. Some people also earn their living by playing.

However, too much play is not good. Some students play the whole day and neglect their lessons. Others only play on the phone, but it does not help the body. We should keep a fixed time for games.

To sum up, games and sports make our life healthy and happy. Therefore, every school should have a playground, and every student should use it.`, why: ["শরীর, চরিত্র, দেশ, সতর্কতা: চারটি দিক।", "উদাহরণ ছোট, নিজের কোনো ম্যাচ নেই।"] },
      good: { text: `The Importance of Games and Sports

We lost the match by one goal, in the rain, on a field that had turned into soup. Yet we walked home singing. I have forgotten most of what I studied that week, but not what that afternoon taught me.

The first gain from games is easy to see. A child who runs until he is out of breath eats well, sleeps deeply and seldom visits a doctor. His mind gains as well. After an hour in the open air, a problem that looked impossible at four o’clock often solves itself at seven.

The second gain is harder to measure. On a field we learn to obey a whistle even when we think it is wrong. We learn to pass the ball to somebody who stands in a better place, although we would love to score ourselves. In addition, we learn to lose. No textbook has a chapter on it, but life sets that question every year.

However, the fields themselves are disappearing. Shops and houses have eaten many of them, while coaching and phones have eaten the afternoons. Children now move their thumbs more than their legs. As a result, some of them grow tired without having done anything.

Therefore, every school should guard its playground as carefully as its library, and each class should have a game in its routine. Parents, too, might ask “Did you play today?” as often as they ask about marks.

In short, games are not a break from education. They are the part of it that is written in mud and remembered longest.`, why: ["হারার গল্প দিয়ে শুরু, জেতার নয়: আলাদা।", "“harder to measure” দিয়ে দ্বিতীয় দিকে সুন্দর মোড়।", "মাঝখানে আরেকবার সেই ম্যাচে ফিরলে আরও বাঁধা হতো।"] },
      top: { text: `The Importance of Games and Sports

There was once a field behind our school. It had no grass, one goalpost and a goat that would not leave. Three years ago a market was built on it, and since then I have understood what games had been giving us, because I have seen what happens without them.

First, the bodies changed. Boys who used to race the evening train now climb two flights of stairs and stop for breath. Doctors speak of exercise as if it were a new medicine, but that field had been giving it away, free of cost, to anyone who came.

Then the quarrels changed. On the field we fought every day and made peace by sunset, because eleven people were needed for a team and nobody could be spared. A referee of thirteen taught us that a decision may be wrong and still be obeyed. Now two friends who quarrel simply block each other, and there is no whistle to bring them back.

What changed last was the way we lose. A game breaks our heart on Monday and gives us another chance on Tuesday. It teaches, therefore, that failure is an event and not a name. Students who have never lost anything small are badly hurt when they lose something large, such as an examination.

Some parents still call sports a waste of time. I would ask them to look at the time that has been saved. Has it gone into books? Most of it has gone into a screen.

A nation needs its champions, but it needs its muddy, noisy, second-class players even more. Schools must have fields, towns must keep a few, and the routine must leave an hour for them.

In conclusion, we build markets to buy what we need. However, some things were only ever given away on a bare field, under the eyes of a patient goat.`, why: ["মাঠ হারানোর পরে কী বদলাল: চেনা বিষয়, উল্টো দিক থেকে।", "শরীর, ঝগড়া, হার: প্রতিটি paragraph একটি বদল নিয়ে।", "ছাগলটি শুরুতে মজা, শেষে মায়া: খুঁটিনাটি জিনিস লেখাকে জীবন্ত রাখে।"] },
    },
  },
  {
    id: "07", title: "My aim in life", level: 1,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “My Aim in Life”.",
      plan: plan([["কেন এই লক্ষ্য", "একটি ঘটনা বা মানুষ"], ["কীভাবে পৌঁছাব", "এখন কী করছি, পরে কী"], ["কার কাজে লাগবে", "নিজের এলাকা, একটি ছবি"]]),
      ideas: [{ q: "কী হতে চাও?", eg: "a teacher in my own village" }, { q: "কে বা কী তোমাকে ভাবাল?", eg: "a school with one teacher for five classes" }, { q: "এখন থেকেই কী করছ?", eg: "teach three children on Fridays" }, { q: "কোন বাধা আসবে?", eg: "people say there is no money in it" }],
      openers: ["An aimless life is like ___.", "I found my aim on ___, when ___.", "People ask me ___, and I always answer ___."],
      phrases: ["make up my mind", "ever since", "dream of becoming", "serve the people", "work hard", "come true"],
      vocab: [["ambition", "উচ্চাকাঙ্ক্ষা"], ["profession", "পেশা"], ["determined", "দৃঢ়সংকল্প"], ["inspire", "অনুপ্রাণিত করা"], ["obstacle", "বাধা"]],
    },
    models: {
      pass: { text: `My Aim in Life

Every man should have an aim in life. A man without an aim is like a ship without a rudder. So I have also fixed my aim, and I want to be a doctor.

There is a reason behind my choice. I live in a village where there is no good doctor. When people are ill, they go to the town, which is far away. Sometimes the patient dies on the way. Two years ago my grandfather became ill at night and we could not take him to a hospital in time. Since then I have wanted to become a doctor.

To reach my aim I have to work hard. I am now a student of science, and I like biology very much. After passing the HSC examination, I will sit for the medical admission test. It is a difficult test, but I am not afraid. I study five hours every day and I also take care of my health.

When I become a doctor, I will not stay in the city. I will come back to my village and open a small clinic. Poor people will get treatment there without money. Moreover, I will teach them about clean water and good food because many diseases come from dirty water.

In conclusion, I know that the way is long. However, if I try sincerely, my dream will come true. Therefore, I ask everyone to pray for me.`, why: ["কারণ, পরিকল্পনা, সেবা: সব আছে, আর একটি ঘটনাও আছে।", "“ship without a rudder” প্রায় সবাই লেখে।"] },
      good: { text: `My Aim in Life

Our village school has five classes and one teacher. When he writes on the board for one class, the other four look out of the window. I was in one of those four, and it was there, watching a kingfisher, that I decided what I would be. I want to be a teacher, and I want to be one here.

My relatives smile at this. They say that a good student should become an engineer or an officer. I respect those professions, but somebody must first teach the engineer to count. Ever since I noticed this, the choice has looked simple to me.

I have already begun in a small way. On Fridays three children from the next house bring their books to our yard. At first I only told them the answers. Then I found that they learnt faster when I asked them questions instead. After my HSC examination I hope to study English or mathematics at a university and then take a training course, because loving children is not the same as knowing how to teach them.

I know the obstacles. The salary is modest, and the road is under water for three months. However, a city has many teachers, while my village has one tired man near his retirement.

If I succeed, nobody will write my name in a newspaper. But one day a doctor may treat a patient in this village, and she may remember who taught her to read the word “medicine”.

In short, some people want to climb high. I would like to be the ladder.`, why: ["লক্ষ্যটি একটি দৃশ্য থেকে এসেছে, তাই বিশ্বাস হয়।", "এখনই কী করছে, তাও বলা আছে।", "শেষ sentence ছোট ও নতুন উপমায়।"] },
      top: { text: `My Aim in Life

The first thing I ever repaired was a radio that belonged to my grandfather. I was nine. I opened it to see where the singers lived, and I could not close it again. He was not angry. He put the pieces in a biscuit tin and said, “When you have found out, tell me.” I am still trying to find out, and that is why I want to be an electrical engineer.

The tin taught me patience before it taught me electricity. For two years I drew the parts, read whatever I could borrow and asked the mechanic at the bazaar more questions than he liked. One evening the radio coughed and spoke. My grandfather listened to the weather report as if it were a great poem.

However, a wish to mend things is not yet an aim. That came later, during a summer of power cuts. In the health centre of our union, vaccines were kept in a box of ice, and one hot night the ice melted. I began to think that a small solar unit could have saved them. As a result, my wish found an address.

I do not suppose that the way will be easy. Mathematics does not come to me by itself, so I meet it every morning before breakfast. After the HSC examination I will try for a university of engineering. If I am not selected, I will study the subject somewhere else, because a door is not the only way into a house.

Afterwards I hope to design cheap, strong solar boxes for rural clinics, and to teach young people of each village to look after them. A machine that only its maker can repair is, after all, half a gift.

In conclusion, some aims are like stars, which are admired from far away. Mine is more like a biscuit tin. It is full of loose parts, it is within my reach, and somebody is waiting to hear that it works.`, why: ["“ship without a rudder” নেই, আছে একটি রেডিও আর বিস্কুটের টিন।", "শখ থেকে লক্ষ্য, লক্ষ্য থেকে পরিকল্পনা: চিন্তা এগিয়েছে।", "নিজের দুর্বলতার কথাও আছে, তাই লেখাটি সৎ।"] },
    },
  },
  {
    id: "08", title: "The value of time", level: 1,
    paper: {
      kind: "composition", words, minutes: 35, ask: "Write a composition on “The Value of Time”.",
      plan: plan([["কেন সময় আলাদা", "টাকা ফেরে, সময় ফেরে না"], ["কীভাবে নষ্ট হয়", "“একটু পরে”, ফোন"], ["কীভাবে কাজে লাগে", "রুটিন, ছোট কাজ, বিশ্রামও"]]),
      ideas: [{ q: "সময় হারানোর একটি ঘটনা?", eg: "missed the last ferry by two minutes" }, { q: "তোমার সময় কোথায় যায়?", eg: "ten minutes of video becomes an hour" }, { q: "কীভাবে বাঁচাও?", eg: "the hardest work first" }, { q: "বিশ্রাম কি সময় নষ্ট?", eg: "no, if I choose it" }],
      openers: ["Time and tide ___.", "We missed the ferry by ___.", "Everyone, rich or poor, receives ___ every morning."],
      phrases: ["time and tide wait for none", "make the best use of", "put off", "kill time", "daily routine", "once lost"],
      vocab: [["punctual", "সময়নিষ্ঠ"], ["routine", "রুটিন"], ["regret", "অনুতাপ"], ["precious", "মূল্যবান"], ["delay", "দেরি"]],
    },
    models: {
      pass: { text: `The Value of Time

Time is the most valuable thing in our life. There is a proverb, “Time and tide wait for none.” It means that time always goes on and never comes back. So we should know the value of time.

If we lose money, we can earn it again. If we lose our health, medicine can bring it back. However, lost time is lost for ever. For this reason, great men never wasted their time. They did their work at the right moment, and so they became successful.

Student life is the best time to learn this lesson. A student who follows a daily routine can finish his work easily. For example, he can study in the morning, go to college and play in the afternoon. On the other hand, a lazy student puts off his work. Before the examination he becomes afraid and studies the whole night. As a result, he cannot do well.

Many of us waste time without knowing it. We gossip, sleep too much and use the phone for hours. We should stop these bad habits. Besides, we should respect the time of other people. If we go late to a meeting, we waste the time of everyone.

Making use of time does not mean that we should work always. We also need rest and play because they give us new energy.

In conclusion, time is like a river that never stops. Therefore, we should use every moment of it in a proper way.`, why: ["প্রবাদ, উদাহরণ, তুলনা: সব চেনা উপাদান ঠিকভাবে বসানো।", "“great men” কারা, বলা নেই, তাই কথাটি হালকা।"] },
      good: { text: `The Value of Time

We missed the ferry by two minutes. We could see the people on it, and one of them even waved. The next one left four hours later, and because of those four hours my father missed an interview. I was eight, and I have never since believed that two minutes are a small thing.

Time differs from everything else that we own. Money can be earned again and a broken chair can be mended, but nobody has ever bought back a morning. Moreover, it is shared equally. A minister and a rickshaw-puller are both given twenty-four hours, and neither can borrow an extra one.

Strangely, most of our time is not stolen by great troubles. It leaks away in small drops. “After five minutes,” we say, and five minutes become fifty. A short video leads to another. We put off a letter until the reason for writing it is gone.

Therefore, using time well begins with noticing it. For a week I wrote down how I spent each hour, and I was ashamed of the result. Since then I have done the hardest task first, before the day grows noisy. In addition, I leave home ten minutes early, which has cured half of my worries.

However, a person is not a machine. An evening with friends or an hour of doing nothing is not wasted if we have chosen it. Time is wasted only when it passes without our permission.

In short, we cannot stop the ferry. We can only decide to be on the bank a little before it leaves.`, why: ["দুই মিনিটের দাম একটি ঘটনায় প্রমাণ হয়ে গেছে।", "“without our permission”: সময় নষ্টের নতুন সংজ্ঞা।", "শেষে আবার সেই ফেরি।"] },
      top: { text: `The Value of Time

My grandmother had no watch. She knew it was time to cook when the shadow of the well touched the guava tree, and time to call us home when the egrets crossed the pond. In her whole life she was never late for anything. I own a phone that counts the seconds, and I am late almost every day. This has made me wonder whether knowing the time and knowing its value are two different things.

First of all, she knew that time cannot be stored. Rice could be kept for the winter, but the hour for sowing it could not. If a farmer sleeps through the right week, no amount of work in the next month will bring that harvest back. We nod at such sentences, but we rarely live by them, because our own mistakes take longer to show.

Then she gave each hour one task. She did not cook while quarrelling or sew while listening to news. My hours, on the other hand, are full of holes. I read a page, answer a message, read the same page again and call it studying. As a result, I am tired in the evening without having finished anything.

She also had time for others, and this surprised everybody. The busiest woman in the village was the one who sat with the sick. I now believe that it was not a miracle. Since she never hunted for lost minutes, she could give away whole afternoons.

Recently I have been trying to learn from her. I keep the phone in another room until noon. I decide at night what the next morning is for. Besides, I have stopped saying “I had no time”, which usually means that I chose something else.

In conclusion, clocks can only tell us how late it is. The rest we must learn for ourselves, before the shadow reaches the guava tree.`, why: ["ঘড়ি ছাড়া দাদি, ঘড়িওয়ালা আমি: এক তুলনায় পুরো composition।", "প্রতিটি paragraph দাদির একটি অভ্যাস, তারপর নিজের দিকে তাকানো।", "উপদেশ নেই, তবু পাঠক নিজেকে প্রশ্ন করেন।"] },
    },
  },
];
