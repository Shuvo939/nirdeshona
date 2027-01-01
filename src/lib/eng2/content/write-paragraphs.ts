import type { WriteTopic } from "@/lib/course-kit/write";

/* The writing studio, question 15: paragraphs (10 marks). Two topics of each sort (listing, story, compare, cause), three model answers each, all our own. */
const words: [number, number] = [110, 200];
const plan = (body: { part: string; say: string }[]) => [{ part: "Topic sentence", say: "প্রথম sentence-এ পুরো paragraph-এর মূল কথা" }, ...body, { part: "শেষ sentence", say: "মূল কথাটি নতুন শব্দে, বা একটি ছোট সিদ্ধান্ত" }];
export const LIST = plan([{ part: "প্রথম দিক", say: "First of all … আর একটি উদাহরণ" }, { part: "দ্বিতীয় দিক", say: "Besides / In addition …" }, { part: "তৃতীয় দিক", say: "Another … / Moreover …" }]);
export const STORY = plan([{ part: "শুরু", say: "কবে, কোথায়, কে" }, { part: "ঘটনা", say: "ক্রমে: then, after that, suddenly" }, { part: "মোড়", say: "সবচেয়ে মনে রাখার মুহূর্ত, একটু থামো" }]);
export const COMPARE = plan([{ part: "প্রথম তুলনা", say: "একটি দিক নিয়ে দুটিকেই বলো" }, { part: "দ্বিতীয় তুলনা", say: "আরেকটি দিক: whereas, while" }, { part: "মিল বা উল্টো কথা", say: "However, both …" }]);
export const CAUSE = plan([{ part: "কারণ", say: "দুটি বা তিনটি: One reason is … because …" }, { part: "ফল", say: "As a result …, so …" }, { part: "কী করা যায়", say: "একটি বা দুটি বাস্তব কাজ" }]);

export const PARAGRAPH_TOPICS: WriteTopic[] = [
  {
    id: "01", title: "The benefits of reading books", level: 1,
    paper: {
      kind: "paragraph", sort: "listing", words, minutes: 20, plan: LIST,
      ask: "Write a paragraph listing the benefits of reading books.",
      ideas: [
        { q: "বই পড়ে তুমি কী কী পাও?", eg: "new words, new places, calm mind" },
        { q: "একটি উদাহরণ, তোমার নিজের?", eg: "a sea story read in a village far from the sea" },
        { q: "ফোনের সঙ্গে পার্থক্য কী?", eg: "a book asks for attention" },
        { q: "শেষে কী বলবে?", eg: "ten pages a day is enough to begin" },
      ],
      openers: ["Reading books benefits us in ___ ways.", "A good book gives us more than ___.", "Of all our habits, reading is ___."],
      phrases: ["first of all", "in addition", "another benefit is", "for example", "broaden our mind", "make a habit of"],
      vocab: [["broaden", "প্রসারিত করা"], ["imagination", "কল্পনা"], ["vocabulary", "শব্দভান্ডার"], ["concentration", "মনোযোগ"], ["companion", "সঙ্গী"]],
    },
    models: {
      pass: { text: `Reading books is a very good habit and it helps us in many ways. First of all, it gives us knowledge. We can learn about history, science and different countries from books. Secondly, reading increases our stock of words. If a student reads English stories regularly, he can write English better. Another benefit is that books give us pleasure. When we feel sad or bored, a good story can make us happy. Besides, reading keeps us away from bad company and from using the phone all day. A book is like a true friend because it never leaves us. We should choose good books and avoid bad ones. So everyone should read some pages every day. If we do this from childhood, we will become better people in future.`, why: ["চারটি সুবিধা, প্রতিটির আগে সংযোগ শব্দ আছে।", "উদাহরণগুলো সাধারণ, নিজের দেখা কিছু নেই।"] },
      good: { text: `Reading books benefits us in several ways, both in the examination hall and outside it. First of all, it adds to our knowledge. A student in a small village can learn about the bottom of the sea without ever leaving home. In addition, books teach us how words are used, so our own writing slowly improves. Another benefit is concentration. A phone changes its picture every few seconds, but a novel asks us to stay with one thought for an hour. Moreover, stories let us live the life of other people. We understand a fisherman, a queen or a lonely child, and we become kinder to those around us. Books are cheap, too, for one copy can serve a whole class. Those who read a little every day are never truly alone.`, why: ["প্রতিটি সুবিধার সঙ্গে একটি ছবি বা তুলনা।", "শেষ sentence-টি মনে থাকে।", "কয়েকটি sentence একই মাপের, একটি খুব ছোট sentence থাকলে ছন্দ আসত।"] },
      top: { text: `A good book gives us far more than answers for an examination. First of all, it takes us where a bus ticket cannot. I read about the open sea in a village that is a day’s journey from any coast, and I still remember the taste of salt in that story. Books also build our language quietly. Nobody notices the day a new word settles in the mind, but one morning it is there, ready for use. Another gift is patience. While a phone hurries us from one picture to the next, a novel asks us to wait, wonder and guess. Above all, stories teach us to stand in another person’s shoes, which no textbook can test. Reading does not demand much in return: a quiet corner, ten pages a day and a borrowed copy. For so small a price, there is hardly a better bargain.`, why: ["নিজের একটি স্মৃতি আছে, তাই লেখাটি অন্য কারও মতো নয়।", "ছোট আর বড় sentence মিশে ছন্দ এসেছে: “Another gift is patience.”", "শুরুর “gives us” আর শেষের “bargain” এক সুতোয় বাঁধা।"] },
    },
  },
  {
    id: "02", title: "Ways to learn English well", level: 1,
    paper: {
      kind: "paragraph", sort: "listing", words, minutes: 20, plan: LIST,
      ask: "Write a paragraph on how a student can learn English well.",
      ideas: [
        { q: "প্রতিদিন কী করা যায়?", eg: "ten new words in sentences, a short news clip" },
        { q: "কথা বলার ভয় কীভাবে যায়?", eg: "talk to a friend, or to the mirror" },
        { q: "ভুল হলে কী করবে?", eg: "keep a notebook of my own mistakes" },
        { q: "কোনটি সবচেয়ে কাজের?", eg: "a little every day" },
      ],
      openers: ["There are several simple ways to ___.", "Learning English well is less a matter of ___ than of ___.", "Anyone can learn English if ___."],
      phrases: ["to begin with", "in addition", "listen to", "without fear of mistakes", "practise regularly", "little by little"],
      vocab: [["fluently", "সাবলীলভাবে"], ["pronunciation", "উচ্চারণ"], ["regularly", "নিয়মিত"], ["hesitate", "ইতস্তত করা"], ["improve", "উন্নতি করা"]],
    },
    models: {
      pass: { text: `English is an international language and there are many ways to learn it well. First of all, a student should learn new words every day and use them in sentences. Secondly, he should listen to English news and conversations. It will make his pronunciation better. He should also read English newspapers and easy story books. Besides, speaking is very important. Many of us feel shy because we may make mistakes. We should not be afraid of mistakes. We can talk with our friends in English for some minutes every day. In addition, we should write something daily, such as a diary. Grammar is necessary, but only memorising the rules is not enough. If a student practises in this way for a year, he will surely be able to use English easily.`, why: ["শোনা, বলা, পড়া, লেখা: চারটিই আছে।", "should অনেকবার এসেছে, পড়তে উপদেশের তালিকা মনে হয়।"] },
      good: { text: `Learning English well depends less on talent than on small daily habits. To begin with, a student can collect five new words a day and put each of them into a sentence about his own life. Words learnt in this way stay longer than words copied from a list. He should also listen to something short, such as a weather report, and repeat it aloud. Speaking needs courage in addition to practice. Two friends who agree to speak only English on their way to college will lose their fear within a month. Another useful habit is keeping a notebook of one’s own mistakes, because the same error comes back again and again. Finally, reading stories shows how grammar works without naming the rules. A little every day does more than a whole night before the examination.`, why: ["প্রতিটি পরামর্শে “কীভাবে” বলা আছে।", "শুরু আর শেষ sentence-এ একই কথা: রোজ অল্প।", "একটি সত্যিকারের অভিজ্ঞতা থাকলে আরও বিশ্বাসযোগ্য হতো।"] },
      top: { text: `Anyone can learn English if he stops treating it as a subject and starts using it as a tool. First of all, the ear must be trained. Five minutes of news every morning, repeated aloud, will teach more pronunciation than a chapter of rules. Words need company as well. “Umbrella” is soon forgotten, but “I left my umbrella on the bus” stays for years. Next comes the hardest part, which is speaking badly without shame. My cousin and I spoke broken English over tea for a whole winter, and by spring it was no longer broken. In addition, every learner should keep a small book of his own mistakes, for it is the only grammar book written entirely for him. None of this costs money or needs a special teacher. What it needs is a fixed time, every single day, even when nobody is watching.`, why: ["প্রথম sentence-এই একটি পরিষ্কার মত: বিষয় নয়, হাতিয়ার।", "umbrella-র উদাহরণ নিয়মটি নিজেই দেখিয়ে দেয়।", "“the only grammar book written entirely for him”: চেনা পরামর্শ, নতুন ভাষায়।"] },
    },
  },
  {
    id: "03", title: "A journey on a rainy day", level: 2,
    paper: {
      kind: "paragraph", sort: "story", words, minutes: 20, plan: STORY,
      ask: "Write a paragraph narrating a journey on a rainy day.",
      ideas: [
        { q: "কোথায় যাচ্ছিলে, কার সঙ্গে?", eg: "to my uncle's house by boat, with my sister" },
        { q: "বৃষ্টি কখন নামল?", eg: "in the middle of the river" },
        { q: "সবচেয়ে মনে রাখার মুহূর্ত?", eg: "the boatman sang to calm us" },
        { q: "শেষে কী মনে হলো?", eg: "I was wet, but I did not want it to end" },
      ],
      openers: ["Last ___, I set out for ___ with ___.", "The sky was already dark when ___.", "I had never been afraid of rain until ___."],
      phrases: ["set out for", "all of a sudden", "within minutes", "take shelter", "at last", "soaked to the skin"],
      vocab: [["drizzle", "গুঁড়ি গুঁড়ি বৃষ্টি"], ["slippery", "পিচ্ছিল"], ["thunder", "বজ্রধ্বনি"], ["shelter", "আশ্রয়"], ["muddy", "কাদায় ভরা"]],
    },
    models: {
      pass: { text: `Last July I made a journey to my uncle’s house on a rainy day with my younger sister. We started at nine in the morning by a van. The sky was cloudy at first but there was no rain. After half an hour it began to rain heavily. The road became muddy and the van could not go fast. Then we stopped under a big tree near a tea stall. The owner of the stall was a kind man. He gave us hot tea and a towel. My sister was afraid of the thunder. I held her hand and told her a story. After an hour the rain became less and we started again. At last we reached the house at noon. Our clothes were wet but we were happy. I will never forget that day.`, why: ["ঘটনার ক্রম পরিষ্কার: then, after, at last।", "শেষ sentence-টি সবাই লেখে, নিজের কিছু দিলে ভালো হতো।"] },
      good: { text: `Last July my sister and I set out for our uncle’s village under a sky the colour of slate. For the first half hour only a light drizzle fell, and we laughed at it. Then, all of a sudden, the wind changed and the rain came down like a curtain. Within minutes the road was a stream, and our van stuck fast in the mud. The driver pointed to a tea stall, so we ran. An old man made room for us beside his stove and would not take any money for the tea. When thunder shook the tin roof, my sister counted the seconds aloud to hide her fear. After an hour the sky cleared, and we all pushed the van together. We reached the village late, wet and covered with mud. My aunt was angry, but I was secretly sorry that it was over.`, why: ["দেখা, শোনা, ছোঁয়া: পাঠক জায়গাটিতে ঢুকে পড়েন।", "সেকেন্ড গোনার ছোট ঘটনাটি ভয়কে দেখায়, বলে না।", "মোড়টি আরও একটু ধীরে বলা যেত।"] },
      top: { text: `I had never been afraid of rain until the afternoon it met us in the middle of the Meghna. My sister and I had set out for our uncle’s village at noon, when the river lay flat and shining. After an hour the light went out of the sky. Then the first drops fell, heavy as coins, and the far bank disappeared. The boat began to rock. My sister gripped my wrist so hard that her nails left marks. Suddenly the old boatman started to sing, not loudly, but as if he were alone and in no hurry. Nobody spoke. We listened to him instead of the thunder, and I noticed that his hands never stopped working. When the song ended, a line of palm trees was in front of us. We stepped onto the mud, soaked and silent. Since that day I have loved the sound of rain, for somewhere inside it I can still hear him.`, why: ["প্রথম sentence-এই জায়গা, সময় আর ভয়।", "গানের মুহূর্তে লেখা ধীর হয়েছে, সেখানেই গল্পের প্রাণ।", "শেষ sentence শুরুর ভয়টিকে বদলে দেয়: বৃত্ত পূর্ণ হলো।"] },
    },
  },
  {
    id: "04", title: "A village fair I visited", level: 2,
    paper: {
      kind: "paragraph", sort: "story", words, minutes: 20, plan: STORY,
      ask: "Write a paragraph narrating your visit to a village fair.",
      ideas: [
        { q: "কবে, কার সঙ্গে গেলে?", eg: "first day of Boishakh, with grandfather" },
        { q: "কী দেখলে, শুনলে, খেলে?", eg: "clay horses, flute, hot jilapi" },
        { q: "কোন একটি মুহূর্ত মনে আছে?", eg: "I lost him in the crowd for ten minutes" },
        { q: "কী নিয়ে ফিরলে?", eg: "a clay bird that whistles" },
      ],
      openers: ["On the first day of ___, I went to ___ with ___.", "We could hear the fair before ___.", "I was ___ years old when I first saw ___."],
      phrases: ["under a banyan tree", "from far away", "in the crowd", "bargain with", "after a while", "on our way back"],
      vocab: [["merry-go-round", "নাগরদোলা"], ["potter", "কুমার"], ["crowd", "ভিড়"], ["bargain", "দরদাম করা"], ["handicraft", "হস্তশিল্প"]],
    },
    models: {
      pass: { text: `On the first day of Boishakh I visited a village fair with my grandfather. It was held under a big banyan tree near the river. We reached there at four in the afternoon. There were many shops of toys, sweets and clay pots. First we ate hot jilapi from a small shop. Then I rode on the merry-go-round with some other boys. After that we watched a puppet show and everybody laughed. Suddenly I could not find my grandfather in the crowd. I was afraid and I began to cry. After ten minutes he found me near the flute seller. He bought me a clay bird and I became happy again. We came back home in the evening. I enjoyed the fair very much and I want to go there every year.`, why: ["ঘটনা ক্রমে আছে, একটি মোড়ও আছে।", "হারিয়ে যাওয়ার মুহূর্তটি তিন sentence-এই শেষ, একটু থামলে ভালো হতো।"] },
      good: { text: `We could hear the fair before we could see it, for a drum was beating somewhere behind the banyan trees. It was the first day of Boishakh, and my grandfather held my hand tightly. At first I saw only legs and baskets. Then the crowd opened, and there were clay horses, red ribbons and a mountain of hot jilapi. We watched a potter turn a lump of mud into a jar within a minute. After a while I stopped to look at a flute seller, and when I turned round, my grandfather was gone. I called him twice, but the drum was louder than my voice. Then a familiar hand touched my shoulder. He had been standing there all the time, smiling. On our way back he bought me a clay bird. It still whistles when I blow into its tail.`, why: ["শব্দ দিয়ে শুরু, তাই পাঠক কৌতূহলী হন।", "একটি ভয়ের মুহূর্ত আর তার সুন্দর শেষ।", "ভিড়ের মধ্যে কী ভাবছিল, এক sentence-এ থাকলে আরও গভীর হতো।"] },
      top: { text: `I was six when I learnt at a village fair how large the world is. My grandfather had brought me there on the first day of Boishakh, carrying me over the last muddy field on his shoulders. From that height I saw everything at once: kites, clay tigers, a man selling flutes that grew from a pole like leaves. Later, on the ground, I saw only knees. I let go of his hand to touch a wooden horse, and when I looked up, every white beard belonged to a stranger. No tears came at first. I stood very still, because he had once told me that a lost calf should wait. After a time that felt like a year, I heard my name in his voice. He had also been waiting, beside the horse. That evening he bought me the horse, though it cost too much. It stands on my desk today, and it has never moved an inch.`, why: ["প্রথম sentence-এই একটি বড় ভাবনা, ছোট শিশুর চোখে।", "“every white beard belonged to a stranger”: ভয় না বলে দেখানো।", "হারানো বাছুরের কথা আর স্থির ঘোড়া শেষে মিলে যায়।"] },
    },
  },
  {
    id: "05", title: "City life and village life", level: 2,
    paper: {
      kind: "paragraph", sort: "compare", words, minutes: 20, plan: COMPARE,
      ask: "Write a paragraph comparing city life and village life.",
      ideas: [
        { q: "কোন তিনটি দিক নিয়ে তুলনা করবে?", eg: "air, facilities, neighbours" },
        { q: "শহরে কোনটি ভালো?", eg: "hospitals, colleges, work" },
        { q: "গ্রামে কোনটি ভালো?", eg: "fresh air, people know each other" },
        { q: "তোমার সিদ্ধান্ত?", eg: "each needs something from the other" },
      ],
      openers: ["City life and village life differ mainly in ___.", "People often dream of ___, but ___.", "A morning in the city begins with ___, whereas ___."],
      phrases: ["on the other hand", "whereas", "in contrast", "both have their own", "as far as … is concerned", "lack of"],
      vocab: [["facility", "সুবিধা"], ["polluted", "দূষিত"], ["peaceful", "শান্ত"], ["opportunity", "সুযোগ"], ["neighbour", "প্রতিবেশী"]],
    },
    models: {
      pass: { text: `City life and village life are different from each other in many ways. In the city there are good schools, hospitals and markets. On the other hand, the village has few of these things. People of the city get gas, water and electricity easily, but villagers often face load shedding. However, the air of the village is fresh, while the air of the city is full of smoke. City roads are noisy and there are traffic jams every day. The village is quiet and beautiful. People in the village know one another and help in danger. In the city, a man does not know his next door neighbour. City people have more chances of getting a job. Both have good and bad sides. I like the village more because I can live there in peace.`, why: ["সুবিধা, বাতাস, মানুষ, কাজ: চারটি দিক এসেছে।", "দিকগুলো এলোমেলো, একটির পর একটি সাজালে জোর বাড়ত।"] },
      good: { text: `City life and village life differ mainly in comfort, in nature and in the way people live together. As far as comfort is concerned, the city is ahead. Good hospitals and colleges stand within a few miles, whereas a villager may travel half a day to see a specialist. Nature, however, is kinder to the village. A farmer wakes to clean air and birdsong, while a city child wakes to horns and dust. The greatest contrast lies in human relations. If a roof is blown away in a village, neighbours arrive before the family can call them. In a tall city building, on the other hand, people may share a wall for years without sharing a cup of tea. Neither life is perfect. A wise country would carry hospitals to the village and trees to the city.`, why: ["প্রথম sentence-এই তিনটি দিক, তারপর সেই ক্রমেই তুলনা।", "প্রতিটি দিকে দুই পাশই আছে, একপেশে নয়।", "নিজের দেখা একটি ঘটনা থাকলে আরও আপন লাগত।"] },
      top: { text: `A morning in the city begins with a horn, whereas a morning in the village begins with a rooster, and the difference does not end there. The city offers choice. Within an hour a person can reach a university, a heart specialist or a new job. A villager has fewer doors to knock on, but he usually knows who will open them. Speed is another contrast. City people walk as if they were late even on holidays, while in the village the bus itself waits for an old woman with her hens. Yet we should not paint one side gold and the other grey. The village has its loneliness for the young, who watch their friends leave one by one, and the city has its kindness, which appears in every flooded street. Both are home to somebody. What we need is not to choose between them but to shorten the distance.`, why: ["দুটি শব্দ দিয়ে শুরু: হর্ন আর মোরগ, তুলনাটি শোনা যায়।", "চেনা ধারণাকে প্রশ্ন করেছে: “we should not paint one side gold”।", "শেষে পক্ষ না নিয়ে একটি নতুন কথা।"] },
    },
  },
  {
    id: "06", title: "Online class and classroom", level: 3,
    paper: {
      kind: "paragraph", sort: "compare", words, minutes: 20, plan: COMPARE,
      ask: "Write a paragraph comparing online classes with classroom learning.",
      ideas: [
        { q: "অনলাইনে কী সুবিধা?", eg: "no travel, can watch again" },
        { q: "শ্রেণিকক্ষে কী আছে, যা অনলাইনে নেই?", eg: "friends, teacher sees my face" },
        { q: "কার জন্য কোনটি কঠিন?", eg: "weak internet in villages" },
        { q: "তোমার সিদ্ধান্ত?", eg: "use both" },
      ],
      openers: ["Online classes and classroom learning have the same goal, but ___.", "An online class saves ___, whereas ___.", "The difference between ___ and ___ is not ___."],
      phrases: ["face to face", "at one’s own pace", "on the other hand", "in contrast", "depend on", "a combination of both"],
      vocab: [["interaction", "পারস্পরিক যোগাযোগ"], ["distraction", "মনোযোগ নষ্ট করে এমন কিছু"], ["recorded", "ধারণ করা"], ["attentive", "মনোযোগী"], ["access", "পাওয়ার সুযোগ"]],
    },
    models: {
      pass: { text: `Online classes and classroom learning are two ways of education and they are not the same. In an online class a student can learn from home. He does not need to travel, so it saves time and money. On the other hand, in a classroom he has to go to college every day. However, he can meet his teachers and friends there. Online students can watch a recorded lesson again, but classroom students cannot. In the classroom a teacher can see who is not attentive, while in the online class many students play games on the phone. A good internet connection is needed for the online one, and many villages do not have it. Practical work is also difficult at home. Both are useful for us. I think classroom learning is better, but we can use the other when it is necessary.`, why: ["দুই পক্ষের সুবিধা-অসুবিধা আছে।", "প্রায় প্রতিটি sentence একই মাপের, আর শেষ মতটি আগের কথা থেকে জোরালো হয়ে আসেনি।"] },
      good: { text: `Online classes and classroom learning have the same goal, but they ask different things of a student. An online lesson is flexible. A learner can stop it, go back and hear a difficult part three times, whereas a classroom teacher cannot be rewound. It also saves the cost of travel. In contrast, the classroom gives something that no screen can carry: a teacher who notices a puzzled face, and friends who ask the question one was too shy to ask. Discipline is another difference. At home, nobody sees whether the camera hides a sleeping student, while a bell and a bench keep the class awake. Besides, a poor connection can shut a village student out of an online lesson completely. Therefore, the wise way is to learn new ideas in class and to use recorded lessons for revision.`, why: ["প্রতিটি দিকে দুটিকে পাশাপাশি রাখা।", "শেষ সিদ্ধান্তটি আগের যুক্তি থেকেই আসে।", "নিজের একটি ক্লাসের অভিজ্ঞতা থাকলে আরও জীবন্ত হতো।"] },
      top: { text: `An online class saves the journey to college, whereas a classroom makes the journey worthwhile. This is, in short, the whole difference. On a screen a lesson waits for us. It can be paused for dinner, repeated at midnight and watched by a girl whose college is twenty miles away. The classroom waits for nobody, yet it gives back what the screen quietly takes away. There a teacher reads our faces before we raise a hand, and a joke from the last bench may explain a poem better than the notes. Attention also behaves differently in the two places. At home it leaks through every notification, while in class forty people guard one another’s silence without knowing it. However, neither can replace the learner’s own effort. The best student I know uses the screen to repeat and the classroom to ask, and wastes neither.`, why: ["প্রথম sentence-টিই পুরো তুলনা, ছোট আর ধারালো।", "“a lesson waits for us” আর “waits for nobody”: একই শব্দে দুই দিক বাঁধা।", "শেষে নিয়ম নয়, একজন মানুষের উদাহরণ।"] },
    },
  },
  {
    id: "07", title: "Deforestation: causes and effects", level: 2,
    paper: {
      kind: "paragraph", sort: "cause", words, minutes: 20, plan: CAUSE,
      ask: "Write a paragraph on the causes and effects of deforestation.",
      ideas: [
        { q: "মানুষ কেন গাছ কাটে?", eg: "land for houses, fuel, furniture, brick fields" },
        { q: "তাতে কী হয়?", eg: "soil washes away, less rain, animals lose homes" },
        { q: "নিজের এলাকায় কী দেখেছ?", eg: "the hill behind the school slid in the rains" },
        { q: "কী করা যায়?", eg: "plant two for one, use other fuel" },
      ],
      openers: ["Deforestation means ___, and it happens mainly because ___.", "A forest that took ___ years to grow can disappear ___.", "When a tree falls, ___."],
      phrases: ["one of the main causes", "as a result", "leads to", "due to", "cut down", "strike a balance"],
      vocab: [["erosion", "ক্ষয়"], ["fertile", "উর্বর"], ["habitat", "প্রাণীর বাসস্থান"], ["landslide", "ভূমিধস"], ["timber", "কাঠ"]],
    },
    models: {
      pass: { text: `Deforestation means cutting down trees in large numbers, and it is a serious problem in our country. There are many causes behind it. People cut trees because they need land for houses and crops. They also use wood as fuel and make furniture with it. Some dishonest men steal trees from the forest to earn money. The effects are very harmful. As a result of deforestation, the soil becomes weak and it is washed away by rain. The rainfall becomes less, so farmers cannot grow crops well. Wild animals lose their homes and some of them die. The weather is also becoming hotter day by day. To solve this problem, we should plant more trees and stop cutting them without reason. The government should punish the people who steal wood. If we save trees, trees will save us.`, why: ["কারণ আগে, ফল পরে, শেষে সমাধান: সাজানো ঠিক।", "কারণ আর ফলের মধ্যে সুতো নেই, তালিকার মতো লাগে।"] },
      good: { text: `Deforestation happens mainly because we count the price of timber but not the price of losing a tree. As the population grows, forests are cleared for houses, roads and crops. Many poor families also depend on wood for cooking, and brick fields burn it by the truckload. The effects reach far beyond the forest. Since roots hold the soil together, a bare hill slides down in the first heavy rain. Rivers fill with this mud and, as a result, overflow their banks more easily. Birds and monkeys lose their habitat, so they come to the villages and damage crops. Summers grow hotter due to the loss of shade. The cure is not to stop using wood but to grow more than we use. If each family planted two trees for every one it cut, the balance would slowly return.`, why: ["কারণ থেকে ফল ধাপে ধাপে: শিকড়, পাহাড়, নদী, বন্যা।", "Since, as a result, so, due to: চার রকম সংযোগ।", "শুরুর “price” কথাটি শেষে ফিরলে আরও সুন্দর হতো।"] },
      top: { text: `When a tree falls, the noise lasts a few seconds, but the effects last for years. We cut forests because our needs are near and their value seems far away. A hungry family wants land this season, and a brick field wants fuel tonight. The bill, however, always arrives. Without roots, soil has nothing to hold it, so the first heavy rain carries it into the river. The river then grows shallow and, as a result, enters our houses in August. Meanwhile, the clouds pass over the bare land without stopping, and the next crop dries in the field. Therefore the farmer who cleared the forest for food may end up with less of it. Punishing thieves is necessary, but it is not enough. Cheap cooking gas, fair wages for forest guards and two saplings for every tree would touch the cause itself. A forest cannot send us a warning; it only stops answering.`, why: ["প্রতিটি ফল পরের ফলের কারণ হয়েছে, শিকলের মতো।", "ঘুরে ফিরে কৃষকের কাছেই ক্ষতি: যুক্তিটি চমকে দেয়।", "সমাধান সরাসরি কারণটিকে ধরে, শুধু “গাছ লাগাও” নয়।"] },
    },
  },
  {
    id: "08", title: "Traffic jam: causes and effects", level: 1,
    paper: {
      kind: "paragraph", sort: "cause", words, minutes: 20, plan: CAUSE,
      ask: "Write a paragraph on the causes and effects of traffic jam in big cities.",
      ideas: [
        { q: "যানজট কেন হয়?", eg: "too many cars, narrow roads, parking anywhere" },
        { q: "কার কী ক্ষতি?", eg: "ambulance stuck, students late" },
        { q: "তুমি কী দেখেছ?", eg: "two hours for five miles" },
        { q: "কী করলে কমবে?", eg: "better buses, strict signals" },
      ],
      openers: ["Traffic jam in our big cities is caused by ___.", "It often takes ___ to go ___ in ___ because ___.", "Nobody plans a traffic jam, but ___."],
      phrases: ["one reason is", "because of", "as a result", "break the rules", "come to a standstill", "public transport"],
      vocab: [["congestion", "ভিড়, জট"], ["pedestrian", "পথচারী"], ["footpath", "ফুটপাত"], ["overtake", "পাশ কাটানো"], ["strict", "কঠোর"]],
    },
    models: {
      pass: { text: `Traffic jam is a common problem in the big cities of our country. There are some causes behind it. One reason is that the number of vehicles is increasing, but the roads are still narrow. Many drivers do not obey the signals. Because of illegal parking, half of the road is blocked. Hawkers sit on the footpath, so people have to walk on the street. The effects are very bad. Students and workers reach late every day. Sometimes a patient dies in an ambulance because it cannot move. Fuel is wasted and smoke harms our health. As a result, the city is becoming difficult to live in. Traffic police should be strict and the roads should be made wider. People should use buses in place of private cars. If everyone obeys the rules, this problem can be solved.`, why: ["চারটি কারণ, চারটি ফল, দুটি সমাধান: সম্পূর্ণ।", "“very bad” না লিখে সরাসরি ফলটি বললেই হতো।"] },
      good: { text: `Traffic jam in our big cities is caused less by the number of cars than by the way we use the road. One reason is that a single private car carries one person and takes the space of ten. Another is broken discipline. Buses stop wherever a passenger raises a hand, and shops spread their goods on the footpath, so pedestrians walk among the wheels. As a result, a journey of five miles may take two hours. The loss is not only of time. Workers reach home too tired to talk to their children, and ambulances stand helpless in the same line. Since the engines keep running, the air also turns grey by noon. Wider roads alone will not help, because they soon fill up again. Cleaner, regular buses and strict signals would do far more.`, why: ["প্রথম sentence-এই একটি মত, তারপর তার প্রমাণ।", "one person, the space of ten: তুলনাটি চোখে ভাসে।", "একটি নিজের দেখা দৃশ্য থাকলে আরও জোর পেত।"] },
      top: { text: `Nobody plans a traffic jam, but almost everybody helps to make one. A driver stops in the middle of the road because one passenger is waving. A shopkeeper pushes his baskets onto the footpath, so a mother with two children steps down into the street. Someone parks “for only five minutes”. Each of these is a small act, yet together they bring a whole city to a standstill. Last month I sat in a bus for an hour beside an ambulance whose siren had gone hoarse, and nobody could move even if he wished to. The effects follow us home as well. Fathers miss dinner, students miss the first class, and all of us breathe what the engines leave behind. Building more roads is the usual answer, but new roads fill within a few years because the habits stay old. Therefore the cure must begin with the habits: good buses, fixed stops and fines that nobody can talk his way out of.`, why: ["বড় সমস্যাকে তিনটি ছোট দৃশ্যে ভেঙে দেখানো।", "অ্যাম্বুলেন্সের দৃশ্যটি নিজের চোখে দেখা, তাই ফলটি অনুভব করা যায়।", "সমাধান ঠিক সেই কারণগুলোর উত্তর: habit।"] },
    },
  },
];
