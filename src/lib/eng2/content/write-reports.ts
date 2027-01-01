import type { WriteTopic } from "@/lib/course-kit/write";

/*
 * The writing studio, question 14: reports for a newspaper (8 marks). Eight topics, three model answers each. Every place, person,
 * event and number is made up; nothing here is a real event or a real statistic.
 */
export const PLAN = [
  { part: "শিরোনাম", say: "৫ থেকে ১০ শব্দ, শেষে full stop নেই" },
  { part: "কে লিখছে", say: "By a staff reporter, জায়গা" },
  { part: "প্রথম paragraph", say: "কী, কোথায়, কবে, কারা: এক-দুই sentence-এ সব" },
  { part: "বিস্তারিত", say: "কীভাবে, কেন, কত: ঘটনার ক্রমে, past tense-এ" },
  { part: "মানুষের কথা", say: "একজনের quotation বা said that …" },
  { part: "শেষ", say: "এরপর কী হবে, বা কর্তৃপক্ষ কী বলেছে" },
];
const words: [number, number] = [90, 160];
const OPEN = ["A ___ was held at ___ on ___.", "At least ___ people were ___ when ___ on ___.", "The people of ___ have been suffering from ___ since ___."];

export const REPORT_TOPICS: WriteTopic[] = [
  {
    id: "01", title: "A tree plantation programme", level: 1,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are a reporter of a newspaper. Write a report on a tree plantation programme held at a college in your area.",
      ideas: [
        { q: "কোথায়, কবে, কারা করল?", eg: "Sundarpur College, 5 June 2027, students and teachers" },
        { q: "কে উদ্বোধন করলেন?", eg: "the Principal planted a neem" },
        { q: "কী কী গাছ, কত?", eg: "two hundred saplings: neem, mango, mahogany" },
        { q: "পরে যত্ন নেবে কে?", eg: "each class looks after one row" },
      ],
      openers: ["A tree plantation programme was held at ___ on ___.", "Students of ___ planted ___ saplings on their campus on ___.", OPEN[0]],
      phrases: ["was held", "took part in", "in his speech", "The programme ended with", "look after", "according to"],
      vocab: [["sapling", "চারাগাছ"], ["inaugurate", "উদ্বোধন করা"], ["campus", "প্রতিষ্ঠানের চত্বর"], ["volunteer", "স্বেচ্ছাসেবক"], ["environment", "পরিবেশ"]],
    },
    models: {
      pass: { text: `Tree Plantation Programme Held at Sundarpur College

By a staff reporter, Sundarpur

A tree plantation programme was held at Sundarpur College on 5 June 2027. The students and the teachers took part in it.

The programme started at ten in the morning. The Principal planted the first tree. Then the students planted two hundred saplings beside the playground. They planted mango, neem and mahogany. Everyone was very happy.

After that there was a short meeting. The Principal said that trees give us oxygen and shade. He told the students to take care of the plants. A teacher of biology also spoke. The programme ended at one o’clock.`, why: ["শিরোনাম, তারিখ, জায়গা, ক্রম: সবই আছে।", "Sentence-গুলো ছোট, আর planted বারবার এসেছে।"] },
      good: { text: `Students Plant Two Hundred Saplings at Sundarpur College

By a staff reporter, Sundarpur

A day-long tree plantation programme was held at Sundarpur College on 5 June 2027. More than three hundred students and teachers took part in it.

The Principal inaugurated the programme by planting a neem beside the main gate. Teams from every class then set two hundred saplings around the playground and along the pond. Most of them were fruit and medicinal plants.

At a short meeting afterwards, a teacher of biology explained how trees keep the soil firm during the rains. The Principal said that planting was only half the work and urged the students to water the saplings. The programme ended with a song.`, why: ["প্রথম paragraph-এই কী, কোথায়, কবে, কতজন।", "inaugurated, urged: report-এর ঠিক শব্দ।", "আরও ভালো হতো যদি একজনের সরাসরি কথা থাকত।"] },
      top: { text: `Sundarpur College Goes Green with Two Hundred Saplings

By a staff reporter, Sundarpur

Students and teachers of Sundarpur College planted two hundred saplings on their campus on 5 June 2027, turning a bare strip beside the playground into a young garden.

The Principal inaugurated the programme by planting a neem at the main gate. Teams from every class then worked until noon, setting mango, neem and arjun plants in rows that they had measured the day before. Each row now carries the name of the class that will look after it.

“Last April we had to stand in the sun during the sports,” said Farhana, a student of class twelve. “Our juniors will stand in the shade.”

According to the Principal, the college will replace any plant that dies within a year. A committee of ten students was also formed to water the garden during the holidays.`, why: ["শুরুতেই ঘটনা আর তার ফল, একই sentence-এ।", "একজন শিক্ষার্থীর নিজের কথা report-কে জীবন্ত করে।", "শেষে পরের পরিকল্পনা আছে, উপদেশ নয়।"] },
    },
  },
  {
    id: "02", title: "A science fair", level: 1,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are the college reporter of a local newspaper. Write a report on a science fair held in your college.",
      ideas: [
        { q: "কবে, কয় দিন, কোথায়?", eg: "two days, 14 March 2027, college hall" },
        { q: "কয়টি প্রকল্প, কোনটি সবাই দেখল?", eg: "thirty projects, a low-cost water filter" },
        { q: "কে দেখতে এলেন, কী বললেন?", eg: "guardians, an engineer as chief guest" },
        { q: "কারা পুরস্কার পেল?", eg: "a team of class eleven" },
      ],
      openers: ["A two-day science fair was held at ___ on ___.", "The hall of ___ turned into a laboratory on ___ when ___.", "Young inventors of ___ showed their projects at ___ on ___."],
      phrases: ["was held", "The chief guest", "drew the attention of", "The first prize went to", "visitors", "explained how"],
      vocab: [["stall", "দোকান বা প্রদর্শনীর জায়গা"], ["invention", "উদ্ভাবন"], ["judge", "বিচারক"], ["low-cost", "কম খরচের"], ["curious", "কৌতূহলী"]],
    },
    models: {
      pass: { text: `Science Fair Held at Lakeview College

By the college reporter, Lakeview

A science fair was held at Lakeview College on 14 March 2027. It was held in the hall room. Many students and guardians came to see it.

There were thirty stalls in the hall. The students made different kinds of projects. Some made a robot and some made a water filter. The visitors asked many questions and the students answered them.

The chief guest was an engineer. He said that science makes our life easy. He gave prizes to the best three teams. A team of class eleven got the first prize. The fair ended in the evening.`, why: ["ঘটনা ক্রমে সাজানো, দরকারি তথ্য আছে।", "প্রকল্পগুলো কী করে, তা বলা হয়নি।"] },
      good: { text: `Two-Day Science Fair Ends at Lakeview College

By the college reporter, Lakeview

A two-day science fair ended at Lakeview College on 14 March 2027. Thirty teams showed their projects in the college hall, and about eight hundred visitors came to see them.

A water filter made of sand, charcoal and an old bucket drew the attention of everyone. Another team showed an alarm that rang when a pond rose above a safe level. The judges spent nearly ten minutes at each stall.

The chief guest, an engineer, said that good inventions begin with a small problem at home. The first prize went to the makers of the water filter, a team of class eleven.`, why: ["প্রকল্পগুলো এক sentence-এই চোখে ভাসে।", "প্রধান অতিথির কথা ছোট কিন্তু মনে রাখার মতো।", "একজন শিক্ষার্থীর অনুভূতি থাকলে আরও ভালো হতো।"] },
      top: { text: `Bucket Filter Wins Hearts at Lakeview Science Fair

By the college reporter, Lakeview

A water filter built from an old bucket won the first prize at the two-day science fair of Lakeview College, which ended on 14 March 2027.

Thirty teams took part in the event. While one group had made an alarm that warned of rising water, another had turned kitchen waste into gas for a small burner. Nearly eight hundred visitors walked from stall to stall, and many of them stayed to try the machines with their own hands.

“We started with the brown water of our own village pump,” said Tareq, leader of the winning team. “The whole filter cost less than a pair of sandals.”

Prizes were given by the chief guest, an engineer, who promised to test the filter in his laboratory. The college authorities announced that the fair would be held every March.`, why: ["সবচেয়ে মজার খবরটি শিরোনামে ও প্রথম sentence-এ।", "quotation-এ তথ্য আর অনুভূতি, দুটিই আছে।", "while, which, and many of them: sentence-এর ধরন বদলেছে।"] },
    },
  },
  {
    id: "03", title: "A road accident", level: 2,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are a staff reporter of a daily newspaper. Write a report on a road accident that you have seen.",
      ideas: [
        { q: "কোথায়, কখন, কী কীর মধ্যে?", eg: "Kadamtali crossing, 8 am, a bus and a van" },
        { q: "কার কী হয়েছে?", eg: "seven injured, two seriously" },
        { q: "কারণ কী ছিল?", eg: "the bus tried to overtake on a bend" },
        { q: "এরপর কী হলো?", eg: "locals took them to hospital, police seized the bus" },
      ],
      openers: ["At least ___ people were injured when ___ at ___ on ___.", "A bus hit ___ at ___ on ___, leaving ___ people injured.", OPEN[1]],
      phrases: ["were injured", "head-on collision", "rushed to the hospital", "According to witnesses", "lost control of", "A case was filed"],
      vocab: [["overtake", "পাশ কাটিয়ে আগে যাওয়া"], ["witness", "প্রত্যক্ষদর্শী"], ["reckless", "বেপরোয়া"], ["seize", "জব্দ করা"], ["injured", "আহত"]],
    },
    models: {
      pass: { text: `Seven Injured in Road Accident at Kadamtali

By a staff reporter, Kadamtali

A road accident happened at Kadamtali crossing on 9 April 2027. Seven people were injured in it.

It was eight o’clock in the morning. A bus was coming very fast. It hit a van from the front. The van fell into the ditch beside the road. The local people came quickly and helped the passengers. They took the injured to the hospital. Two of them were in a bad condition.

The police came after half an hour. They took the bus to the police station but the driver ran away. The people of the area said that they wanted a speed breaker there.`, why: ["কী, কোথায়, কখন, কতজন: সব আছে।", "“in a bad condition” না লিখে seriously injured লিখলে ভালো হতো।"] },
      good: { text: `Seven Injured as Bus Hits Van at Kadamtali

By a staff reporter, Kadamtali

At least seven people were injured when a speeding bus hit a passenger van at Kadamtali crossing on 9 April 2027.

According to witnesses, the bus was trying to overtake a truck near the bend at about 8 am. The driver lost control and struck the van head-on. The van overturned and fell into a roadside ditch. Local people broke the windows and pulled the passengers out.

The injured were rushed to the district hospital, where two of them were in a serious condition. Police seized the bus, but its driver fled. An officer said that a case had been filed.`, why: ["প্রথম sentence-এই পুরো খবর।", "According to witnesses, seized, fled: ঠিক জায়গায় ঠিক শব্দ।", "কেন এমন হয় বারবার, সেটি আনলে আরও গভীর হতো।"] },
      top: { text: `Seven Hurt at Kadamtali Bend, Third Crash in a Month

By a staff reporter, Kadamtali

At least seven people were injured when a speeding bus struck a passenger van at the Kadamtali bend on 9 April 2027.

Witnesses said that the bus had tried to overtake a truck at about 8 am, although the bend hides the road ahead. The driver lost control, and the van rolled into a ditch. Before any ambulance arrived, shopkeepers had already broken the windows and carried the passengers to a nearby clinic. Two of them were later moved to the district hospital.

“We hear that sound every few weeks,” said Abdul Karim, who runs a tea stall beside the road. “A sign and a speed breaker would save lives.”

Police seized the bus and filed a case against the driver, who fled. The road office promised to visit the spot within a week.`, why: ["শিরোনামেই বোঝা যায় এটি একবারের ঘটনা নয়।", "লেখক নিজে মত দেননি, দোকানির মুখে বলিয়েছেন।", "had tried, had broken: কোনটি আগে ঘটেছে, পরিষ্কার।"] },
    },
  },
  {
    id: "04", title: "Relief for flood victims", level: 2,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are a local reporter of a newspaper. Write a report on the relief work done by some students for the flood victims of an area.",
      ideas: [
        { q: "কোন এলাকা, কত পরিবার?", eg: "Char Alipur, two hundred families" },
        { q: "কারা, কীভাবে জোগাড় করল?", eg: "college students, went door to door for a week" },
        { q: "কী কী দিল?", eg: "rice, lentils, safe water, medicine" },
        { q: "মানুষ কী বলল?", eg: "an old woman had eaten only puffed rice for two days" },
      ],
      openers: ["Students of ___ distributed relief among ___ flood-hit families at ___ on ___.", "A group of ___ stood beside the flood victims of ___ on ___.", OPEN[0]],
      phrases: ["flood-hit families", "distributed relief among", "went from door to door", "took shelter", "safe drinking water", "stand beside"],
      vocab: [["relief", "ত্রাণ"], ["victim", "ক্ষতিগ্রস্ত মানুষ"], ["distribute", "বিতরণ করা"], ["shelter", "আশ্রয়"], ["shortage", "অভাব"]],
    },
    models: {
      pass: { text: `Students Give Relief to Flood Victims at Char Alipur

By a local reporter, Char Alipur

Some students of Meghna College gave relief to the flood victims of Char Alipur on 22 August 2027. They helped two hundred families.

The village went under water last week. Many houses were damaged. The people took shelter in a school. They had no food and no pure water.

The students collected money from their teachers and neighbours. With that they bought rice, lentils, salt and medicine. They went there by boat and gave the things to the people. A teacher was with them. The villagers thanked the students. They said that they needed more help.`, why: ["সমস্যা, কাজ আর ফল, তিনটিই আছে।", "They দিয়ে অনেক sentence শুরু।"] },
      good: { text: `Students Stand Beside Two Hundred Flood-Hit Families

By a local reporter, Char Alipur

A group of forty students from Meghna College distributed relief among two hundred flood-hit families at Char Alipur on 22 August 2027.

The village went under water a week ago when the river broke its bank. Most families took shelter in a primary school, where food and safe drinking water soon ran short. For five days the students went from door to door and collected money. They bought rice, lentils, medicine and water bottles, and carried everything by boat.

Their teacher said that a medical team would follow next week. According to the villagers, dry clothes and fodder for the cattle were still needed.`, why: ["কারণ থেকে কাজ, তারপর এখন কী দরকার: ভালো ক্রম।", "flood-hit, ran short: সংক্ষেপে বেশি বলা।", "একজন মানুষের মুখের কথা থাকলে আরও ছুঁয়ে যেত।"] },
      top: { text: `Forty Students, Three Boats and Food for Two Hundred Families

By a local reporter, Char Alipur

Forty students of Meghna College reached the flooded village of Char Alipur in three boats on 22 August 2027 with food, medicine and safe water for two hundred families.

The river broke its bank a week ago and drove the villagers to the only two-storey building, a primary school. By the time the boats arrived, the tube-well was under water and most children had eaten nothing but puffed rice for two days.

“I did not ask their names,” said Rahela Begum, 70, holding a packet of oral saline. “They called me grandmother, and that was enough.”

The students had collected the money from shops and bus stops within five days. Before leaving, they made a list of what each family still needed. A second boat trip was planned for Friday.`, why: ["শিরোনামে সংখ্যা দিয়ে পুরো ছবি।", "Quotation-টি অনুভূতি বলে, লেখক নিজে “খুব কষ্টের” লেখেননি।", "শেষে সামনে কী হবে, তাই খবরটি সম্পূর্ণ।"] },
    },
  },
  {
    id: "05", title: "The price of daily necessities", level: 3,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are a reporter of a daily newspaper. Write a report on the rising price of essential commodities in a local market.",
      ideas: [
        { q: "কোন জিনিসের দাম কতটা বাড়ল?", eg: "onions doubled in ten days at Hatkhola market" },
        { q: "ক্রেতা কী বলছেন?", eg: "a rickshaw-puller buys half of what he did" },
        { q: "বিক্রেতা কী কারণ বলছেন?", eg: "less supply after the rain, high transport cost" },
        { q: "কর্তৃপক্ষ কী করছে?", eg: "a team checks the price lists" },
      ],
      openers: ["The prices of ___ have gone up sharply at ___ in the last ___.", "Low-income people of ___ are struggling as ___.", OPEN[2]],
      phrases: ["essential commodities", "beyond the reach of", "low-income people", "gone up sharply", "blamed … for", "monitor the market"],
      vocab: [["commodity", "পণ্য"], ["hoard", "মজুদ করা"], ["supply", "জোগান"], ["wholesale", "পাইকারি"], ["consumer", "ক্রেতা, ভোক্তা"]],
    },
    models: {
      pass: { text: `Price of Essential Things Rises at Hatkhola Market

By a staff reporter, Hatkhola

The price of essential commodities has gone up at Hatkhola market. The reporter visited the market on 3 October 2027 and talked to the people.

The price of rice, onions and oil was high. Onions were sold at double the price of last week. A rickshaw-puller said that he could not buy fish for his children. He bought only some vegetables.

The shopkeepers said that they bought the goods at a high rate from the big traders. They also said that the rain damaged many vegetables. The buyers wanted the government to take action. An officer said that they would visit the market soon.`, why: ["ক্রেতা, বিক্রেতা, কর্মকর্তা: তিন পক্ষই আছে।", "said that বারবার এসেছে, blamed, complained লেখা যেত।"] },
      good: { text: `Onion Price Doubles in Ten Days at Hatkhola

By a staff reporter, Hatkhola

The prices of essential commodities have gone up sharply at Hatkhola market in the last ten days. During a visit on 3 October 2027, onions were found selling at twice their earlier price.

Low-income people suffered most. A rickshaw-puller named Mokbul said that he had bought half a kilo of lentils instead of two. Many buyers left after asking the price.

Retailers blamed the wholesalers, while the wholesalers pointed to heavy rain and high transport costs. Some consumers, however, believed that traders were hoarding goods. An officer of the upazila said that a team would monitor the market every day.`, why: ["নির্দিষ্ট উদাহরণ: “half a kilo instead of two”।", "blamed, pointed to, believed: কে কী বলল, আলাদা শব্দে।", "কর্মকর্তার কথার পরে ফল কী হলো, তা জানা গেলে পূর্ণ হতো।"] },
      top: { text: `Families Cut Meals as Prices Climb at Hatkhola

By a staff reporter, Hatkhola

Shoppers at Hatkhola market are going home with half-empty bags as the prices of rice, oil and onions keep climbing. On 3 October 2027 onions cost twice as much as they had ten days earlier.

“I used to buy two kilos of lentils for a month,” said Mokbul Mia, a rickshaw-puller. “Today I bought half a kilo and no fish.” Several buyers asked the price, stood for a while and walked away.

Everyone had someone else to blame. Retailers spoke of greedy wholesalers, whereas the wholesalers complained about rain and transport costs. A price list, which every shop must show, was missing from most stalls.

An upazila officer fined three traders in the afternoon and said that the visits would continue until prices came down.`, why: ["দামের বদলে মানুষের ব্যাগ দিয়ে শুরু, তাই চোখে ভাসে।", "প্রতিবেদক নিজে দেখেছেন: তালিকা ঝোলানো নেই।", "নিজের রায় দেননি, তবু পাঠক বোঝেন সমস্যা কোথায়।"] },
    },
  },
  {
    id: "06", title: "A book fair", level: 1,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are a reporter of a magazine. Write a report on a book fair held in your town.",
      ideas: [
        { q: "কবে, কোথায়, কয়টি দোকান?", eg: "town hall ground, a week in February, forty stalls" },
        { q: "কারা এল, কী কিনল?", eg: "children, students, story books" },
        { q: "আর কী কী হলো?", eg: "poem reading, a talk by a writer" },
        { q: "কোন কষ্ট ছিল?", eg: "dust, too few seats" },
      ],
      openers: ["A week-long book fair ended at ___ on ___.", "Readers of all ages crowded ___ on ___ as ___.", OPEN[0]],
      phrases: ["week-long", "readers of all ages", "large crowd", "was full of", "on the last day", "cultural programme"],
      vocab: [["publisher", "প্রকাশক"], ["discount", "ছাড়"], ["crowded", "ভিড়ে ঠাসা"], ["novel", "উপন্যাস"], ["recite", "আবৃত্তি করা"]],
    },
    models: {
      pass: { text: `Book Fair Held in Sonapur Town

By a staff reporter, Sonapur

A book fair was held in Sonapur town from 15 February to 21 February 2027. It was held on the ground of the town hall. There were forty stalls in the fair.

Many people came every day. Children bought story books and students bought novels. Some shops gave a discount. In the evening there was a cultural programme. Local singers sang and some students recited poems.

A famous writer came on the last day. He talked about the importance of reading. The visitors were very glad. The only problem was dust, because the ground was dry. The fair closed at nine that night.`, why: ["তথ্য ঠিকঠাক, ক্রমও ঠিক।", "Many people, very glad: আরও নির্দিষ্ট হতে পারত।"] },
      good: { text: `Week-Long Book Fair Ends in Sonapur

By a staff reporter, Sonapur

A week-long book fair ended on the town hall ground of Sonapur on 21 February 2027. Forty publishers took part, and readers of all ages crowded the stalls every evening.

Story books for children sold best, while college students looked for novels at a discount. A poem written on the spot could be pinned to a wall of white cloth, and by the last day the cloth was full.

Each evening ended with songs and recitation. On the closing day a local writer told the audience that a town without books was a house without windows. Visitors complained only about the dust and the few seats.`, why: ["সাদা কাপড়ে কবিতার কথাটি মেলাটিকে আলাদা করে।", "ভালো আর খারাপ, দুই দিকই আছে।", "কত বই বিক্রি হলো বা পরের মেলার খবর থাকলে পূর্ণ হতো।"] },
      top: { text: `A Wall of Poems Closes Sonapur Book Fair

By a staff reporter, Sonapur

When the lights went out on the town hall ground of Sonapur on 21 February 2027, a long white cloth covered with handwritten poems was the last thing to come down. It marked the end of a week-long book fair.

Forty publishers had set up stalls. Story books for children sold best, whereas older visitors asked for history. According to the organisers, the crowd doubled after school groups were offered free entry to the reading corner.

“I came to look and went home with five books,” said Nusrat, a student of class nine.

Not everything went well, however. Dust troubled the visitors, and there were hardly thirty seats. The organisers said that next year’s fair would move to the college field, which has grass and shade.`, why: ["শেষ মুহূর্তের একটি দৃশ্য দিয়ে শুরু।", "whereas, however: তুলনা আর উল্টো কথা।", "সমস্যার সঙ্গে সমাধানের খবরও আছে।"] },
    },
  },
  {
    id: "07", title: "Awareness against dengue", level: 2,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are a college reporter. Write a report on a dengue awareness campaign in your area.",
      ideas: [
        { q: "কারা, কবে, কোন এলাকায়?", eg: "students and the ward office, 10 July 2027, Ward 4" },
        { q: "কী কী কাজ করল?", eg: "rally, leaflets, emptied pots and tyres" },
        { q: "কেন দরকার ছিল?", eg: "several families had fever last month" },
        { q: "ডাক্তার কী বললেন?", eg: "do not let water stand for three days" },
      ],
      openers: ["A dengue awareness campaign was held at ___ on ___.", "Students of ___ went from house to house in ___ on ___ to ___.", OPEN[0]],
      phrases: ["awareness campaign", "standing water", "breeding places", "went from house to house", "distributed leaflets", "joined hands with"],
      vocab: [["awareness", "সচেতনতা"], ["mosquito", "মশা"], ["breed", "বংশ বাড়ানো"], ["leaflet", "প্রচারপত্র"], ["prevent", "ঠেকানো"]],
    },
    models: {
      pass: { text: `Dengue Awareness Campaign Held in Ward Four

By the college reporter, Rupnagar

A dengue awareness campaign was held in Ward Four of Rupnagar on 10 July 2027. The students of Rupnagar College and the ward office arranged it.

The campaign started with a rally at nine in the morning. The students carried posters in their hands. After the rally they went to many houses and gave leaflets. They told the people to clean their yards. They also removed water from old pots and tyres.

A doctor spoke at the end. He said that the mosquito lays eggs in clean water. He told everyone to use a net and to go to the hospital for fever.`, why: ["কাজগুলো ক্রমে বলা হয়েছে।", "কত বাড়ি, কত মানুষ: একটি সংখ্যা থাকলে জোর পেত।"] },
      good: { text: `Students Go House to House to Fight Dengue

By the college reporter, Rupnagar

Students of Rupnagar College joined hands with the ward office on 10 July 2027 to make the people of Ward Four aware of dengue.

After a short rally, ten teams went from house to house with leaflets. They emptied flower pots, old tyres and broken buckets, where mosquitoes breed in standing water. By noon the teams had visited about three hundred homes.

Several families in the ward had suffered from fever last month, so many residents joined the work. A doctor from the health complex advised them not to let water stand for more than three days. He also asked patients to see a doctor early.`, why: ["কেন এই কাজ, তার কারণ আছে।", "সংখ্যা আর জায়গা নির্দিষ্ট।", "একজন বাসিন্দার কথা থাকলে আরও জীবন্ত হতো।"] },
      top: { text: `Three Hundred Homes Checked in Dengue Drive

By the college reporter, Rupnagar

Armed with buckets and brushes, a hundred students of Rupnagar College checked three hundred homes in Ward Four on 10 July 2027 as part of a dengue awareness campaign.

The ward had seen several cases of fever in June. Instead of only handing out leaflets, the students showed each family where mosquitoes breed. They found standing water in flower pots, in tyres and, most often, in the tray behind the refrigerator.

“I clean my yard every morning, but nobody had told me about that tray,” said Shirin Akter, a housewife.

A doctor from the health complex reminded the residents that water should never stand for more than three days. The ward office said that the same teams would return after two weeks to see what had changed.`, why: ["ফ্রিজের ট্রে: ছোট একটি তথ্যই পাঠকের কাজে লাগে।", "Quotation প্রমাণ করে অভিযানটি কাজে দিয়েছে।", "শেষ sentence-এ পরের ধাপ, তাই খবর থেমে যায় না।"] },
    },
  },
  {
    id: "08", title: "Load shedding", level: 3,
    paper: {
      kind: "report", words, minutes: 15, plan: PLAN,
      ask: "Suppose you are a local correspondent of a daily newspaper. Write a report on the sufferings of the people caused by load shedding in your area.",
      ideas: [
        { q: "কবে থেকে, দিনে কতবার?", eg: "since the first week of May, six or seven times a day" },
        { q: "কার কী কষ্ট?", eg: "examinees, mills, a small clinic" },
        { q: "রাতে কী হয়?", eg: "students read by candle, shops close early" },
        { q: "বিদ্যুৎ অফিস কী বলে?", eg: "half of the demand is supplied" },
      ],
      openers: ["The people of ___ have been suffering from frequent load shedding since ___.", "Frequent power cuts have brought life to a halt at ___ since ___.", OPEN[2]],
      phrases: ["frequent power cuts", "come to a halt", "examinees", "suffer a great deal", "supply of electricity", "bear the loss"],
      vocab: [["frequent", "ঘন ঘন"], ["demand", "চাহিদা"], ["generator", "জেনারেটর"], ["disrupt", "ব্যাহত করা"], ["voltage", "ভোল্টেজ"]],
    },
    models: {
      pass: { text: `People of Baliadanga Suffer from Load Shedding

By a local correspondent, Baliadanga

The people of Baliadanga have been suffering from load shedding since 2 May 2027. The electricity goes away six or seven times a day.

The students suffered most because their examination was near. They studied by the light of candles. The owners of the shops closed early and lost money. A rice mill also stopped for some hours every day. In the hospital the patients felt very hot.

Some people went to the electricity office and talked to an officer. He said that the supply was less than the demand. He told them that the problem would be solved soon.`, why: ["কষ্টগুলো আলাদা আলাদা মানুষের, ভালো।", "goes away-এর বদলে power cuts লিখলে ঠিক ভাষা হতো।"] },
      good: { text: `Frequent Power Cuts Disrupt Life at Baliadanga

By a local correspondent, Baliadanga

Frequent load shedding has disrupted life at Baliadanga since 2 May 2027. Residents said that the power failed six or seven times a day, often for more than an hour.

Examinees suffered a great deal, as most of the cuts came after dusk. A rice mill in the bazaar ran only four hours a day, and its owner sent ten workers home. At the local clinic, nurses kept vaccines in a box of ice.

An officer of the electricity office said that the area received only half of its demand. He hoped that the supply would improve after a new line was joined next week.`, why: ["প্রতিটি কষ্টের সঙ্গে একটি নির্দিষ্ট ছবি।", "কারণ আর সমাধান, দুটিই কর্মকর্তার মুখে।", "একজন পরীক্ষার্থীর নিজের কথা থাকলে আরও ভালো।"] },
      top: { text: `Baliadanga Reads by Candle as Power Fails Seven Times a Day

By a local correspondent, Baliadanga

Load shedding has forced the people of Baliadanga to plan their days around the power cuts since 2 May 2027. The supply fails six or seven times a day, and seldom returns within the hour.

“I wake up at three, because that is when the fan works,” said Imran, who will sit for his examination next month. His neighbours have the same routine.

Business has been hit as well. A rice mill in the bazaar ran only four hours a day, while tailors lost their orders to the next town. Meanwhile, nurses at the clinic saved their vaccines in a box of ice.

The electricity office admitted that the area received half of what it needed. A new line was to be joined on 20 May, an officer said, and the cuts would then become shorter.`, why: ["একজন ছাত্রের রুটিন পুরো সমস্যাটি দেখায়।", "admitted: said-এর চেয়ে বেশি বলে।", "প্রতিটি paragraph-এ একটিই দিক: মানুষ, ব্যবসা, সমাধান।"] },
    },
  },
];
