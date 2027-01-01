import type { WritePaper } from "@/lib/course-kit/write";

import { plan } from "../write-compositions";
import { asTopics } from "./topic";

/* Question 16 of the model tests: compositions (../write-compositions.ts), all our own, no statistics; server only. */
const paper = (title: string, body: [string, string][], p: Pick<WritePaper, "ideas" | "openers" | "phrases" | "vocab">): WritePaper => ({ kind: "composition", words: [180, 300], minutes: 35, ask: `Write a composition on “${title}”.`, plan: plan(body), ...p });

export const MODEL_COMPOSITIONS = asTopics([
  {
    title: "Discipline",
    paper: paper("Discipline", [["কী ও কেন", "নিয়ম মানা, নিজের ইচ্ছায়"], ["ছাত্রজীবনে", "রুটিন, খেলা, ঘুম"], ["সমাজে", "রাস্তা, লাইন, কাজের জায়গা"]], {
      ideas: [{ q: "শৃঙ্খলা না থাকলে কী হয়? একটি ছবি দাও।", eg: "a crossing without a signal" }, { q: "ছাত্রের দিনে শৃঙ্খলা কোথায়?", eg: "a fixed hour for study" }, { q: "খেলায় বা সেনাদলে?", eg: "eleven players, one plan" }, { q: "ভয়ের নিয়ম আর নিজের নিয়মে তফাত?", eg: "obeying when nobody is watching" }],
      openers: ["Discipline means ___.", "Imagine a road where ___.", "Without discipline, ___."],
      phrases: ["abide by the rules", "self-control", "in every walk of life", "for example", "as a result", "in the long run"],
      vocab: [["obey", "মানা"], ["routine", "রুটিন"], ["chaos", "বিশৃঙ্খলা"], ["freedom", "স্বাধীনতা"], ["habit", "অভ্যাস"]],
    }),
    pass: [`Discipline

Discipline means obeying rules and doing everything in order. It is very important in every walk of life. Without discipline, no person and no nation can go forward.

We can see discipline in nature. The sun rises in the morning and sets in the evening every day. The seasons come one after another. If there were no order in nature, life would be impossible.

Student life is the best time to learn discipline. A student should get up early, study at a fixed time and go to college regularly. He should also obey his parents and teachers. As a result, he can do well in the examination. On the other hand, a student without discipline wastes his time and suffers in the long run.

Discipline is also necessary in the playground and in the army. For example, a football team cannot win if the players do not listen to their captain. Moreover, people should be disciplined on the road. They should stand in a line for the bus and follow the traffic rules. Then there will be fewer accidents.

Some people think that discipline takes away our freedom. However, this is not true. It helps us to enjoy our freedom without hurting others.

In short, discipline is the key to success. Therefore, we should practise it from our childhood and teach it to others by our own example.`, "সব জরুরি দিক আছে: প্রকৃতি, ছাত্র, খেলা, রাস্তা।", "উদাহরণগুলো সবার চেনা, নিজের দেখা কিছু নেই।"],
    good: [`Discipline

Imagine a busy crossing where the signals have failed. Every driver is free to go as he likes, and for that very reason nobody can move. Discipline is the signal of our life: it stops us for a moment so that all of us may go on.

For a student, discipline begins with the clock. A boy who sits down to read at seven every evening does not have to fight with himself each day, because habit does the fighting for him. His friend, who waits for the right mood, often waits until midnight. In the long run, the first boy learns more and worries less.

On the playground the same truth can be seen. Eleven good players who run after the ball together will lose to eleven ordinary players who keep their places. As a result, a captain values the one who obeys the plan more than the one who only shows his skill.

Discipline is, however, different from fear. A man who stops at a red light only when a policeman is near is not disciplined; he is merely careful. True discipline is self-control, which works even when nobody is watching.

Our society needs it badly. For example, we push each other at the door of a bus that has enough seats for all. If we formed a line, everyone would get in sooner.

In short, discipline does not make life smaller. It gives shape to our freedom, just as the banks give a river its strength.`, "বন্ধ সিগন্যালের ছবিটি পুরো বিষয়কে এক লাইনে বোঝায়।", "ভয় আর নিজের নিয়মের তফাত আলাদা ভাবনা।", "একজন চেনা মানুষের ছোট গল্প থাকলে আরও জীবন্ত হতো।"],
    top: [`Discipline

My grandfather was a boatman, and he had a rule that we found very strange. Every night, however tired he was, he washed the boat, rolled the rope and put the oar in the same corner. We used to laugh at him. Then one night a storm came. Other men ran about in the dark looking for their oars, but he stretched out his hand and found his own.

That is what discipline does. It costs a little every day, when it seems to be of no use, and it pays back on the day when everything depends on it. A student who reads for two hours each evening feels no difference in the first week. In the week before the examination, however, he sleeps well while others drink tea at three in the morning.

Discipline is often thought to be the enemy of freedom. I believe that it is the opposite. The singer who has practised her scales for ten years is free to sing any song, whereas the one who never practised is free only to be silent. Rules followed for a long time turn into skill, and skill is the widest freedom of all.

A country is no different from a boat. When people pay their taxes, stand in a line and throw waste in the right place, nobody notices anything. When they do not, as a result, roads are blocked, hospitals are crowded and everybody blames somebody else. Laws can punish, but they cannot stand behind each of us. For that reason, the only policeman who is always present is the one within.

In short, discipline is not a chain put on us by others. It is a rope that we roll every night with our own hands, so that it may be there when the storm comes.`, "দাদার নৌকার গল্প দিয়ে শুরু, শেষে সেই দড়িতেই ফেরা।", "গায়িকার উদাহরণে স্বাধীনতা আর নিয়মের সম্পর্ক পরিষ্কার।", "ব্যক্তি থেকে দেশে যাওয়ার সেতু: A country is no different from a boat।"],
  },
  {
    title: "Uses and abuses of social media",
    paper: paper("Uses and Abuses of Social Media", [["ভালো দিক", "যোগাযোগ, শেখা, রক্ত জোগাড়"], ["খারাপ দিক", "সময়, গুজব, হেনস্তা"], ["কীভাবে ব্যবহার করব", "যাচাই, সময় বাঁধা"]], {
      ideas: [{ q: "কোন কাজে সত্যিই উপকার পেয়েছ?", eg: "found blood for a patient in an hour" }, { q: "কোন ক্ষতি নিজের চোখে দেখেছ?", eg: "a false post, a broken friendship" }, { q: "গুজব কীভাবে ছড়ায়?", eg: "shared before it was read" }, { q: "নিজের জন্য কী নিয়ম?", eg: "no phone at the table" }],
      openers: ["Social media has made the world ___.", "With one touch we can ___.", "The same post that ___ can also ___."],
      phrases: ["keep in touch with", "at the touch of a button", "on the other hand", "a waste of time", "think twice before", "in a responsible way"],
      vocab: [["rumour", "গুজব"], ["addiction", "আসক্তি"], ["privacy", "ব্যক্তিগত গোপনীয়তা"], ["share", "ছড়ানো"], ["bully", "হেনস্তা করা"]],
    }),
    pass: [`Uses and Abuses of Social Media

Social media means websites and apps where people can talk to each other and share pictures and news. Facebook, YouTube and WhatsApp are very popular in our country. They have both good and bad sides.

Social media has many uses. First of all, we can keep in touch with our friends and relatives who live far away. We can talk to them and see them free of cost. Students can join study groups and watch good lessons. Besides, many people sell their products through it and earn money. When a patient needs blood, a post can help to find a donor quickly.

On the other hand, social media has some abuses. Many students spend hours on it and neglect their studies. It is a great waste of time. Some people spread rumours, and others believe them. Moreover, girls are often bullied by bad people. Using the phone till late at night is also harmful to our eyes and our sleep.

So we should use social media in a responsible way. We should not share any news without checking it. We should not give our password or personal pictures to strangers. Parents should also talk to their children about it.

In conclusion, social media is neither good nor bad in itself. It depends on how we use it. If we use it wisely, it will be a blessing for us.`, "ভালো ও খারাপ দিক আলাদা paragraph-এ, তারপর করণীয়।", "অনেক কথাই সবার জানা, নিজের একটি ঘটনা নেই।"],
    good: [`Uses and Abuses of Social Media

Last year a boy in our town needed a rare group of blood at ten at night. His sister wrote three lines on Facebook, and before eleven two strangers were standing at the gate of the hospital. Social media can do that. It can also, on another night, ruin a person with three other lines.

Its uses are easy to see. It keeps a worker in Dubai in touch with his mother in Cumilla. It lets a weaver sell her cloth without a shop, and it brings the lesson of a good teacher to a village that has none. In addition, it gives a voice to people whom the newspapers seldom notice.

Its abuses, however, are just as real. A rumour travels faster than the truth, because few people think twice before sharing it. Some users hide behind false names and bully others, and their victims often suffer in silence. Besides, the endless row of short videos steals our evenings so gently that we do not feel the loss.

What should we do, then? We need not throw the phone away. We can, for example, fix an hour for it, keep it away from the dining table and check a story in two places before we pass it on. Schools should teach this as carefully as they teach grammar.

In short, social media is a loud market. Anyone may go there to buy something useful, but he should remember the way home.`, "রক্তের ঘটনাটি শুরুতেই দুই দিকের ইঙ্গিত দেয়।", "করণীয়গুলো ছোট আর করা যায় এমন।", "শেষের তুলনাটি সুন্দর, তবে মাঝের অংশে আরও একটি উদাহরণ বসত।"],
    top: [`Uses and Abuses of Social Media

There are forty-two members in our family group, living in five countries. On the day of Eid it is the happiest place I know: uncles send photographs of their plates, and a cousin in Canada sings off key. Two months ago the same group stopped talking for a week, because somebody had shared a story about a neighbour that was not true. I have learnt most of what I know about social media from that group.

Its greatest use is that it makes distance small. A mother can watch her son cook in a foreign kitchen. A student can put a question at midnight and find three answers before breakfast. When floods come, volunteers learn within minutes which village needs boats, whereas earlier the news itself needed a boat.

The trouble is that it makes other things small as well. It makes our patience small, since every video ends before we begin to think. It makes our care small too, for it is easier to be cruel to a picture than to a face. Above all, it makes the distance between hearing and repeating so short that truth has no time to put on its shoes.

Some people want it to be banned for the young. I doubt whether that would help, because a locked door teaches nobody how to cross a road. What we need are a few plain habits. Read before you share. Ask who gains if you believe it. Write nothing that you would not say aloud in front of the person.

In short, social media only carries our voices further. Therefore, the real question is not what the machine does to us, but what we have to say. In our family group, the cousin who spread the story has apologised, and everybody is waiting for Eid again.`, "নিজের পরিবারের গ্রুপ দিয়ে ভালো ও খারাপ, দুটিই দেখানো।", "small শব্দটি ঘুরিয়ে ঘুরিয়ে যুক্তি গাঁথা।", "বিপরীত মত (নিষিদ্ধ করা) এনে উত্তর দিয়েছে, শেষে শুরুর গল্পে ফিরেছে।"],
  },
  {
    title: "The season I like best",
    paper: paper("The Season I Like Best", [["কোন ঋতু ও কেন", "রং, গন্ধ, শব্দ"], ["গ্রামে ও শহরে", "মানুষ কী করে"], ["খারাপ দিকও", "কষ্ট, তবু কেন প্রিয়"]], {
      ideas: [{ q: "কোন ঋতু? প্রথম কোন ছবিটি মনে আসে?", eg: "white kash flowers by the river" }, { q: "কী শোনো, কী গন্ধ পাও?", eg: "shiuli on wet grass" }, { q: "মানুষ কী করে?", eg: "mending boats, buying new clothes" }, { q: "এই ঋতুর কষ্ট কী?", eg: "the poor have no warm clothes" }],
      openers: ["Of all the seasons, I like ___ best.", "Bangladesh is a land of ___.", "When ___, I know that my season has come."],
      phrases: ["of all the seasons", "neither too hot nor too cold", "a feast for the eyes", "at this time of the year", "for this reason", "look forward to"],
      vocab: [["breeze", "মৃদু বাতাস"], ["dew", "শিশির"], ["harvest", "ফসল তোলা"], ["bloom", "ফোটা"], ["cloud", "মেঘ"]],
    }),
    pass: [`The Season I Like Best

Bangladesh is a land of six seasons. Each season has its own beauty. Of all the seasons, I like spring best because it is called the king of seasons.

Spring comes after winter. At this time of the year the weather is very pleasant. It is neither too hot nor too cold. A gentle breeze blows from the south. New leaves grow on the trees, and many flowers bloom. The red flowers of the simul and the palash are a feast for the eyes. Besides, the cuckoo sings all day from the mango tree.

People feel happy in spring. They celebrate the first day of Falgun with songs and dances. Girls wear yellow saris and put flowers in their hair. Farmers also get many vegetables from their fields. Moreover, students enjoy this season because they can play in the open field and go on a picnic.

Other seasons are not so pleasant to me. Summer is very hot, and the rainy season makes the roads muddy. Winter is good, but the poor suffer a lot from the cold. However, spring has some problems too. There is dust everywhere, and some diseases spread at this time.

In conclusion, spring brings new life to nature and new hope to our mind. For this reason, it is my favourite season, and I look forward to it all the year round.`, "কেন প্রিয়, তার চারটি কারণ আর একটি খারাপ দিক।", "বর্ণনা ঠিক, কিন্তু নিজের একটি সকাল বা ঘটনার ছবি নেই।"],
    good: [`The Season I Like Best

When the sky looks as if somebody has washed it and hung it out to dry, I know that my season has come. Of all the seasons, I like autumn best.

Autumn comes quietly after the noise of the rains. The clouds lose their dark colour and float about like lumps of cotton. Along the river the kash flowers stand in white rows, and in the morning the grass under the shiuli tree is covered with small flowers wet with dew. It is neither too hot nor too cold, and for this reason even a long walk does not tire me.

People change with the sky. In our village the boatmen mend their boats, the drums of Durga Puja are heard from across the canal, and children count the days of the holiday. The farmers, whose fields are turning from green to gold, have little work and a great deal of hope.

Many of my friends prefer winter for its cakes, and others love the rain for its music. However, winter is hard on those who have no blanket, whereas a long rain is hard on those who live by daily work. Autumn hurts almost nobody. Its only fault is that it is too short; before we have looked at it properly, the mist of late autumn comes down.

In short, autumn does not shout for our attention. It waits by the river in a white dress, and those who go out to meet it come home a little quieter and a little happier.`, "প্রথম sentence-এই একটি নতুন ছবি, মুখস্থ শুরু নয়।", "অন্য ঋতুর সঙ্গে তুলনা আছে, কাউকে ছোট না করে।", "একটি নির্দিষ্ট দিনের ঘটনা থাকলে লেখাটি আরও নিজের হতো।"],
    top: [`The Season I Like Best

Most of my friends complain when the first rain of Asharh falls on their new shoes. I run to the roof. Of all the seasons, I like the rainy season best, and I know very well that it is not an easy choice to defend.

It begins with a smell. After weeks of dust, the earth gives out a breath of its own, and no perfume in any shop is as good. Then come the sounds: a slow drumming on the tin roof, frogs arguing in the ditch, and my mother calling us to take in the clothes. The green of the trees becomes so deep that the whole village seems to be under water, as indeed a part of it soon is.

The rains also change people. School gives us an unexpected holiday, and we make boats out of last year's answer papers. In the evening, when the electricity goes, the family that usually sits in four rooms sits in one, eats khichuri and listens to the same old ghost story. No other season brings us together in this way.

I must be fair, however. For a rickshaw puller a week of rain is a week without wages, and for those who live near a river it may be the end of a house. Last year we took rice and candles to a school where such families were staying. An old woman there said, “The rain feeds us and the rain drowns us. What can we do? It is ours.”

Her words, in short, are the best reason that I can give. Without these clouds there would be no paddy, no fish and no green Bangladesh. Therefore, I love this season not as one loves a guest who behaves well, but as one loves a member of the family.`, "অপ্রচলিত পছন্দ, আর সেটিকে সৎভাবে রক্ষা করা।", "গন্ধ, শব্দ, রং: তিন ইন্দ্রিয়ের বর্ণনা।", "বন্যার মানুষের কথা এনে ভারসাম্য, বৃদ্ধার উক্তি দিয়ে শেষের যুক্তি।"],
  },
  {
    title: "Environment pollution",
    paper: paper("Environment Pollution", [["কত রকম", "বাতাস, পানি, শব্দ"], ["কেন ও কী ক্ষতি", "ধোঁয়া, বর্জ্য, রোগ"], ["কী করা যায়", "নিজে, শহর, দেশ"]], {
      ideas: [{ q: "কাছের কোন জায়গা নষ্ট হতে দেখেছ?", eg: "a canal that turned black" }, { q: "কে করছে?", eg: "factories, buses, all of us" }, { q: "শরীরে কী হয়?", eg: "coughing children" }, { q: "একটি কাজ যা কালই করা যায়?", eg: "carry a cloth bag" }],
      openers: ["The environment is ___.", "The canal behind our house was once ___.", "We cannot live without ___, yet we ___."],
      phrases: ["get polluted", "black smoke", "harmful to health", "as a consequence", "raise awareness", "before it is too late"],
      vocab: [["waste", "বর্জ্য"], ["breathe", "শ্বাস নেওয়া"], ["poison", "বিষ"], ["factory", "কারখানা"], ["protect", "রক্ষা করা"]],
    }),
    pass: [`Environment Pollution

Everything around us makes our environment. Air, water, soil, trees and animals are its main parts. When these things become dirty, we call it environment pollution. It is one of the greatest problems of the present world.

There are different kinds of pollution. Air is polluted by the black smoke of buses, factories and brick kilns. Water gets polluted when mills throw their waste into the rivers. Farmers also use chemicals in the fields, and the rain washes them into the ponds. Besides, loud horns and microphones cause sound pollution.

Pollution is very harmful to health. People suffer from cough, fever and many other diseases because of dirty air and water. Sound pollution makes us deaf and angry. As a consequence of water pollution, fish are dying in our rivers. Moreover, birds and animals are losing their homes.

We should take steps before it is too late. First of all, we have to plant more trees and stop cutting down the forests. Old buses should not be allowed on the road. Factories must clean their waste before throwing it away. Students can also raise awareness among the people of their area. The government should punish those who break the law.

In conclusion, a clean environment is necessary for a healthy life. Therefore, all of us should work together to keep it clean for ourselves and for our children.`, "তিন রকম দূষণ, ক্ষতি ও করণীয়: গোছানো।", "সব কথা সাধারণ, নিজের এলাকার উদাহরণ নেই।"],
    good: [`Environment Pollution

The canal behind our college was once used for swimming. Our teachers still talk about it. Today nobody even walks along it without covering his nose, and the story of that canal is the story of pollution in our whole country.

Nobody decided to kill it. A tea stall threw its cups there, then a dyeing factory let out its coloured water, and then the houses joined their drains to it. Each of them thought that his share was small. The air above our cities has been spoilt in the same way, by one old bus, one brick kiln and one heap of burning rubbish at a time.

The price is paid by everybody, but not equally. Those who can afford it buy bottled water and close their windows. The children of the slum drink from the nearest tap and cough through the night. As a consequence, pollution makes the poor poorer, since a sick man cannot work.

It is not enough, therefore, to raise awareness with a procession once a year. Factories that save money by poisoning a river should pay more than they have saved. Cities need buses that people are glad to use. We, too, can begin tomorrow morning with a cloth bag, a walk instead of a ride, and a word to the neighbour who burns plastic.

In short, a canal dies cup by cup, and it can be brought back only in the same way. If we start before it is too late, our children may have a swimming story of their own.`, "একটি খাল দিয়ে পুরো দেশের দূষণ বোঝানো।", "গরিব মানুষের ওপর চাপের কথাটি গভীর।", "বিশেষ শব্দভান্ডার আরেকটু থাকলে নম্বর আরও বাড়ত।"],
    top: [`Environment Pollution

My little brother drew a picture of a river at school last month. He coloured it black. When the teacher asked him why, he said, “Because it is a river.” He has grown up beside the Buriganga, and he has never seen another colour.

We usually speak of environment pollution as if it were bad weather, something that falls on us from above. In fact, it goes out from us. The smoke over Dhaka comes from engines that we drive and bricks that we order. The plastic in a turtle's stomach once carried somebody's shopping. Even noise, which leaves no mark on paper, is made by a thumb on a horn.

What we send out comes back. Poison thrown into water returns in fish, and dust returns in the chest of a child. Doctors can treat the cough, but they cannot prescribe clean air. Besides, there is a loss that no hospital can measure: a generation that believes black to be the natural colour of a river will hardly ask for it to be cleaned.

Yet the matter is not hopeless. Several great rivers of the world were once as dirty as ours and have fish in them today, because people grew ashamed of them and made strict laws. We have laws as well. What we lack is the habit of keeping them when nobody is looking, and the courage to stop a rich factory as quickly as we stop a poor hawker. For this reason, students should learn not only the definition of pollution but also how to write a complaint and follow it to the end.

In short, the environment is not a gift from our fathers alone; it is also a loan from our children. I have promised to take my brother to the upper Meghna this winter. I want him to need a blue pencil.`, "কালো নদীর ছবি: এক sentence-এ পুরো বিষয়।", "goes out / comes back: যুক্তিটি এক সুতোয় গাঁথা।", "শেষে নীল পেনসিল শুরুর ছবির উত্তর দেয়।"],
  },
  {
    title: "The importance of learning English",
    paper: paper("The Importance of Learning English", [["কেন লাগে", "পড়া, চাকরি, যোগাযোগ"], ["কীভাবে শিখি, ভুল কোথায়", "মুখস্থ বনাম ব্যবহার"], ["মাতৃভাষার সঙ্গে সম্পর্ক", "একটি জানালা, ঘর নয়"]], {
      ideas: [{ q: "ইংরেজি না জানায় কেউ আটকে গেছে, এমন ঘটনা?", eg: "a farmer with a label he could not read" }, { q: "পড়াশোনায় কোথায় লাগে?", eg: "medical and engineering books" }, { q: "আমরা কেন কথা বলতে পারি না?", eg: "twelve years of rules, no talk" }, { q: "বাংলার জায়গা কোথায়?", eg: "we dream in Bangla" }],
      openers: ["English is spoken ___.", "A language is ___.", "Without English, a student today ___."],
      phrases: ["an international language", "higher education", "get a good job", "a good command of", "by heart", "at the same time"],
      vocab: [["communicate", "যোগাযোগ করা"], ["fluent", "সাবলীল"], ["mother tongue", "মাতৃভাষা"], ["opportunity", "সুযোগ"], ["confidence", "আত্মবিশ্বাস"]],
    }),
    pass: [`The Importance of Learning English

English is an international language. People of different countries use it to talk to one another. So the importance of learning English cannot be described in a few words.

First of all, English is necessary for higher education. Most of the books on medicine, engineering and law are written in English. If a student does not know English well, he cannot read them. Besides, he needs English to study in a foreign country.

English is also important for getting a good job. In banks, airlines and big companies, a candidate has to speak English in the interview. Moreover, many young people of our country are working through the internet. They have to write to their foreign clients in English. In addition, businessmen need it to buy and sell goods abroad.

We learn English for about twelve years, but many of us cannot speak it. The reason is that we learn the rules and paragraphs by heart but we do not practise speaking. We should read English newspapers, listen to the news and talk to our friends in English. We should not be afraid of making mistakes.

However, we must not neglect our mother tongue. We should learn Bangla and English at the same time.

In conclusion, English opens the door of the world to us. Therefore, every student should try to have a good command of it from now.`, "শিক্ষা, চাকরি, অভ্যাস: তিন দিক পরিষ্কার।", "মাতৃভাষার কথাটি আছে, কিন্তু এক লাইনে শেষ।"],
    good: [`The Importance of Learning English

A farmer in our village once lost half of his crop because he had used a medicine in the wrong way. The right way was printed on the bottle in clear English. He had looked at the words for a long time, and then he had guessed.

English is important for reasons as simple as that. It is the language in which medicines, machines and contracts speak to us. A student who wants to become a doctor or an engineer will find most of his books written in it, and for a young man who works online his sentences are his shop window. In addition, it lets a Bangladeshi talk to a Korean and a Kenyan, although it is the mother tongue of none of them.

Yet we do not learn it well. For twelve years we learn rules by heart, and at the end we are too shy to ask the way at an airport. We treat English as a subject to pass, whereas it is a skill like swimming, which nobody has learnt from a book on water. A little reading every day, a song, a diary and a friend who does not laugh at our mistakes would do us more good than ten guide books.

At the same time, learning English does not mean looking down on Bangla. Those who have a good command of their own language learn another more easily.

In short, English is a window in our house and not the house itself. We should open it wide, for both light and opportunity come in through it.`, "কৃষকের গল্পে গুরুত্ব হাতে-কলমে দেখা যায়।", "সাঁতারের তুলনাটি জোরালো।", "শেষ অংশে বাংলার কথা আরেকটু খুলে বলা যেত।"],
    top: [`The Importance of Learning English

My aunt went to work in Jordan when she was twenty-four. She could sew faster than anyone in the factory, and for a year she was paid less than others, because she did not understand the paper that she had signed. She bought a second-hand grammar book and studied it under a blanket with a torch. In the third year she became a supervisor. When I am asked why English matters, I do not think of Shakespeare. I think of that torch.

For people like her, English is first of all a kind of protection. It tells us what is written on a contract, on a bottle and on a signboard in a strange city. For a student it is a key as well, since most new knowledge in science appears in English long before anybody translates it. He who waits for the translation arrives when the shop is closing.

Why, then, do so many of us finish school without being able to speak three sentences? I believe that we are taught to fear the language. Every slip costs a mark, and so we learn to keep silent, which costs nothing. A child who was punished for falling would never walk. We need classes in which mistakes are expected, and evenings in which we read something for pleasure, even if it is only a comic.

Some people worry that English will push Bangla aside. The danger is real when a parent is proud that his son cannot read Bangla. However, the language itself is not to blame. My aunt wrote her English reports in the daytime and her letters to us in Bangla at night, and both became better.

In short, we should learn English neither to look grand nor to forget who we are. We should learn it so that nobody can make us sign what we do not understand.`, "খালার গল্প: গুরুত্ব মানে এখানে সুরক্ষা, বইয়ের কথা নয়।", "ভয় নিয়ে paragraph-টি নিজের মত, যুক্তিসহ।", "শেষ sentence শুরুর চুক্তিপত্রে ফিরে যায়।"],
  },
  {
    title: "A journey by train",
    paper: paper("A Journey by Train", [["যাত্রা শুরু", "কোথায়, কেন, স্টেশনের ভিড়"], ["পথে", "জানালা, সহযাত্রী, একটি ঘটনা"], ["পৌঁছানো", "কী শিখলে বা মনে রইল"]], {
      ideas: [{ q: "কোথা থেকে কোথায়, কার সঙ্গে?", eg: "Dhaka to Sylhet with my cousin" }, { q: "জানালায় কী দেখলে?", eg: "fields, a boy waving" }, { q: "একজন সহযাত্রী?", eg: "an old man with a hen" }, { q: "কী মনে রইল?", eg: "strangers sharing oranges" }],
      openers: ["A journey by train is ___.", "The whistle blew, and ___.", "Last winter I went from ___ to ___ by train."],
      phrases: ["in time", "get into the train", "look out of the window", "one after another", "fellow passengers", "with a heavy heart"],
      vocab: [["platform", "প্ল্যাটফর্ম"], ["whistle", "বাঁশি"], ["compartment", "কামরা"], ["hawker", "ফেরিওয়ালা"], ["scenery", "দৃশ্য"]],
    }),
    pass: [`A Journey by Train

A journey gives us both pleasure and knowledge. I have made many journeys in my life, but a journey by train is the most enjoyable to me. Last winter I went from Dhaka to Sylhet by train with my elder brother.

We reached Kamalapur station in time. There was a big crowd on the platform. Porters were running here and there, and hawkers were shouting. We bought our tickets earlier, so we had no problem. At last the train came, and we got into it. Our seats were near the window.

The guard blew his whistle, and the train started at seven in the morning. At first it moved slowly, and then it ran very fast. I looked out of the window. Trees, houses and green fields were passing one after another. Farmers were working in the fields, and some boys waved their hands at us. Moreover, we saw beautiful hills and tea gardens near Srimangal.

We also enjoyed the time inside the train. Our fellow passengers were friendly. A hawker sold us hot tea and nuts. Besides, a blind man sang a folk song, and everybody gave him some money.

After seven hours, we reached Sylhet. My uncle was waiting for us at the station.

In short, the journey was very pleasant. I forgot all my tiredness when I saw the beauty of my country. Therefore, I shall never forget it.`, "ক্রম ঠিক: স্টেশন, পথ, কামরা, পৌঁছানো।", "বর্ণনা ভালো, তবে মনে রাখার মতো একটি ঘটনা দরকার।"],
    good: [`A Journey by Train

The whistle blew, and my uncle was still buying bananas. He ran along the platform with the bag on his head, three strangers pulled him in through the door, and that is how our journey from Rajshahi to Khulna began last December.

Our compartment was a small village. In the corner sat an old man with a hen in a basket. A young mother was trying to put her baby to sleep, while two students argued about cricket loudly enough to wake him again. Hawkers came one after another with nuts, combs and a wonderful oil that was said to cure everything.

I had the seat by the window. The fields were yellow with mustard, and the smoke of the morning fires lay over them like a thin sheet. From time to time a small station flew past us with its one lamp and its one sleeping dog. Besides, there were the bridges, on which the sound of the wheels suddenly changed and all the children looked up together.

Near Ishwardi the train stopped for an hour for no reason that anybody could explain. At first people were angry. Then the old man began to tell a story, the mother passed round some oranges, and after a while nobody was looking at his watch. However, when the train moved at last, the hen cried out, and we all laughed.

We reached Khulna in the evening, tired and covered with dust. In short, a bus takes us to a place, but a train takes us through a country, and I had met a good part of mine in one day.`, "মামার দৌড় দিয়ে শুরু, পাঠক সঙ্গে সঙ্গে ভেতরে ঢোকে।", "ছোট ছোট খুঁটিনাটি: মুরগি, কমলা, একটি বাতি।", "নিজের অনুভূতি শেষে এক লাইনে, আরেকটু হলে ভালো।"],
    top: [`A Journey by Train

My grandmother had never been on a train. She was seventy-one, and she told us about it as one tells a small secret. So last February, when I had finished my test examination, I bought two tickets for the morning train from Dhaka to Chattogram, and gave her the window.

She came to the station in her best sari, two hours early. The platform frightened her at first, with its porters, its loudspeaker and its thousand hurrying feet. She held my sleeve as I used to hold hers at the village fair. Then the train began to move, so softly that she thought the station was going away, and she laughed aloud like a girl.

For the next six hours I did not look out of the window. I looked at her looking out. She named everything that passed: date palms, a heron, a field of late potatoes, a pond that needed cleaning. When we crossed the long bridge over the Meghna, she fell silent and counted the boats. In addition, she made friends with the whole compartment. A soldier carried her bag, a hawker refused to take money for her tea, and a little boy, whom nobody had been able to quiet, slept with his head on her knee.

Beyond Sitakunda the hills came up on one side. “Your grandfather worked there when he was young,” she said. “He always promised to show me.” I did not know what to answer, and therefore I only held her hand.

We reached Chattogram at two o'clock. I have travelled further since then, and much faster. In short, however, I learnt on that day what a journey is. It is not the distance between two stations, but the time in which somebody beside you turns from a person you know into a person you have seen.`, "দাদির প্রথম ট্রেনযাত্রা: চেনা বিষয়, নতুন চোখ।", "জানালার বদলে দাদির মুখ দেখা: এক লাইনেই লেখাটি আলাদা।", "সংলাপ আর নীরবতা দিয়ে আবেগ, বাড়তি বিশেষণ ছাড়াই।"],
  },
  {
    title: "Dignity of labour",
    paper: paper("Dignity of Labour", [["মানে কী", "কোনো সৎ কাজ ছোট নয়"], ["আমরা কী ভাবি", "লেখাপড়া আর হাতের কাজ"], ["কীভাবে বদলাবে", "ঘর থেকে শুরু, উদাহরণ"]], {
      ideas: [{ q: "কোন কাজ একদিন বন্ধ থাকলে শহর থেমে যায়?", eg: "the cleaners of the street" }, { q: "আমরা কাকে ছোট করে দেখি?", eg: "a barber, a cobbler" }, { q: "হাতের কাজে সম্মান পেয়েছে এমন কেউ?", eg: "a mechanic who repaired a pump in the flood" }, { q: "ঘরে কী করতে পারো?", eg: "wash my own plate" }],
      openers: ["Dignity of labour means ___.", "No honest work is ___.", "If the cleaners of our city ___, ___."],
      phrases: ["manual labour", "look down upon", "earn one's bread", "by the sweat of one's brow", "no work is small", "stand on one's own feet"],
      vocab: [["dignity", "মর্যাদা"], ["honest", "সৎ"], ["respect", "সম্মান"], ["skill", "দক্ষতা"], ["ashamed", "লজ্জিত"]],
    }),
    pass: [`Dignity of Labour

Labour means work. There are two kinds of labour, manual labour and mental labour. Dignity of labour means that all kinds of honest work are respectable. No work is small in this world.

Our society depends on the work of all people. Farmers grow crops for us, and weavers make our clothes. Cleaners keep our roads clean. If they stop working for a few days, we shall be in great trouble. So their work is as important as the work of a doctor or a teacher.

But in our country many people look down upon manual labour. They think that only office jobs are respectable. As a result, many educated young men remain unemployed, but they do not want to work in a field or a workshop. This is a false idea. On the other hand, people in developed countries do all kinds of work with their own hands, and they are not ashamed of it.

History also gives us many examples. Many great men earned their bread by hard work in their early life. Moreover, work with the hands keeps our body healthy and our mind fresh.

We should learn dignity of labour from childhood. For example, students can clean their own rooms and help their parents in the garden.

In conclusion, work is honour and idleness is shame. Therefore, we should respect all workers and do our own work ourselves.`, "মানে, সমাজের নির্ভরতা, ভুল ধারণা, করণীয়: সব আছে।", "ইতিহাসের উদাহরণে কোনো নাম বা ঘটনা বলা হয়নি।"],
    good: [`Dignity of Labour

If all the professors of our city stayed at home for a week, we should be a little sorry. If all the cleaners did the same, we should be ill. Yet we stand up when the first enters a room, and we do not even know the name of the second.

Dignity of labour means that honest work, of whatever kind, deserves respect. The idea is easy to write in an examination and hard to keep at home. A father who praises the dignity of labour in a speech may still be ashamed to say that his son is a mechanic. As a result, thousands of young people wait for years for a chair in an office, while farms and workshops look in vain for skilled hands.

This habit of mind is costly, and it is also unfair. A tailor measures, calculates and imagines before he cuts a piece of cloth. A farmer reads the sky as a scholar reads a page. Therefore, the wall between work of the hand and work of the head is much thinner than we think.

How can we pull it down? We can begin with small things. For example, a student may wash his own plate, polish his own shoes and call the rickshaw puller “uncle” rather than “you there”. Schools may let every child grow something, repair something and cook something once a year.

In short, no work is small, but a man may be small in the way he looks at it. Those who earn their bread by the sweat of their brow ask for no pity. They ask only to be seen.`, "প্রথম দুই sentence-এর তুলনা পাঠককে থামায়।", "হাতের কাজেও মাথা লাগে, উদাহরণে দেখানো।", "একজন সত্যিকারের মানুষের নাম বা গল্প থাকলে আরও জোর পেত।"],
    top: [`Dignity of Labour

During the flood of the year before last, the water pump of our union stopped, and with it stopped the only safe drinking water for three villages. There were several educated people in the shelter, and all of us were helpless. It was Mizan, who mends bicycles by the bridge, that opened the pump, cleaned it with his shirt and made it run again. Everybody clapped. I clapped too, and I was ashamed, for I had passed his shop for years without once greeting him.

We say that there is dignity in labour, but we say it as we say that honesty is the best policy, without expecting anyone to act upon it. The surgeon is thanked and the sweeper is forgotten, although a hospital without the second would soon have no use for the first. We teach our children to read so that they may never have to touch the soil which feeds them.

The mistake, I think, lies in the word “only”. He is only a barber; she only cooks. Nobody who has tried to do these things well would use that word. To cut hair, to lay a brick straight or to keep thirty children quiet needs skill, patience and years of practice. A certificate proves that we have learnt something. The work itself proves that somebody can do it.

Respect, however, should not stop at fine words. It means a fair wage, paid in time. It means a chair and a glass of water for the man who repairs our roof. Above all, it means telling a boy who loves engines that his love is nothing to hide.

In short, labour has always had its dignity; it is we who have had poor eyesight. I go to Mizan's shop now even when my bicycle is in order. He has promised to teach me how to mend a tyre.`, "মিজানের ঘটনা: মর্যাদা কাজে দেখা, কথায় নয়।", "only শব্দটি ধরে ভুলটি খুলে দেখানো: মৌলিক ভাবনা।", "সম্মানের মানে নির্দিষ্ট: ন্যায্য মজুরি, একটি চেয়ার।"],
  },
  {
    title: "Artificial intelligence in our life",
    paper: paper("Artificial Intelligence in Our Life", [["কী, কোথায় আছে", "মানচিত্র, অনুবাদ, চিকিৎসা"], ["লাভ ও ভয়", "সময় বাঁচে, কাজ যায়, ভুল হয়"], ["আমরা কী করব", "প্রশ্ন করা, যাচাই, নিজের মাথা"]], {
      ideas: [{ q: "আজ সকালে AI কোথায় ব্যবহার করেছ?", eg: "the map, the spelling check" }, { q: "কোথায় সত্যিকারের উপকার?", eg: "reading an X-ray in a small hospital" }, { q: "কী ভয়?", eg: "jobs, false pictures, lazy minds" }, { q: "মানুষের কোন কাজ যন্ত্র পারে না?", eg: "to care whether it is right" }],
      openers: ["Artificial intelligence is ___.", "We often use ___ without knowing it.", "A machine can ___, but it cannot ___."],
      phrases: ["in the twinkling of an eye", "save time", "take the place of", "depend too much on", "make use of", "the other side of the coin"],
      vocab: [["machine", "যন্ত্র"], ["replace", "জায়গা নেওয়া"], ["accurate", "নির্ভুল"], ["judgement", "বিচারবুদ্ধি"], ["fake", "নকল"]],
    }),
    pass: [`Artificial Intelligence in Our Life

Artificial intelligence, or AI, means the power of a machine to do things that need human intelligence. It can talk, translate, draw pictures and answer questions. Today AI has become a part of our daily life.

We make use of AI in many ways. When we look for a road on the phone, AI shows us the shortest way. It can translate a page in the twinkling of an eye. Students use it to understand a difficult lesson. Doctors use it to find diseases from pictures, and farmers can learn about the diseases of their plants. In addition, banks use it to stop thieves.

But there is the other side of the coin. Many people fear that AI will take the place of workers. As a result, some people may lose their jobs. Some students copy their homework from it and do not think for themselves. Moreover, bad people make fake pictures and videos with it. AI also makes mistakes sometimes, and so we cannot believe everything it says.

Therefore, we should use AI carefully. We should use it to learn and not to cheat. The government should make laws to stop its bad use. We should also learn new skills so that we can work with it.

In conclusion, AI is a good servant but a bad master. If we use it wisely, our life will be easier and better.`, "মানে, ব্যবহার, ভয়, করণীয়: চার ভাগ পরিষ্কার।", "শেষের প্রবাদটি ভালো, কিন্তু নিজের অভিজ্ঞতা নেই।"],
    good: [`Artificial Intelligence in Our Life

Yesterday a machine corrected my spelling, chose a road for my father and told my sister which song she would like. None of us said thank you, because none of us noticed. Artificial intelligence has entered our life not with the noise of a robot but with the silence of a helpful servant.

Its help is real. In a small hospital, where there is no specialist, a computer can compare an X-ray with thousands of others and warn the doctor. A farmer can take a photograph of a sick leaf and learn what to do. For a shy student, in addition, it is a teacher who can be asked the same question ten times.

However, a servant who does everything makes his master weak. A student who lets a machine write his essay has saved an hour and lost the essay, for the value of writing lies in the trouble it gives us. There are other dangers as well. False pictures can destroy an innocent person, and some kinds of work will certainly disappear. Besides, the machine often makes mistakes, and it makes them in a very confident voice.

What should we do? We should neither worship it nor run away from it. We can use it to check our work, but not to do it. We can ask where an answer came from. Above all, we should grow better at those things that no machine does for us, such as judging, caring and taking responsibility.

In short, AI can tell us the shortest road. It is still we who must decide where to go.`, "শুরুর উদাহরণে দেখা যায়, AI চোখের আড়ালে কাজ করে।", "“saved an hour and lost the essay”: ছোট, জোরালো।", "কাজ হারানোর অংশটি আরেকটু ব্যাখ্যা করা যেত।"],
    top: [`Artificial Intelligence in Our Life

My friend Sabit has not been able to see since he was four. Last year he got a phone that describes the world to him. It reads the number of a bus and the price on a packet. Once it read a letter that he had carried in his pocket for two years, because he did not want anybody else to read it aloud. For him artificial intelligence is not a topic for a composition. It is a pair of eyes.

I think of Sabit whenever people say that these machines are evil, and I think of my cousin whenever they say that they are wonderful. My cousin has used the same kind of machine to write all his assignments for a year. His marks are excellent. However, when our grandmother asked him to write a short letter to the land office, he sat before the white paper for an hour and could not begin.

The machine had given one of them a power that he lacked. It had taken from the other a power that he had. That, in my opinion, is the best test of any tool, and we can use it every day. Does it let me do what I could not do, or does it let me forget what I could?

Nations must also put this question. An AI that helps one doctor to serve ten villages is a blessing, whereas one that invents faces and voices in order to deceive voters is a crime. As a result, we need clear laws, honest labels and workers who are trained before their old jobs disappear, and not after.

In short, the machine has no wish of its own, good or bad. It waits for ours. Therefore, the more intelligent our machines become, the more we shall need the old human things: a question, a doubt and a conscience.`, "দুই মানুষের তুলনা: একই যন্ত্র, উল্টো ফল।", "একটি নিজস্ব পরীক্ষা (test of any tool) দাঁড় করানো।", "ব্যক্তি থেকে দেশ, শেষে মানুষের গুণ: ভাবনা ধাপে ধাপে বড় হয়।"],
  },
  {
    title: "Patriotism",
    paper: paper("Patriotism", [["মানে কী", "দেশকে ভালোবাসা মানে কাজ"], ["ইতিহাসে", "১৯৭১, সাধারণ মানুষ"], ["আজকের দিনে", "সৎ থাকা, কর, পরিচ্ছন্ন রাস্তা"]], {
      ideas: [{ q: "দেশপ্রেম কোথায় দেখেছ, পতাকা ছাড়া?", eg: "a teacher who refused to leave her village" }, { q: "১৯৭১-এর কোন সাধারণ মানুষের কথা জানো?", eg: "a boatman who carried fighters at night" }, { q: "আজ দেশের জন্য কী করা যায়?", eg: "do not give or take a bribe" }, { q: "অন্ধ দেশপ্রেম কী?", eg: "hating other countries" }],
      openers: ["Patriotism means ___.", "A true patriot ___.", "It is easy to love one's country when ___."],
      phrases: ["lay down one's life", "the love of one's country", "a true patriot", "at the risk of", "in times of danger", "for the sake of"],
      vocab: [["sacrifice", "ত্যাগ"], ["independence", "স্বাধীনতা"], ["selfish", "স্বার্থপর"], ["loyal", "অনুগত"], ["citizen", "নাগরিক"]],
    }),
    pass: [`Patriotism

Patriotism means the love of one's country. It is one of the noblest virtues of man. A person who loves his country and works for it is called a patriot.

Everybody loves the land where he was born. Its air, water and food keep him alive. Therefore, he has a duty to it. A true patriot is always ready to work for the good of his country. He never does anything that can harm it. In times of danger, he does not even fear to die.

We can see great examples of patriotism in our own history. In 1952 our young men gave their lives for the mother tongue. In 1971 farmers, students and workers fought side by side for independence. Millions of people laid down their lives. As a result, we got a free country. We remember them with respect every year.

However, patriotism does not mean only fighting in a war. In time of peace we can show it by doing our duties honestly. For example, a student can be a patriot by studying well, and a businessman by selling pure food. Moreover, we should use the goods of our own country and keep our roads clean.

A selfish man cannot be a patriot because he thinks only of himself.

In conclusion, patriotism makes a nation strong. So we should love our country from the heart and be ready to work for the sake of its people.`, "মানে, ইতিহাস, আজকের কাজ: ঠিক ক্রমে।", "ইতিহাসের কথা সাধারণভাবে বলা, একজন মানুষের ছবি নেই।"],
    good: [`Patriotism

On the sixteenth of December our whole street is red and green. On the seventeenth the same street is full of torn paper flags, and it is usually an old man named Kashem, a cleaner, who picks them up one by one and folds them. I have often asked myself which of us loves the country more.

Patriotism is the love of one's country, but love that is only felt is of little use to anybody. In 1971 it was shown by people whose names are in no book. A boatman carried fighters across a river at the risk of his life. A woman cooked rice at midnight for boys whom she had never seen. They did not make speeches; they did what had to be done.

Nobody asks us to lay down our lives today, and for that reason our patriotism has become harder to see. It is there, however, in the officer who refuses a bribe, in the doctor who stays in a village and in the shopkeeper who gives the right weight. Besides, a citizen who points out a fault in order to mend it serves his country better than one who says that everything is perfect.

We should also remember what patriotism is not. It is not the hatred of other nations. A man may love his own mother without insulting the mothers of his neighbours.

In short, a true patriot is known not by the size of his flag but by what he does on the day after the holiday.`, "১৬ আর ১৭ ডিসেম্বরের তুলনা খুব চোখে পড়ে।", "ভুল দেখানোও দেশপ্রেম: পরিণত ভাবনা।", "শব্দ বেশি না হলেও গভীরতা আছে।"],
    top: [`Patriotism

There is a grave behind our school with no name on it. One evening in November 1971, our headmaster told us, a young man came to the village and asked for water. Then he went on towards the bridge which the army was guarding. In the morning there was no bridge, and there was this grave. Nobody ever learnt where he had come from. Every year, before the examination, some pupils clean it, though nobody has ordered them to.

We have many songs about patriotism, and most of them are loud. What I find behind our school is quiet. That young man did not know us, and could not have known that we should one day sit here and complain about algebra. He did something for people who did not yet exist. This, I believe, is the heart of patriotism: to care for a country that we ourselves may not live to see.

If that is so, there is plenty of it to be done without a war. The farmer who keeps some land unpoisoned for his grandson has it. So has the engineer who refuses to sign for weak cement, at the risk of his post, since he can imagine a bus full of children on that bridge ten years later. On the other hand, a man who sings the anthem with tears in his eyes and sells false medicine has only a good voice.

Love of one's country needs no enemies, either. It grows by planting and not by shouting. As a result, those who love it most are often too busy to say so.

In short, we cannot repay the one who lies behind our school, because he left no address. We can only do what he did, and pass the kindness on to somebody who will never know our names.`, "নামহীন কবর: একটি ছবিতে পুরো ভাবনা।", "দেশপ্রেমের নিজস্ব সংজ্ঞা: যাদের দেখব না, তাদের জন্য করা।", "সিমেন্ট আর ওষুধের উদাহরণ আজকের দিনে নামিয়ে আনে।"],
  },
  {
    title: "Road safety",
    paper: paper("Road Safety", [["সমস্যা", "প্রতিদিনের খবর, কারা মরে"], ["কারণ", "গতি, গাড়ি, রাস্তা, আমরা"], ["সমাধান", "আইন, প্রশিক্ষণ, পথচারী"]], {
      ideas: [{ q: "কোনো দুর্ঘটনার পরের দিন কী থাকে?", eg: "one sandal on the road" }, { q: "চালকের কী দোষ, আর কী চাপ?", eg: "racing for the next passenger" }, { q: "পথচারীর কী দোষ?", eg: "crossing under the footbridge" }, { q: "২০১৮-এ ছাত্ররা কী দেখিয়েছিল?", eg: "a lane for ambulances" }],
      openers: ["Road safety means ___.", "Every morning the newspaper ___.", "An accident is often ___."],
      phrases: ["lose control of", "reckless driving", "obey the traffic rules", "zebra crossing", "better late than never", "look both ways"],
      vocab: [["pedestrian", "পথচারী"], ["licence", "লাইসেন্স"], ["overtake", "পাশ কাটিয়ে যাওয়া"], ["injured", "আহত"], ["careless", "অসাবধান"]],
    }),
    pass: [`Road Safety

Road safety means the steps that are taken to save people from accidents on the road. It has become a very important matter in our country. Every morning the newspaper brings us the news of road accidents.

There are many causes of accidents. Reckless driving is the main cause. Some drivers have no licence, and some of them use the phone while driving. Besides, many old vehicles run on the road, and their brakes do not work well. The roads are narrow and broken in many places. Passengers and pedestrians are also careless. They cross the road anywhere and do not use the footbridge.

The results are very sad. Many people die, and many others lose their hands or legs. When the earning member of a family dies, the whole family suffers. As a result, children have to stop going to school.

We can reduce accidents if we are careful. First of all, drivers must be trained, and they must obey the traffic rules. Old vehicles should be taken off the road. Roads should be made wider and repaired in time. Moreover, pedestrians should look both ways and use the zebra crossing. The police should punish those who break the law.

In 2018 the students of our country came to the streets to demand safe roads. They showed us that it is possible.

In conclusion, life is more valuable than time. Therefore, we should remember that it is better late than never.`, "কারণ, ফল, সমাধান: গোছানো, প্রবাদ দিয়ে শেষ।", "কারণের তালিকা লম্বা, কিন্তু একটিও ঘটনার ছবি নেই।"],
    good: [`Road Safety

After an accident the broken glass is swept away in an hour. What remains longest is often a single sandal at the side of the road. I saw one near our market last winter, a small blue one, and I have crossed that road differently ever since.

We call such events accidents, as though nobody could have prevented them. In truth, most of them are prepared long before they happen. They are prepared when a bus owner pays his driver by the trip, so that he must race for every passenger. They are prepared when a licence is bought instead of earned, when a bad bend is left without a sign, and when a worn tyre is used for one more week.

We, too, have a share in them. We ask the driver to hurry, we jump off a moving bus, and we cross under the footbridge because the stairs are tiring. For this reason, blaming the driver alone is easy but not quite honest.

The remedies are known to everybody. Drivers need training, rest and a monthly wage. The police need to treat a minister's car and a rickshaw alike. Children, in addition, should learn to look both ways as early as they learn to count. In 2018 schoolboys and schoolgirls checked licences in the streets of Dhaka and kept a lane open for ambulances. For a few days the impossible was quite simple.

In short, a safe road is not built of stone alone. It is built of patience, and each of us has to bring some of it every time we leave home.`, "একটি স্যান্ডেল: সংখ্যার চেয়ে বেশি বলে।", "“prepared long before”: কারণগুলো এক সুতোয়।", "নিজের দোষও স্বীকার, তাই লেখাটি সৎ মনে হয়।"],
    top: [`Road Safety

The seat behind mine in class ten was empty for the last three months of the year. We did not take the chair away. Rafiq had been crossing the road in front of our school, at the zebra crossing, in his uniform, at the right time and with the right light. He had done everything that the traffic chapter of our textbook tells us to do. The driver of the bus had not slept for twenty hours.

I have thought a great deal about that driver. It would be simple to call him a murderer, and some newspapers did. However, he was paid by the trip, he was nineteen, and his licence belonged to somebody else. Behind him stood an owner who wanted one more trip, an office that had sold a card, and passengers who had been beating on the side of the bus and shouting, “Faster!” When we ask who killed Rafiq, the answer does not fit into one prison.

Road safety, therefore, cannot be left to signboards. It begins with wages, so that no man has to race for his rice. It needs roads that are planned for those who walk, since they are the majority and have no iron around them. Above all, it needs a law that is the same on every day of the week and for every number plate.

As for ourselves, we can at least stop being in such a hurry. We save two minutes by overtaking on a bend, and nobody can remember afterwards what he did with them.

In short, everybody knows that it is better to be late than never to arrive. We repeat it, smile and run after the bus. I do not run any more. In our class the chair is still there, and on the first day of every month somebody, I do not know who, wipes the dust from it.`, "খালি চেয়ার দিয়ে শুরু ও শেষ: সংযত আবেগ।", "চালককে একা দোষ না দিয়ে পুরো ব্যবস্থাকে দেখা।", "পথচারী সব নিয়ম মেনেও মারা গেছে: প্রচলিত উপদেশের সীমা দেখানো।"],
  },
]);
