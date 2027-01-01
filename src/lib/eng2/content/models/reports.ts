import type { WritePaper } from "@/lib/course-kit/write";

import { PLAN } from "../write-reports";
import { asTopics } from "./topic";

/* Question 14 of the model tests: reports (../write-reports.ts). Every place, person, event and number is made up; server only. */
const paper = (p: Pick<WritePaper, "ask" | "ideas" | "openers" | "phrases" | "vocab">): WritePaper => ({ kind: "report", words: [90, 160], minutes: 15, plan: PLAN, ...p });
const SAYS = ["according to", "took part in", "was held", "eyewitnesses said", "came to an end"];

export const MODEL_REPORTS = asTopics([
  {
    title: "Annual sports day",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on the annual sports competition of a college in your area.",
      ideas: [{ q: "কোথায়, কবে?", eg: "Meghna College ground, 12 January 2027" }, { q: "কয়টি খেলা, কতজন?", eg: "eighteen events, three hundred students" }, { q: "সবচেয়ে মজার কোনটি?", eg: "the teachers' tug of war" }, { q: "কে সেরা, কে পুরস্কার দিলেন?", eg: "Shaon of class XII, the Principal" }],
      openers: ["The annual sports competition of ___ was held on ___.", "Students of ___ took part in ___ at ___ on ___.", "A day of games and laughter ended at ___ when ___."],
      phrases: SAYS,
      vocab: [["event", "খেলার বিষয়"], ["champion", "সেরা খেলোয়াড়"], ["spectator", "দর্শক"], ["tug of war", "দড়ি টানাটানি"], ["distribute", "বিতরণ করা"]],
    }),
    pass: [`
Annual Sports Held at Meghna College

By a staff reporter, Chandpur

The annual sports competition of Meghna College was held on the college ground on 12 January 2027. About three hundred students took part in it.

The programme started at nine in the morning. The Principal opened it with a short speech. There were eighteen events. The students ran, jumped and threw the ball. The teachers also played tug of war, and everybody enjoyed it very much.

Shaon of class twelve became the champion among the boys. Rima of class eleven was the champion among the girls. In the afternoon the Principal gave away the prizes. He said that games make us strong. The programme ended with a song.`, "কী, কোথায়, কবে, কতজন: প্রথম paragraph-এই আছে।", "ঘটনা ঠিক ক্রমে, তবে sentence-গুলো সব এক মাপের।"],
    good: [`
Three Hundred Students Compete in Meghna College Sports

By a staff reporter, Chandpur

About three hundred students competed in eighteen events at the annual sports of Meghna College on 12 January 2027.

The Principal, Professor Anwara Khatun, opened the day at 9 a.m. by releasing white pigeons. The 100-metre sprint and the long jump drew the largest crowds in the morning. After lunch the teachers of science faced the teachers of arts in a tug of war and lost within a minute, to the loud joy of the spectators.

Shaon of class XII and Rima of class XI became the champions. Giving away the prizes, the Principal said, “A strong mind needs a strong body.” The day came to an end with songs by the students.`, "শিরোনামে সংখ্যা, তাই খবরের মতো শোনায়।", "শিক্ষকদের হারার ঘটনাটি রিপোর্টে প্রাণ এনেছে।"],
    top: [`
Farmer's Son Wins Four Golds at Meghna College Sports

By a staff reporter, Chandpur

Shaon Mia, the son of a farmer, won four of the eighteen events at the annual sports of Meghna College on 12 January 2027 and was named champion of the year.

Nearly three hundred students took part in the competition, which was opened at 9 a.m. by the Principal, Professor Anwara Khatun. The closest race of the day was the girls' 200 metres, where Rima of class XI beat her twin sister by a single step. In the afternoon the teachers of science lost a tug of war to the teachers of arts while the whole ground shouted and clapped.

Shaon, who runs to college every day to save his bus fare, thanked his mother for “boiling an egg for me every morning”. Giving away the prizes, the Principal announced that a new running track would be built by next winter.`, "সবচেয়ে মনে রাখার খবরটি আগে, বাকিটা পরে: এটিই খবরের নিয়ম।", "ছোট ছোট সত্যি মনে হওয়া তথ্য: বাসভাড়া, ডিম, এক পা আগে।", "শেষে সামনের খবর: নতুন দৌড়ের পথ।"],
  },
  {
    title: "A fire at a market",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on a devastating fire at a market in your town.",
      ideas: [{ q: "কখন, কোন বাজারে?", eg: "Natun Bazar, 2 a.m. on 8 March 2027" }, { q: "কীভাবে লাগল?", eg: "a short circuit in a cloth shop" }, { q: "কত ক্ষতি?", eg: "forty shops, two people hurt" }, { q: "নেভাল কারা, কতক্ষণে?", eg: "five units, three hours" }],
      openers: ["At least ___ shops were burnt when a fire broke out at ___ on ___.", "A devastating fire ___ at ___ early on ___.", "Fire destroyed ___ on ___."],
      phrases: ["broke out", "short circuit", "brought the fire under control", ...SAYS.slice(0, 1), "eyewitnesses said", "a committee has been formed"],
      vocab: [["devastating", "ভয়াবহ"], ["fire service", "ফায়ার সার্ভিস"], ["spread", "ছড়িয়ে পড়া"], ["loss", "ক্ষতি"], ["investigate", "তদন্ত করা"]],
    }),
    pass: [`
Fire Burns Forty Shops at Natun Bazar

By a staff reporter, Narsingdi

A fire broke out at Natun Bazar in Narsingdi on 8 March 2027. Forty shops were burnt and two persons were injured.

The fire started at about two at night in a cloth shop. It spread to the other shops very quickly because there were many clothes and plastic goods. The night guard saw the smoke and called the fire service. Five units came and worked for three hours. At last they controlled the fire at five in the morning.

The shopkeepers lost everything. A shopkeeper said that he had brought new goods for Eid. The fire service said that the fire started from a short circuit.`, "কবে, কোথায়, কত ক্ষতি: শুরুতেই।", "কারণ আর ফল আছে, তবে মানুষের কষ্ট এক sentence-এই শেষ।"],
    good: [`
Fire Guts Forty Shops in Narsingdi Market

By a staff reporter, Narsingdi

At least forty shops were burnt and two people injured when a fire broke out at Natun Bazar in Narsingdi early on 8 March 2027.

The fire began at about 2 a.m. in a cloth shop and spread within minutes, as most of the shops had tin walls and were full of clothes. Five units of the fire service brought it under control at 5 a.m. The narrow lanes of the market kept the larger vehicles out, eyewitnesses said.

“I had borrowed money to buy goods for Eid. Now I have only the key,” said Jamal Uddin, a shopkeeper. According to the fire service, a short circuit caused the fire.`, "একটি মানুষের একটি কথা পুরো ক্ষতিটা বুঝিয়ে দেয়।", "কেন নেভাতে দেরি, তাও বলা হয়েছে।"],
    top: [`
Forty Shops Burnt in Narsingdi Two Weeks before Eid

By a staff reporter, Narsingdi

A fire that broke out at Natun Bazar early on 8 March 2027 destroyed at least forty shops and left two people injured, only two weeks before Eid.

The fire started in a cloth shop at about 2 a.m. and was carried from roof to roof by a strong wind. Abdul Hai, a night guard, woke the shopkeepers who were sleeping inside and phoned the fire service. Five units fought the flames for three hours, but the lanes of the market were so narrow that water had to be brought by hand from a pond behind the mosque.

“I had borrowed four lakh taka for the Eid sale. Now I have only the key in my hand,” said Jamal Uddin, standing before what had been his shop.

The fire service blamed a short circuit. The market committee was warned about its old wires last year, an officer added. A three-member committee has been formed to investigate the loss.`, "কী হয়েছে তার সাথে কেন এখন হওয়াটা বেশি কষ্টের: শিরোনামেই আছে।", "কারণ শুধু বলা নয়, কে বলেছে তাও বলা।", "আগের সতর্কবার্তার কথায় খবরটি আরও গভীর হয়েছে।"],
  },
  {
    title: "Mother Language Day at a college",
    paper: paper({
      ask: "Suppose you are a newspaper reporter. Write a report on how International Mother Language Day was observed at a college.",
      ideas: [{ q: "দিন শুরু হলো কীভাবে?", eg: "barefoot procession with flowers" }, { q: "আর কী কী হলো?", eg: "poems, a play, a wall magazine" }, { q: "কে কী বললেন?", eg: "an old language teacher" }, { q: "আলাদা কী ছিল?", eg: "songs in Chakma and Santali" }],
      openers: ["International Mother Language Day was observed at ___ on ___.", "Students of ___ paid respect to ___ on ___.", "With flowers and songs, ___."],
      phrases: [...SAYS, "paid respect to"],
      vocab: [["observe", "পালন করা"], ["barefoot", "খালি পায়ে"], ["martyr", "শহিদ"], ["recite", "আবৃত্তি করা"], ["sacrifice", "আত্মত্যাগ"]],
    }),
    pass: [`
Mother Language Day Observed at Titas College

By a staff reporter, Brahmanbaria

International Mother Language Day was observed at Titas College on 21 February 2027. The students and teachers took part in the programme.

The day started with a procession at seven in the morning. All walked barefoot to the Shaheed Minar and placed flowers there. Then they stood silent for one minute.

A programme was held in the college hall at nine. The students sang songs and recited poems. Some students staged a short play about 1952. A wall magazine was also opened. The Principal spoke about the language martyrs. He said that we should use Bangla correctly. The programme ended at twelve.`, "সকাল থেকে দুপুর, ঘটনার ক্রম ঠিক।", "তথ্য আছে, কিন্তু এমন কিছু নেই যা অন্য কলেজের খবরে থাকত না।"],
    good: [`
Titas College Remembers the Language Martyrs

By a staff reporter, Brahmanbaria

Students and teachers of Titas College observed International Mother Language Day on 21 February 2027 with flowers, songs and a play.

The day began at 7 a.m. with a barefoot procession to the Shaheed Minar, where the students stood in silence for a minute. From nine o'clock a programme was held in the college hall. A short play on the events of 1952 moved many in the audience to tears. Two students from the hills sang in Chakma, and the hall joined in the clapping.

The Principal, Mr Rezaul Karim, said, “To respect our own language is to respect every language.” The best three writers of the wall magazine received books as prizes.`, "একটি quotation, একটি দৃশ্য: খবরে প্রাণ আছে।", "পাহাড়ি ভাষার গান দিনটির আন্তর্জাতিক অর্থ মনে করায়।"],
    top: [`
Songs in Four Languages Mark 21 February at Titas College

By a staff reporter, Brahmanbaria

Titas College observed International Mother Language Day on 21 February 2027 with songs in four languages: Bangla, Chakma, Santali and Manipuri.

More than five hundred students and teachers walked barefoot to the Shaheed Minar at 7 a.m. and covered its steps with flowers. In the college hall, members of the cultural club then staged a play about a mother waiting for a son who never returned in 1952. For some moments after the curtain fell, nobody clapped; most of the audience were wiping their eyes.

The chief guest was Mrs Hosne Ara, aged 84, a retired teacher who had joined a language procession as a schoolgirl. “We did not shout against any language,” she told the students. “We only asked for our own.”

The day's wall magazine, written by hand by sixty students, will remain open to visitors for a week.`, "শিরোনামেই আলাদা খবরটি: চার ভাষার গান।", "Mrs Hosne Ara-র দুটি ছোট sentence-এই দিনটির অর্থ।", "নাটকের পর নীরবতার ছবি: বিশেষণ ছাড়াই আবেগ।"],
  },
  {
    title: "River erosion",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on the sufferings of the people affected by river erosion in an area.",
      ideas: [{ q: "কোন নদী, কোন গ্রাম?", eg: "the Jamuna, Char Saliabad" }, { q: "কত ঘর গেছে?", eg: "one hundred and twenty houses in ten days" }, { q: "মানুষ এখন কোথায়?", eg: "on the embankment, under plastic sheets" }, { q: "কর্তৃপক্ষ কী বলেছে?", eg: "sandbags from next week" }],
      openers: ["More than ___ families have lost their homes as the ___ has ___.", "River erosion has taken a serious turn at ___.", "The people of ___ have been passing sleepless nights since ___."],
      phrases: [...SAYS.slice(0, 1), "have lost everything", "under the open sky", "has taken a serious turn", "demanded immediate steps", "eyewitnesses said"],
      vocab: [["erosion", "ভাঙন"], ["embankment", "বাঁধ"], ["homeless", "গৃহহীন"], ["sandbag", "বালুর বস্তা"], ["shelter", "আশ্রয়"]],
    }),
    pass: [`
River Erosion Makes Many Homeless at Char Saliabad

By a staff reporter, Sirajganj

River erosion has taken a serious form at Char Saliabad in Sirajganj. One hundred and twenty families lost their houses in the last ten days, from 10 to 20 August 2027.

The Jamuna took away houses, trees and a mosque. The primary school was also in danger. The people moved to the embankment with their cows and goods. They lived there under plastic sheets. They did not have enough food and pure water. Many children suffered from fever.

An old man said that he had lost his house three times in his life. The local people demanded help. An officer said that the work would start next week.`, "ভাঙন, কষ্ট, দাবি, আশ্বাস: চারটি অংশই আছে।", "একই ধরনের ছোট sentence পরপর এসেছে।"],
    good: [`
Jamuna Erosion Leaves 120 Families Homeless in Ten Days

By a staff reporter, Sirajganj

At least 120 families of Char Saliabad in Sirajganj lost their homes to the Jamuna between 10 and 20 August 2027.

The river swallowed houses, a mosque and nearly fifty acres of cropland. The families took shelter on the embankment, where they were living under plastic sheets without enough food or safe water. Several children had been attacked by fever, a health worker said.

“This is the third time the river has taken my house,” said Moyen Ali, 70. “I have no land left to begin again.” The villagers demanded a permanent dam. An engineer of the water board told them that sandbags would be dropped from next week.`, "সংখ্যা আর একজন মানুষের কথা পাশাপাশি।", "had been attacked, had taken: আগের ঘটনায় ঠিক tense।"],
    top: [`
120 Families Lose Homes as Jamuna Eats into Char Saliabad

By a staff reporter, Sirajganj

The Jamuna swallowed the homes of 120 families at Char Saliabad in Sirajganj between 10 and 20 August 2027. Last night it was within thirty yards of the village's primary school.

Families were seen pulling down their own houses to save the tin and the doors before the water reached them. Most of them had moved to the embankment with their cows, living under plastic sheets and cooking once a day. The single tube-well there served more than five hundred people.

“The river has taken my house three times. This time it has taken the land as well,” said Moyen Ali, a farmer of 70.

Teachers carried the benches and books of the school to a safer place yesterday and held classes under a tree. The villagers formed a human chain to demand a permanent dam. An engineer of the water board said that five thousand sandbags would be dropped from Monday, but admitted that they would not last beyond one season.`, "বিপদটি এখনো চলছে, তা প্রথম sentence-এই টের পাওয়া যায়।", "নিজের ঘর নিজে ভাঙার দৃশ্যটি কষ্ট দেখায়, বলে দেয় না।", "কর্তৃপক্ষের আশ্বাসের সাথে তার সীমাও বলা: নিরপেক্ষ রিপোর্ট।"],
  },
  {
    title: "Waterlogging in the town",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on waterlogging in your town after heavy rain.",
      ideas: [{ q: "কত বৃষ্টি, কবে?", eg: "three hours on the morning of 6 July" }, { q: "কোন এলাকা ডুবল?", eg: "Station Road, College Road, the kitchen market" }, { q: "কার কী কষ্ট?", eg: "examinees walked through knee-deep water" }, { q: "কেন হয়, কে কী বলল?", eg: "drains full of plastic; the mayor" }],
      openers: ["Three hours of rain left ___ under water on ___.", "Normal life came to a stop in ___ as ___.", "Most of the roads of ___ went under water on ___."],
      phrases: ["went under water", "knee-deep", "came to a stop", "due to", "according to", "blamed"],
      vocab: [["waterlogging", "জলাবদ্ধতা"], ["drain", "নালা"], ["knee-deep", "হাঁটুসমান"], ["commuter", "নিত্যযাত্রী"], ["clog", "আটকে যাওয়া"]],
    }),
    pass: [`
Heavy Rain Causes Waterlogging in Feni

By a staff reporter, Feni

Many roads of Feni town went under water after heavy rain on 6 July 2027. The people of the town suffered a lot.

The rain started at six in the morning and continued for three hours. Station Road and College Road were under knee-deep water. Water also entered the shops of the kitchen market. Rickshaws charged double fare. Students had to walk through dirty water, and some of them reached the examination hall late.

The people said that the drains were full of plastic bags. So the water could not go out. They blamed the municipality. The mayor said that the drains would be cleaned soon.`, "কারণ, ফল, দুই পক্ষের কথা: সবই আছে।", "a lot, soon: এমন শব্দের বদলে মাপা তথ্য দিলে ভালো হতো।"],
    good: [`
Three Hours of Rain Leave Feni under Water

By a staff reporter, Feni

Normal life came to a stop in Feni on 6 July 2027 as three hours of rain left most of the town's roads under knee-deep water.

The rain began at 6 a.m., when office-goers and examinees were getting ready to leave home. Station Road, College Road and the kitchen market were the worst affected. Many rickshaws stayed away, and those that came charged double. Shopkeepers were seen carrying sacks of rice to their upper shelves.

Residents blamed the drains, which were clogged with plastic bags. “It happens every July, and every July we hear a promise,” said Shirin Akter, a teacher. The mayor said that the cleaning of the drains had already begun.`, "কে কীভাবে ভুগল, তার ছবি আছে।", "শিক্ষকের কথাটি ছোট, কিন্তু খোঁচাটা ঠিক জায়গায়।"],
    top: [`
Examinees Wade through Knee-Deep Water in Feni

By a staff reporter, Feni

Hundreds of HSC examinees had to wade through knee-deep water to reach their centres in Feni on 6 July 2027. Three hours of morning rain had put most of the town under water.

Station Road and College Road were flooded by 7 a.m. With few rickshaws on the road, fathers were seen carrying their daughters' files on their heads. At Feni Girls' College the examination started ten minutes late so that nobody would miss it. In the kitchen market, water entered more than a hundred shops and spoilt rice and onions.

According to residents, the town goes under water after every heavy shower because its main canal has been filled up and its drains are choked with plastic. “We pay for clean drains and get only promises,” said Shirin Akter, a teacher of College Road.

The mayor admitted the problem. Work on reopening the canal will start this winter, he told reporters.`, "বন্যার খবরকে মানুষের খবর করেছে: পরীক্ষার্থীরা আগে।", "কারণ দুটি আলাদা: ভরাট খাল, বন্ধ নালা।", "সমস্যা স্বীকার আর কাজের সময়, দুটিই শেষে।"],
  },
  {
    title: "A cleanliness drive",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on a cleanliness drive organised by the students of a college.",
      ideas: [{ q: "কারা, কোথায় পরিষ্কার করল?", eg: "two hundred students, the bank of the Surma" }, { q: "কী কী পেল?", eg: "sixty sacks of plastic" }, { q: "কে সাহায্য করল?", eg: "shopkeepers, the city corporation's trucks" }, { q: "এরপর কী?", eg: "every first Saturday of the month" }],
      openers: ["Students of ___ cleaned ___ on ___.", "Two hundred students gave up their holiday on ___ to ___.", "A cleanliness drive was held at ___ on ___."],
      phrases: [...SAYS, "gave up their holiday"],
      vocab: [["drive", "অভিযান"], ["rubbish", "আবর্জনা"], ["sack", "বস্তা"], ["aware", "সচেতন"], ["dustbin", "ময়লার ঝুড়ি"]],
    }),
    pass: [`
Students Clean River Bank in Sylhet

By a staff reporter, Sylhet

A cleanliness drive was held on the bank of the Surma in Sylhet on 2 January 2027. Two hundred students of Surma College took part in it.

The students came at eight in the morning with brooms and sacks. They worked in ten groups. They collected plastic bags, bottles and other rubbish. After three hours they filled sixty sacks. A truck of the city corporation carried the sacks away.

The students also talked to the shopkeepers there and gave them ten dustbins. The Principal thanked the students for their work. He said that a clean city was the duty of all. The students decided to do it every month.`, "কাজ, পরিমাণ, পরের পরিকল্পনা: গোছানো।", "দু-একটি জোড়া sentence আর একটি quotation থাকলে জমত।"],
    good: [`
Students Collect Sixty Sacks of Rubbish from Surma Bank

By a staff reporter, Sylhet

Two hundred students of Surma College gave up their holiday on 2 January 2027 to clean the bank of the Surma in Sylhet.

Divided into ten groups, they worked from 8 to 11 a.m. and filled sixty sacks with plastic bags, bottles and food packets. Seeing them at work, several shopkeepers came out with their own brooms. The city corporation sent two trucks to carry the rubbish away.

The students also placed ten dustbins along the walkway. “We used to throw everything into the river. I feel ashamed today,” said Babul Mia, who sells tea there. The college will hold the drive on the first Saturday of every month, the Principal said.`, "gave up their holiday: এক কথায় তাদের ত্যাগ।", "চা-বিক্রেতার কথায় অভিযানের আসল ফল দেখা যায়।"],
    top: [`
Two Hundred Brooms Give Surma Its Bank Back

By a staff reporter, Sylhet

For the first time in years, people could see the stone steps of the Surma ghat in Sylhet on 2 January 2027. Two hundred students of Surma College had swept away what lay on them.

The students began at 8 a.m. with brooms bought from their own pocket money. In three hours they filled sixty sacks, most of them with plastic bags and bottles. Shopkeepers, who had only watched at first, joined them one by one, and boatmen pulled floating packets out of the water. Two trucks of the city corporation carried the sacks to the dumping ground.

“I threw my cups here for ten years because there was no bin,” said Babul Mia, a tea seller. Now there is one: the students set up ten along the walkway and wrote the shopkeepers' names on them.

The drive will be repeated on the first Saturday of every month, according to the Principal. Two other colleges have already asked to join.`, "শুরুর ছবিটি ফল থেকে: পাথরের সিঁড়ি আবার দেখা গেল।", "ঝুড়িতে দোকানির নাম: ছোট তথ্য, বড় বুদ্ধি।", "খবরটি থেমে নেই, আরও দুই কলেজ আসছে।"],
  },
  {
    title: "A bridge opened",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on the opening of a new bridge that has changed the life of a rural area.",
      ideas: [{ q: "কোন নদী, কত লম্বা?", eg: "the Kaliganga, 180 metres" }, { q: "আগে কী কষ্ট ছিল?", eg: "a ferry, no crossing at night" }, { q: "এখন কী বদলাবে?", eg: "milk and vegetables reach the town in an hour" }, { q: "কে উদ্বোধন করলেন?", eg: "the Deputy Commissioner" }],
      openers: ["A new bridge over ___ was opened at ___ on ___.", "The long wait of ___ ended on ___ when ___.", "The people of ___ walked across ___ for the first time on ___."],
      phrases: ["was opened to traffic", "ended a long wait", "according to", "used to", "within an hour"],
      vocab: [["connect", "যুক্ত করা"], ["ferry", "ফেরি"], ["inaugurate", "উদ্বোধন করা"], ["produce", "উৎপন্ন ফসল"], ["construction", "নির্মাণ"]],
    }),
    pass: [`
New Bridge Opened at Ghior

By a staff reporter, Manikganj

A new bridge over the Kaliganga was opened at Ghior in Manikganj on 15 November 2027. Thousands of people came to see it.

The Deputy Commissioner opened the bridge at eleven in the morning. It is 180 metres long. The work started three years ago. Before this, the people crossed the river by a ferry. There was no ferry at night, so sick people suffered a lot.

Now buses and trucks can go to twelve villages. The farmers said that they could sell their vegetables in the town easily. The students were also happy because they would reach their schools in time. Sweets were given to all after the programme.`, "আগের কষ্ট আর এখনকার সুবিধা, দুটিই আছে।", "কার কথা, তার নাম থাকলে খবরটি বিশ্বাসযোগ্য হতো।"],
    good: [`
Bridge over Kaliganga Ends Long Wait of Twelve Villages

By a staff reporter, Manikganj

A 180-metre bridge over the Kaliganga was opened to traffic at Ghior in Manikganj on 15 November 2027, connecting twelve villages with the district town.

The Deputy Commissioner cut the ribbon at 11 a.m. as thousands of villagers watched from both banks. Until now they had depended on a single ferry that stopped at sunset. Patients often had to wait till morning to cross the river.

“My milk used to turn sour before it reached the market,” said Sufia Begum, who keeps six cows. “Now it will be there within an hour.” According to the engineers, the construction took three years.`, "প্রথম sentence-এই মাপ, জায়গা, তারিখ আর ফল।", "দুধের উদাহরণটি সেতুর মানে বুঝিয়ে দেয়।"],
    top: [`
Twelve Villages Cross the Kaliganga on Foot at Last

By a staff reporter, Manikganj

When the ribbon was cut at Ghior in Manikganj on 15 November 2027, nobody waited for the cars. Thousands of villagers ran across the new bridge over the Kaliganga, many of them with children on their shoulders.

The 180-metre bridge connects twelve villages with the district town. For generations their only link had been a ferry that stopped at sunset. Amena Khatun, 62, stood for a long time in the middle of the bridge. Her daughter had died in a boat here one night in 2009, she said, on the way to hospital.

For the farmers the bridge means money as well. Milk and vegetables that used to take half a day will now reach the town within an hour. “I have already bought a second cow,” laughed Sufia Begum.

The Deputy Commissioner, who opened the bridge, said that a road to the last of the twelve villages would be finished by March.`, "উদ্বোধনকারী নয়, মানুষ আগে: খবরটি জীবন্ত।", "দুঃখ আর হাসি, দুজন নারীর দুটি ছোট কথা।", "used to take … will now reach: তুলনা এক sentence-এ।"],
  },
  {
    title: "Using the internet safely",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on a workshop on the safe use of the internet held at a school in your area.",
      ideas: [{ q: "কোথায়, কারা এল?", eg: "a girls' school, 250 students, 60 parents" }, { q: "কে শেখালেন?", eg: "a teacher of ICT, a police officer" }, { q: "কী কী শিখল?", eg: "strong passwords, unknown links, telling a parent" }, { q: "একটি কথা কার?", eg: "a girl whose account was stolen" }],
      openers: ["A workshop on ___ was held at ___ on ___.", "More than ___ students learned how to ___ at ___ on ___.", "“Never share your password,” ___ told ___ at ___ on ___."],
      phrases: [...SAYS, "be aware of"],
      vocab: [["workshop", "কর্মশালা"], ["password", "পাসওয়ার্ড"], ["cyber crime", "সাইবার অপরাধ"], ["guardian", "অভিভাবক"], ["suspicious", "সন্দেহজনক"]],
    }),
    pass: [`
Workshop on Safe Internet Held at Rangpur

By a staff reporter, Rangpur

A workshop on the safe use of the internet was held at Teesta Girls' School in Rangpur on 9 September 2027. About 250 students and 60 parents took part in it.

The workshop started at ten. Mr Habib, a teacher of ICT, showed the students how to make a strong password. A police officer talked about cyber crime. She told the girls not to open unknown links. She also said that they should tell their parents if anyone disturbed them.

The students asked many questions. Some parents said that they did not know these things before. The Headmistress thanked the speakers. She said that the school would hold such a workshop every year.`, "কী শেখানো হলো, তা স্পষ্ট করে লেখা।", "parents said: কোনো একজনের নামসহ কথা থাকলে ভালো।"],
    good: [`
Rangpur Schoolgirls Learn to Stay Safe Online

By a staff reporter, Rangpur

More than 250 students of Teesta Girls' School in Rangpur learned how to protect themselves on the internet at a workshop held on 9 September 2027.

Mr Habib, a teacher of ICT, showed how a weak password could be guessed in seconds. Sub-Inspector Nargis Sultana of the local police then explained what to do when a stranger asked for a picture or sent a suspicious link. “Do not answer, do not delete. Show it to someone you trust,” she told the girls.

Sixty parents also attended. Many of them had never heard of two-step login. The Headmistress announced that a teacher would be available every Thursday for students with such problems.`, "পুলিশ কর্মকর্তার কথাটি পাঠকেরও কাজে লাগে।", "শেষে একটি আসল ব্যবস্থা, শুধু প্রতিশ্রুতি নয়।"],
    top: [`
“Do Not Delete It, Show It”: Girls Get Lesson in Online Safety

By a staff reporter, Rangpur

When Sub-Inspector Nargis Sultana asked how many had received a message from a stranger, almost every hand went up in the hall of Teesta Girls' School in Rangpur on 9 September 2027.

About 250 students and 60 parents took part in the workshop on the safe use of the internet. In the first hour Mr Habib, a teacher of ICT, guessed three sample passwords in less than a minute and then showed how to make a strong one. In the second, the officer explained how to keep proof of a threat. “Do not answer it, do not delete it. Show it to someone you trust,” she said.

A girl of class nine told the hall how her account had been stolen last year. She had kept it secret for a month out of fear. Her mother, sitting in the back row, heard the story for the first time.

The school has now set up a help desk, which will be open every Thursday, according to the Headmistress.`, "হাত তোলার দৃশ্যটি সমস্যার আকার দেখায়, কোনো পরিসংখ্যান লাগে না।", "মেয়েটির গল্পে নাম দেওয়া হয়নি: দায়িত্বশীল রিপোর্ট।", "শেষ paragraph-এ সমাধান, কে বলেছে তাও আছে।"],
  },
  {
    title: "Warm clothes for the cold-hit",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on the distribution of warm clothes among the cold-hit people of a northern district.",
      ideas: [{ q: "কোথায়, কবে, কত ঠান্ডা?", eg: "Kurigram, 5 January, eight degrees" }, { q: "কারা দিল, কী দিল?", eg: "a students' club, 400 blankets" }, { q: "কারা পেল?", eg: "the old, children, day labourers" }, { q: "আর কী দরকার?", eg: "more blankets, medicine" }],
      openers: ["Warm clothes were distributed among ___ at ___ on ___.", "As the cold wave ___, a group of students ___ on ___.", "Four hundred ___ received blankets at ___ on ___."],
      phrases: [...SAYS.slice(0, 2), "cold wave", "were distributed among", "day labourers", "came forward"],
      vocab: [["cold wave", "শৈত্যপ্রবাহ"], ["distribute", "বিতরণ করা"], ["blanket", "কম্বল"], ["shiver", "কাঁপা"], ["well-off", "সচ্ছল"]],
    }),
    pass: [`
Warm Clothes Given to Poor People in Kurigram

By a staff reporter, Kurigram

Warm clothes were distributed among the cold-hit people of Kurigram on 5 January 2027. A students' club of Dharla College arranged the programme.

It was very cold that day, and there was no sun. The temperature came down to eight degrees. About four hundred people came to the school field at Jatrapur. Most of them were old people and children. The students gave them blankets and sweaters. They collected these from the people of the town.

An old woman said that she had passed many nights beside a fire. She was very happy to get a blanket. The students said that they would go to two more villages next week.`, "ঠান্ডা, মানুষ, সাহায্য: সব অংশ আছে।", "People শব্দটি বারবার এসেছে, বদলে লেখা যেত।"],
    good: [`
Students Bring Blankets to Cold-Hit Char in Kurigram

By a staff reporter, Kurigram

Four hundred cold-hit people of Jatrapur in Kurigram received blankets and sweaters from a group of college students on 5 January 2027.

The temperature fell to eight degrees that morning, and the sun was not seen till noon. Members of the students' club of Dharla College had spent a month collecting clothes from door to door in the town. They crossed the Dharla by boat and handed them out on the school field, serving the old and the children first.

“For ten nights I slept beside a fire of straw,” said Jobeda Bewa, 75, holding the blanket to her face. The club will visit two more chars next week, according to its president.`, "সংগ্রহ থেকে বিতরণ, পুরো পথটি দেখা যায়।", "বৃদ্ধার একটি sentence-এই শীতের কষ্ট।"],
    top: [`
Four Hundred Blankets Cross the Dharla

By a staff reporter, Kurigram

The boat that reached Jatrapur in Kurigram on the foggy morning of 5 January 2027 carried no passengers, only four hundred blankets and the six college students who had collected them.

A cold wave had gripped the district for ten days. The temperature stood at eight degrees when the students of Dharla College began to hand out the blankets on the school field. Names had been listed a week earlier, so there was no pushing and nobody was left out. The oldest came first. Jobeda Bewa, 75, had been sleeping beside a fire of straw. “Tonight I will sleep like a queen,” she said.

The club had spent December going from door to door in the town with one question: what do you have that you no longer wear?

The need is much greater, a local teacher said. According to him, at least a thousand families on the nearby chars are still without warm clothes. The students plan to return next week.`, "শুরুটি ছবির মতো: কুয়াশা, নৌকা, কম্বল।", "কীভাবে গুছিয়ে দেওয়া হলো, তাও খবর।", "সাফল্যের পাশে যা বাকি, তা বলে সৎভাবে শেষ।"],
  },
  {
    title: "A debate competition",
    paper: paper({
      ask: "Suppose you are a reporter of a newspaper. Write a report on an inter-college debate competition held in your district.",
      ideas: [{ q: "কয়টি দল, কোথায়, কবে?", eg: "sixteen colleges, district library, 20 May" }, { q: "ফাইনালের বিষয়?", eg: "mobile phones should be allowed in class" }, { q: "কে জিতল, কীভাবে?", eg: "Surma College, by two points" }, { q: "সেরা বক্তা কে?", eg: "Nusrat, the youngest" }],
      openers: ["___ won the inter-college debate competition held at ___ on ___.", "Sixteen colleges took part in ___ on ___.", "An inter-college debate competition was held at ___ on ___."],
      phrases: [...SAYS, "by a narrow margin"],
      vocab: [["opponent", "প্রতিপক্ষ"], ["argument", "যুক্তি"], ["judge", "বিচারক"], ["margin", "ব্যবধান"], ["trophy", "ট্রফি"]],
    }),
    pass: [`
Surma College Wins Debate Competition

By a staff reporter, Sylhet

An inter-college debate competition was held at the district library in Sylhet on 20 May 2027. Sixteen colleges took part in it.

The competition started at nine in the morning. The topic of the final was the use of mobile phones in class. Surma College spoke against it and Kushiara College spoke for it. Both teams spoke very well. Surma College won by two points.

Nusrat Jahan of Surma College was the best speaker. A retired judge was the chief guest. He gave away the prizes and praised the students. He said that debate teaches us to listen to others. The programme ended at five in the afternoon.`, "ফল, বিষয়, সেরা বক্তা: সব তথ্য আছে।", "কীভাবে জিতল, সেই যুক্তিটি নেই।"],
    good: [`
Surma College Wins Debate by Two Points

By a staff reporter, Sylhet

Surma College beat Kushiara College by only two points in the final of an inter-college debate competition held at the district library in Sylhet on 20 May 2027.

Sixteen colleges took part in the day-long event. In the final, Kushiara College argued that mobile phones should be allowed in class. Their opponents agreed that a phone could hold a library but asked how many students opened a library on it. The hall burst into applause.

Nusrat Jahan, the youngest debater of the day, was named best speaker. “We did not win because we spoke more. We won because we listened,” she said. A retired judge, Mr Abdul Matin, gave away the prizes.`, "যুক্তিটি উদ্ধৃত হওয়ায় পাঠক যেন হলেই বসে আছে।", "বিজয়ীর কথাটি মনে রাখার মতো।"],
    top: [`
One Question Wins Surma College the Debate Trophy

By a staff reporter, Sylhet

“A phone can hold a library, but how many of us have opened a library on it?” With that question Surma College won the final of the inter-college debate competition in Sylhet on 20 May 2027.

Sixteen colleges took part in the event, which was held at the district library. In the final, Kushiara College argued strongly that mobile phones should be allowed in class: lessons could be recorded, and words could be looked up at once. The judges gave them full marks for facts, but Surma College finished two points ahead for its answers.

The question had come from Nusrat Jahan, 16, the youngest speaker of the day, who was also named best debater. She told reporters that she used to be afraid of answering even a roll call.

Giving away the prizes, retired judge Abdul Matin said that a debater's first duty was to listen. The next competition will be held in December.`, "পুরো খবরের সবচেয়ে ভালো sentence-টি দিয়ে শুরু।", "হারা দলের যুক্তিও সম্মানের সাথে এসেছে।", "সেরা বক্তার আগের ভয়ের কথা পাঠককে সাহস দেয়।"],
  },
]);
