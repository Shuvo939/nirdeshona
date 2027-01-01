import { questions } from "./make";

/* Question 1 for the checks of the book's units (source.ts UNIT_QUESTIONS): two for each, in the units' order, on the unit's own theme. */
export const QUESTIONS_UNITS_A = questions(29, [
  // Education and Life
  ["The Evening School", [
    "At six in the evening, when other schools are locked, a tin-roofed room beside the vegetable market in Rajshahi begins to fill. The students come straight from work. One smells of engine oil, another of onions. The oldest, Ramzan Ali, is fifty-eight and pulls a van; the youngest is a tea-stall boy of twelve.",
    "Their teacher, Nasrin Akhter, was a bank officer before she retired. She does not begin with the alphabet. On the first day she asks each of them what they are tired of not being able to read. Ramzan wanted to read the labels on his wife's medicine, for he had once given her the wrong one. The tea-stall boy wanted to check whether his master was writing down his wages correctly.",
    "So medicine labels and wage books became their first textbooks. Within four months Ramzan could read every label in the house. The boy found a mistake of three hundred taka, and it was put right. \"A letter of the alphabet is a small thing,\" says Nasrin, \"but try opening a lock without its small key.\"",
  ], [
    ["When does the school open?", ["before work begins", "at midday", "after the working day", "only on holidays"], 2, "সন্ধ্যা ছয়টায়, students come straight from work।"],
    ["What does Nasrin ask the learners on the first day?", ["what they want to read", "how old they are", "why they left school", "what they can pay"], 0, "what they are tired of not being able to read: কোনটি পড়তে পারা দরকার।"],
    ["Why did Ramzan want to learn to read?", ["to get a better job", "to read the newspaper", "to teach his wife", "to avoid a mistake with medicine"], 3, "একবার ভুল ওষুধ দিয়েছিলেন।"],
    ["The phrase \"put right\" means", ["hidden", "corrected", "written again", "moved aside"], 1, "ভুল হিসাব ঠিক করা হয়েছিল।"],
    ["In Nasrin's last sentence the key stands for", ["money", "a teacher", "the ability to read", "a school building"], 2, "ছোট অক্ষরই বড় দরজা খোলে।"],
  ], [
    ["Who are the students of this school?", "They are working people of different ages, such as a van puller of fifty-eight and a boy of twelve.", ["work|van|job|labour", "age|old|young|twelve|fifty|boy"]],
    ["How is Nasrin's first lesson different from an ordinary one?", "She does not start with letters but with what each learner needs to read in daily life.", ["letter|alphabet", "need|want|daily|life|label|wage"]],
    ["How did the tea-stall boy benefit from reading?", "He found an error in his wage book and got his three hundred taka back.", ["wage|money|taka|pay", "error|mistake|wrong|check|found"]],
    ["Why were medicine labels better than a textbook for Ramzan?", "They were useful to him every day, so he learnt them with interest and care.", ["use|need|daily|real|every day|wife", "learn|interest|care|safe|quick"]],
    ["What does the passage tell us about age and learning?", "It shows that a person is never too old or too young to learn if the need is real.", ["old|age|young", "learn|read|study"]],
  ]],
  ["One Tablet, Six Students", [
    "When the school received twenty tablets for a hundred and twenty students, the headmaster first thought of locking them in his cupboard. \"One between six,\" he said. \"They will fight over it all day.\" The science teacher asked for one month to try something.",
    "She gave every group a tablet and six jobs. One student held it, one read aloud, one searched, one wrote, one asked questions and one kept the time. Each day the jobs changed hands. In the first week there was shouting. In the second, something odd happened: the groups began to talk about science instead of about the tablet.",
    "At the end of the month she compared the results with those of another school where every student had a tablet of their own. Her students had watched fewer videos, but they could explain more of what they had seen. She does not say that machines should be few. She says that a screen teaches best when somebody beside you asks, \"Are you sure?\"",
  ], [
    ["How many tablets did the school get?", ["six", "twenty", "a hundred", "a hundred and twenty"], 1, "twenty tablets for a hundred and twenty students."],
    ["The headmaster was afraid that the tablets would", ["cause quarrels", "be stolen", "break soon", "cost too much"], 0, "They will fight over it all day."],
    ["\"The jobs changed hands\" means that", ["the students washed their hands", "the work was stopped", "the teacher did the work", "a different student did each job"], 3, "প্রতিদিন কাজ বদলে অন্যের হাতে যেত।"],
    ["What changed in the second week?", ["The tablets stopped working.", "The students left the groups.", "They discussed the subject.", "The teacher went away."], 2, "began to talk about science instead of about the tablet."],
    ["Which statement does the teacher agree with?", ["Videos are useless.", "Discussion makes a screen useful.", "Every child needs a tablet.", "Schools need no machines."], 1, "পাশে কেউ প্রশ্ন করলে পর্দা সবচেয়ে ভালো শেখায়।"],
  ], [
    ["What did the headmaster want to do with the tablets and why?", "He wanted to lock them away because he thought the students would quarrel over them.", ["lock|cupboard|keep", "fight|quarrel|fought"]],
    ["How did the teacher make all six students active?", "She gave each of them a separate job and changed the jobs every day.", ["job|work|duty|role|task", "chang|each|every|different"]],
    ["What did the comparison with the other school show?", "Her students saw fewer videos but understood and explained them better.", ["fewer|less", "explain|understand|understood|better"]],
    ["Why is the question \"Are you sure?\" important?", "It makes a learner think again and give reasons instead of only watching.", ["think|thought|reason|check|explain", "watch|learn|again|understand"]],
    ["What can a school with few machines learn from this story?", "It can learn that sharing and talking in groups may be better than one machine for each.", ["shar|group|together", "talk|discuss|better|learn"]],
  ]],
  // Art and Craft
  ["The Last Shokher Hari", [
    "Sushanta Pal paints clay pots that nobody cooks in. They are called shokher hari, pots of pleasure, and once no village wedding near Rajshahi was complete without them. The bride's family filled them with sweets and sent them to the groom's house, and guests judged the family by the pots before they tasted the sweets.",
    "Every part of the work is old. The clay comes from the bank of the same river; the brush is made of goat's hair; yellow fish, red lotuses and green parrots swim and sit in the same order as in his grandfather's time. \"I may change the eye of the fish,\" he says, \"but not the fish.\"",
    "Plastic boxes ended the trade almost completely. In his village forty families once made these pots; now there is one. But two years ago his daughter photographed a pot and put it on the internet. Orders came from people who had never been to a village wedding. They do not put sweets in the pots. They put them on shelves, under a light. Sushanta is glad of the money, and a little puzzled. \"A pot that stays empty,\" he smiles, \"is it still a pot?\"",
  ], [
    ["Shokher hari were mainly used", ["for cooking rice", "for carrying water", "for storing seeds", "for sending wedding sweets"], 3, "বিয়েতে মিষ্টি ভরে পাঠানো হতো।"],
    ["What did guests judge by looking at the pots?", ["the bride's family", "the taste of the sweets", "the price of clay", "the potter's age"], 0, "guests judged the family by the pots."],
    ["\"I may change the eye of the fish, but not the fish\" shows that he", ["cannot paint fish", "dislikes old designs", "keeps the tradition with small changes", "copies other painters"], 2, "ছোট বদল চলে, মূল নকশা নয়।"],
    ["What nearly destroyed the craft?", ["lack of clay", "plastic boxes", "the internet", "high taxes"], 1, "Plastic boxes ended the trade almost completely."],
    ["Who brought new buyers to Sushanta?", ["his daughter", "his grandfather", "a shopkeeper", "a bride's family"], 0, "মেয়ে ছবি তুলে internet-এ দিয়েছিল।"],
  ], [
    ["Why were these pots important at weddings?", "They carried sweets to the groom's house and showed the taste and honour of the bride's family.", ["sweet|gift", "honour|taste|judge|family|status"]],
    ["What in the work has not changed since his grandfather's days?", "The river clay, the brush of goat's hair and the order of the pictures are still the same.", ["clay|brush|colour", "picture|order|design|fish|same|lotus|parrot"]],
    ["How many families make the pots now, and how many did before?", "Only one family makes them now, though there were forty of them in the past.", ["one|single", "forty|40"]],
    ["How do the new buyers use the pots?", "They keep the pots on shelves as decoration and put nothing inside.", ["shel|decorat|show|display|light", "empty|nothing|not|decorat"]],
    ["Why is Sushanta puzzled?", "He earns money again, but he wonders if a pot without any use is a real pot.", ["use|empty|nothing|inside", "pot|real|wonder"]],
  ]],
  ["The Wall That Spoke", [
    "For years the long wall beside the bus stand was the ugliest thing in town. Posters covered posters, and the corner smelt so bad that passengers held their breath. The town council painted it white three times. Each time it was dirty again within a week.",
    "Then some students of the local college asked for the wall. They had no plan to hide it; they wanted to talk on it. First they sat at the bus stand for five days and asked people what they missed most in the town. An old boatman missed the canal that had been filled. A garment worker missed the sky she used to see at home. A child missed a giraffe, though she had never seen one.",
    "All of it went on the wall: the canal with its boats, a huge evening sky, and a giraffe looking down at the buses. That was fourteen months ago. Nobody has put up a poster since. The tea seller opposite thinks he knows why. \"People do not spoil what they are in,\" he says. The boatman comes every Friday and stands in front of his canal.",
  ], [
    ["What happened each time the council painted the wall?", ["It was praised.", "The rain washed it.", "It soon became dirty again.", "Students drew on it."], 2, "dirty again within a week."],
    ["What did the students do before they painted?", ["They collected posters.", "They listened to people.", "They closed the bus stand.", "They asked for money."], 1, "পাঁচ দিন বসে মানুষের কথা শুনেছিল।"],
    ["What did the garment worker miss?", ["the open sky", "the canal", "her factory", "a giraffe"], 0, "the sky she used to see at home."],
    ["\"People do not spoil what they are in\" suggests that people", ["like to be photographed", "are afraid of the council", "cannot reach the wall", "care for what belongs to them"], 3, "নিজের গল্প যেখানে আছে, সেটা মানুষ যত্নে রাখে।"],
    ["Why does the boatman come every Friday?", ["to catch a bus", "to clean the wall", "to see the picture of what he lost", "to sell his boat"], 2, "ভরাট হয়ে যাওয়া খালটি ছবিতে দেখেন।"],
  ], [
    ["Describe the wall before the students worked on it.", "It was ugly and smelly, and it was covered with layers of posters.", ["ugly|dirty|smel|stink", "poster"]],
    ["How did the students choose what to paint?", "They asked the people at the bus stand what they missed most in the town.", ["ask|talk|listen|question", "miss|lost|want|people"]],
    ["Why is the giraffe a surprising wish?", "The child missed an animal which she had never seen in her life.", ["never|not", "see|saw|seen"]],
    ["How do we know that the painting succeeded?", "No poster has been stuck on the wall for more than a year.", ["poster|clean|dirty", "year|month|since|nobody|no"]],
    ["Why did white paint fail where the pictures worked?", "White paint meant nothing to the people, but the pictures showed their own lives and memories.", ["white|nothing|empty|plain", "own|their|memor|stor|life|lives"]],
  ]],
  // Myths and Literature
  ["The Bell of Dhaleshwari", [
    "The people of Char Kanai tell this story when the river is angry. Long ago, they say, a merchant promised the river a bronze bell if she let his seven boats pass through a storm. The storm stopped. The merchant reached home, counted his gold, and sent the river a bell of clay painted to look like bronze.",
    "The river said nothing. But from that day his own voice began to ring. Whenever he told a lie, however small, a deep sound came out of his chest, and everyone in the market turned round. He could no longer say that his old rice was new, or that a torn cloth was whole. In a year he was the poorest merchant on the river, and, to his surprise, the most trusted.",
    "At last he took a real bell to the deepest bend and let it go. His chest fell silent. He found, however, that he had lost the habit of lying. Fishermen of Char Kanai still say that on a still night you can hear a bell under the water. It rings, they add, looking hard at the children, when somebody has not told the truth.",
  ], [
    ["What did the merchant promise the river?", ["a bronze bell", "seven boats", "a bag of gold", "a new song"], 0, "promised the river a bronze bell."],
    ["How did he try to cheat her?", ["by hiding his boats", "by running away", "by sending an empty boat", "by sending a clay bell"], 3, "রং করা মাটির ঘণ্টা পাঠিয়েছিলেন।"],
    ["What happened when he told a lie?", ["His boat sank.", "A sound came from his chest.", "He lost his sight.", "The river rose."], 1, "a deep sound came out of his chest."],
    ["He became \"the most trusted\" because", ["he was rich again", "he gave away rice", "people knew he could not lie", "the river praised him"], 2, "মিথ্যা বললেই ধরা পড়তেন, তাই সবাই বিশ্বাস করত।"],
    ["Why do the fishermen look hard at the children?", ["to teach them to be truthful", "to make them sleep", "to ask for help", "to count them"], 0, "গল্পটি আসলে সত্য বলার শিক্ষা।"],
  ], [
    ["Why did the merchant need the river's help?", "His seven boats were caught in a storm and he wanted them to pass safely.", ["storm", "boat|safe|pass"]],
    ["How did the river punish him?", "She made his chest ring like a bell whenever he told a lie.", ["ring|sound|bell", "lie|lying|lied|untrue"]],
    ["Why did he become poor at first?", "He could not cheat his buyers any more by praising bad rice and torn cloth.", ["cheat|lie|lying|false|truth", "buyer|customer|rice|cloth|sell|goods"]],
    ["What had changed in him when he threw the real bell?", "He had become honest, for he had forgotten how to lie.", ["honest|truth|lie|lying", "habit|forg|become|became|lost|chang"]],
    ["What is the purpose of such a legend?", "It teaches people, above all children, to keep their word and tell the truth.", ["teach|learn|lesson|moral", "truth|honest|promise|word|lie"]],
  ]],
  ["Why Old Stories Stay", [
    "A story has no bones, no walls and no guards. Empires have all three, and yet it is the story that lives longer. Nobody now pays tax to the kings of old Bengal, but every rainy season somebody tells again how Behula sat on a raft beside her dead husband and refused to give him up to the snake goddess.",
    "Some scholars explain this in a practical way. In a land of floods and snakes, they say, a tale about a brave woman on a raft was a kind of training: it told people what to fear and how to go on. Others point out that such tales were never written by one person. Each teller dropped what bored the listeners and kept what made them lean forward. After five hundred years of this, only the best parts remain.",
    "There may be a simpler reason. When a grandmother begins, \"Once there was a river\", the child asks, \"Which river?\" and she points through the window. The old story moves into the child's own village and lives there. It does not stay because it is old. It stays because it is always about here.",
  ], [
    ["What does the writer compare with empires?", ["rivers", "scholars", "stories", "walls"], 2, "সাম্রাজ্যের চেয়ে গল্প বেশি দিন বাঁচে।"],
    ["Behula is remembered for her", ["courage and love", "great wealth", "fear of water", "songs about kings"], 0, "মৃত স্বামীকে ছাড়েননি।"],
    ["According to some scholars, the tale prepared people for", ["war and trade", "floods and snakes", "marriage", "long journeys abroad"], 1, "In a land of floods and snakes … a kind of training."],
    ["\"Lean forward\" here shows that the listeners were", ["tired", "angry", "sleepy", "interested"], 3, "আগ্রহে সামনে ঝুঁকে শোনা।"],
    ["The grandmother points through the window to", ["call a neighbour", "show the weather", "bring the story close to the child", "end the story"], 2, "গল্পটি শিশুর নিজের গ্রামে এসে যায়।"],
  ], [
    ["What did Behula refuse to do?", "She refused to let the snake goddess take her dead husband from her.", ["husband", "goddess|give|let|leave|left"]],
    ["How could such a tale be useful to people long ago?", "It warned them of dangers like floods and snakes and gave them courage to live on.", ["danger|flood|snake|fear|warn", "courage|brave|go on|live|how"]],
    ["How did the tellers improve the story over the years?", "They left out the dull parts and kept those which the listeners enjoyed.", ["dull|bor|left out|drop|remov", "kept|keep|enjoy|interest|best|like"]],
    ["What is the writer's own reason for the long life of old stories?", "Every teller sets them in the listener's own place, so they always feel near.", ["own|near|here|close|village|place", "feel|always|listener|child|set|about"]],
    ["Why does the writer mention the kings of old Bengal?", "To show that even powerful rulers are forgotten while a tale is still told.", ["power|king|ruler|empire|tax", "forgot|gone|still|told|longer|live"]],
  ]],
  // History
  ["The Tin Box under the Bed", [
    "When Farhana's grandfather died, the family found a tin box under his bed. They expected land papers. Inside were eleven letters, a bus ticket and half a comb. All the letters were written between June and November 1971, in pencil, on the back of cigarette packets and pages of a school exercise book.",
    "The writer was his younger brother, Mintu, nineteen years old, who had crossed the border to train as a fighter. He wrote little about the war. He complained of mosquitoes. He asked whether the brown cow had given birth. In the seventh letter he wrote that he had taught four men to sign their names, \"so that they can sign when we are paid in a free country\". The last letter said he would be home before the winter vegetables.",
    "Farhana, who teaches history, had described the war to her classes for ten years with dates and maps. Now she does it with a brown cow. Her students, she says, used to ask how many people died. These days they ask what happened to Mintu, and then the room becomes very quiet.",
  ], [
    ["What did the family expect to find in the box?", ["old letters", "land papers", "money", "photographs"], 1, "They expected land papers."],
    ["The letters were written on waste paper probably because", ["Mintu was careless", "his brother liked it", "it looked beautiful", "proper paper was not available"], 3, "যুদ্ধের সময় যা পেয়েছেন তাতেই লিখেছেন।"],
    ["What do Mintu's letters mostly talk about?", ["battles he won", "ordinary things of home", "his officers", "the price of food"], 1, "মশা, গাভি, শীতের সবজি: ঘরের কথা।"],
    ["The four men learnt to sign because they", ["hoped for a free country", "wanted to write letters", "were asked by the school", "had land papers"], 0, "so that they can sign when we are paid in a free country."],
    ["The quiet room suggests that the students", ["are bored", "have not understood", "feel the loss of a real person", "want to go home"], 2, "সংখ্যা নয়, একজন মানুষের হারিয়ে যাওয়া টের পায়।"],
  ], [
    ["What was found in the tin box?", "There were eleven letters, a bus ticket and a broken comb in it.", ["letter", "ticket|comb"]],
    ["Who was Mintu?", "He was the grandfather's younger brother, a young man of nineteen who went to fight in 1971.", ["brother", "fight|war|1971|freedom|train"]],
    ["What good work did Mintu do in the camp?", "He taught four fighters how to write their own names.", ["taught|teach", "name|sign|write"]],
    ["How has Farhana's way of teaching changed?", "Earlier she used dates and maps, but now she tells the story of one person through the letters.", ["date|map", "story|letter|cow|person|mintu"]],
    ["What probably happened to Mintu, and how do you know?", "He was probably killed in the war, because no letter came after November.", ["kill|die|dead|death|martyr|never", "last|letter|november|return|came|come"]],
  ]],
  ["A Speech of Two Minutes", [
    "We often think that great speeches must be long. In November 1863 two men spoke at the opening of a soldiers' cemetery at Gettysburg in the United States. The first, Edward Everett, was the most famous speaker of the day, and he spoke for two hours. The second was Abraham Lincoln, the President. He spoke for about two minutes.",
    "He used fewer than three hundred words, and most of them were short ones. He did not describe the battle. He said that the living could not honour that ground more than the dead had already done; their duty was to finish the work, so that government \"of the people, by the people, for the people\" should not disappear from the earth.",
    "The next day Everett wrote to the President. He would be glad, he said, if he had come as near to the central idea in two hours as Lincoln had in two minutes. Today hardly anyone can quote a line of the long speech. The short one is carved in stone, and children learn it by heart.",
  ], [
    ["Where were the speeches given?", ["in a parliament", "in a school", "on a ship", "at a cemetery"], 3, "a soldiers' cemetery at Gettysburg."],
    ["Everett was", ["a well-known speaker", "the President", "a soldier", "a poet"], 0, "the most famous speaker of the day."],
    ["According to Lincoln, the living should", ["build more monuments", "forget the battle", "complete the unfinished work", "describe the dead"], 2, "their duty was to finish the work."],
    ["Everett's letter to the President expresses", ["jealousy", "admiration", "anger", "doubt"], 1, "নিজের দুই ঘণ্টার চেয়ে দুই মিনিটকে বড় মানেন।"],
    ["The passage shows that a great speech depends on", ["its length", "the weather", "difficult words", "a clear idea"], 3, "ছোট শব্দ, স্পষ্ট ভাবনা।"],
  ], [
    ["How did the two speeches differ in length?", "Everett spoke for two hours while Lincoln took only about two minutes.", ["hour", "minute"]],
    ["What was special about Lincoln's language?", "He used few words, and most of them were simple and short.", ["few|less|three hundred", "short|simple|easy"]],
    ["What kind of government did Lincoln want to save?", "He wanted to save democracy, a government which belongs to the people themselves.", ["democra|government|rule", "people"]],
    ["What did Everett admit in his letter?", "He admitted that Lincoln had expressed the main idea far better in a much shorter time.", ["lincoln|president", "idea|better|short|minute|time"]],
    ["Why do we still remember the short speech?", "We remember it because its thought is clear and noble and its words are easy to learn.", ["clear|idea|noble|thought|meaning|simple", "word|learn|remember|easy|heart|short"]],
  ]],
  // Human Rights
  ["The Ramp", [
    "The high school at Sonapur had eleven steps at its gate. For most students they were nothing. For Tanim, who uses a wheelchair, they were a wall. Every morning two friends lifted him, chair and all, and every afternoon they carried him down. Everybody praised the two friends. A newspaper even printed their picture.",
    "Tanim was grateful, and he was ashamed of not being more grateful. In Class Nine he finally wrote to the school committee. \"My friends are kind,\" the letter said. \"But if they are absent, I am absent. I do not wish to depend on kindness in order to go to school. I am asking for a slope.\"",
    "One member replied that the money could be better spent, since there was only one such student. Tanim answered with a question: was there one student because only one child in the area was disabled, or because of the eleven steps? The ramp was built in nine days from old bricks. The next January three new wheelchairs rolled up it. So, by the way, did the cook's rice sacks and the teacher who had broken her ankle.",
  ], [
    ["For Tanim the eleven steps were", ["a game", "a barrier", "a help", "a habit"], 1, "they were a wall: বাধা।"],
    ["Why did Tanim write to the committee?", ["to complain of his friends", "to leave the school", "to get a new wheelchair", "to be able to enter by himself"], 3, "কারও দয়ার উপর নির্ভর না করে ঢুকতে।"],
    ["What did one member object to?", ["spending money on one student", "the use of old bricks", "the newspaper picture", "the length of the letter"], 0, "the money could be better spent, since there was only one such student."],
    ["Tanim's question to the member suggested that", ["the school was too small", "his friends were tired", "the steps kept other children away", "the member was absent"], 2, "সিঁড়ির কারণেই অন্যরা আসত না।"],
    ["The last sentence shows that the ramp", ["was too costly", "helped many people", "was soon broken", "was only for Tanim"], 1, "রাঁধুনি, শিক্ষক: সবার কাজে লাগল।"],
  ], [
    ["How did Tanim get into the school before?", "Two of his friends lifted him up the steps in his wheelchair every day.", ["friend", "lift|carr"]],
    ["Why was he not fully happy with his friends' help?", "He could not attend school without them, and he wanted to be independent.", ["depend|independ|without|absent|own", "school|friend|help|them|want"]],
    ["What did he ask the school for?", "He asked for a slope so that his wheelchair could go up by itself.", ["slope|ramp", "chair|himself|itself|enter|alone|own"]],
    ["What happened in the next January?", "Three more students in wheelchairs were able to join the school.", ["three", "chair|student|join|came|child"]],
    ["What is the difference between kindness and a right in this story?", "Kindness depends on the wish of others, but a right is always there for a person.", ["kind|friend|help", "right|depend|always|wish|own"]],
  ]],
  ["Morning at the Brick Field", [
    "Before the sun is up, nine-year-old Jahanara has already turned two hundred bricks. Wet bricks must be turned so that both sides dry, and small hands, the manager says, do it without breaking the corners. Her family took a loan of twenty thousand taka from him in the month of Ashwin. They live beside the kiln until the rains, and everybody works, because the loan is counted in bricks.",
    "No one at the field thinks he is cruel. The manager gives the children biscuits on Fridays. Jahanara's father says that at least she is in front of his eyes. She herself says she likes counting. She can count up to a thousand, though she cannot write any of it.",
    "Last winter a health worker began to hold a class there for two hours each afternoon, under a sheet of plastic. She also explained the law to the manager: a child of this age may not be employed at all. He stopped the children's work in the mornings, slowly and with much grumbling, when the buyers began to ask about it. Jahanara can now write her thousand. The first thing she wrote with it was the number of bricks her family still owed.",
  ], [
    ["Why are children used to turn the bricks?", ["They work faster than men.", "They ask for the work.", "They do not damage the corners.", "They live far away."], 2, "small hands … do it without breaking the corners."],
    ["The family lives at the brick field because", ["they have a debt to pay", "they own the land", "the school is near", "they love the place"], 0, "ধার শোধ হয় ইট গুনে।"],
    ["\"At least she is in front of his eyes\" shows that the father", ["is proud of her work", "does not care for her", "cannot see well", "finds comfort in her being near"], 3, "কাছে আছে, এটুকুই সান্ত্বনা।"],
    ["What finally made the manager stop the children's work?", ["the children's tears", "questions from the buyers", "the rains", "the father's request"], 1, "when the buyers began to ask about it."],
    ["What did Jahanara write first?", ["her own name", "a letter", "the law", "the family's debt"], 3, "the number of bricks her family still owed."],
  ], [
    ["What work did Jahanara do every morning?", "She turned over wet bricks so that they could dry on both sides.", ["turn", "brick"]],
    ["How was the family's loan to be paid back?", "They had to pay it with their work, by making a fixed number of bricks.", ["work|labour", "brick"]],
    ["Who brought a change to the field, and how?", "A health worker did it by opening a class and telling the manager about the law.", ["health", "class|teach|law|school"]],
    ["Why does the writer say that no one there thinks he is cruel?", "Everyone has an excuse, so a wrong thing looks normal to them.", ["excuse|normal|usual|ordinary|biscuit|think", "wrong|child|cruel|work|them"]],
    ["Is Jahanara free at the end? Give a reason.", "She is not fully free, because her family must still pay the debt though she can now study.", ["not|no|partly", "debt|loan|owe|brick"]],
  ]],
  // Dreams
  ["The Dream Notebook", [
    "For a psychology project, Class Eleven at a Khulna college kept dream notebooks for thirty days. The rule was simple: write before you get up, before you speak, and before you touch your phone. On the first morning most pages were blank. \"I do not dream,\" twelve students declared.",
    "By the tenth day only one of them still said so. Their teacher explained that nearly everybody dreams several times a night, but that a dream is like writing on wet sand: unless you look at once, the next wave takes it. What had changed was not their sleep but their attention.",
    "Then they compared the notebooks. There was little magic in them. Examinations came up again and again, and in these dreams pens refused to write. Lost shoes, late buses and water were common. Two students had dreamt of the same dead teacher in the same week, and were shaken, until they remembered that his photograph had been hung in the corridor eight days before. \"So dreams do not tell us the future,\" one girl wrote on the last page. \"They tell us what we were carrying when we fell asleep.\"",
  ], [
    ["When did the students have to write?", ["before sleeping", "after breakfast", "as soon as they woke up", "during the class"], 2, "before you get up, before you speak."],
    ["The dream is compared to writing on wet sand because it", ["disappears quickly", "is beautiful", "is cold", "can be read by all"], 0, "ঢেউ এসে মুছে দেয়।"],
    ["Why did more students remember their dreams later?", ["They slept longer.", "They paid more attention.", "They had better dreams.", "They used their phones."], 1, "not their sleep but their attention."],
    ["What explained the two dreams of the same teacher?", ["a ghost in the college", "a story they had read", "a friend's joke", "his photograph in the corridor"], 3, "আট দিন আগে ছবিটি টাঙানো হয়েছিল।"],
    ["\"What we were carrying\" means", ["our school bags", "our thoughts and worries", "our shoes and pens", "our notebooks"], 1, "ঘুমানোর সময় মনে যা ছিল।"],
  ], [
    ["What did twelve students say on the first day?", "They said that they never had any dreams.", ["dream", "not|never|no"]],
    ["Why were they not allowed to touch the phone first?", "Any other activity would make them forget the dream at once.", ["forg|lose|lost|attention|disappear", "dream|activity|phone|once|quick"]],
    ["What were the common subjects of their dreams?", "They often dreamt of examinations, lost shoes, late buses and water.", ["exam", "shoe|bus|water|pen"]],
    ["How did the students feel about the dead teacher, and what calmed them?", "They were frightened at first, but the photograph in the corridor explained everything.", ["fright|shak|fear|afraid|scare|shock", "photo|picture"]],
    ["What did the class learn about dreams?", "Dreams come from our daily worries and memories and do not show the future.", ["worr|memor|thought|daily|mind|life", "future"]],
  ]],
  ["The Pilot Who Feared Ladders", [
    "Everyone who visits Captain Sadia Rahman's house laughs at the same thing: her son changes the light bulbs. She has flown passengers across three oceans, and she cannot stand on a ladder. At the second step her knees begin to shake.",
    "As a girl in Barishal she used to lie on the roof of the launch and follow the white lines of aeroplanes. When she told her uncle that she would fly one, he took her up the ladder to the water tank. She cried to come down. \"There goes your pilot,\" he said, and the family repeated it for years.",
    "She believed them until Class Ten. Then a physics teacher told her something nobody had thought of: fear of falling from a height and the wish to see from a height live in different rooms of the mind. In a cockpit, he said, you do not stand on the edge of anything; you sit, and you are in charge. She sent in her first application that month, and was refused twice. \"People think a dream is the opposite of fear,\" she tells schoolgirls now. \"Mine had to sit beside it the whole way.\"",
  ], [
    ["What do visitors find funny?", ["A pilot is afraid of ladders.", "The house has no lights.", "Her son wants to fly.", "She lives on a roof."], 0, "she cannot stand on a ladder."],
    ["Her uncle took her up to the water tank to", ["show her the view", "repair the tank", "watch aeroplanes", "test her courage"], 3, "পাইলট হবে শুনে সাহস পরখ করেছিলেন।"],
    ["\"There goes your pilot\" was said", ["with pride", "as a joke against her", "as good advice", "with fear"], 1, "ঠাট্টা করে, পরিবার বছরের পর বছর বলেছে।"],
    ["The physics teacher helped her to see that", ["ladders are safe", "flying is easy", "her fear need not stop her", "she should study physics"], 2, "ভয় আর ইচ্ছা মনের আলাদা ঘরে থাকে।"],
    ["How did Sadia treat her fear?", ["She lived and worked with it.", "She lost it at once.", "She hid it from everyone.", "She gave up because of it."], 0, "Mine had to sit beside it the whole way."],
  ], [
    ["How did Sadia's dream of flying begin?", "As a child she watched the white lines of aeroplanes from the roof of a launch.", ["aeroplane|plane|sky|line", "roof|launch|child|girl|watch"]],
    ["Why did her family stop believing in her dream?", "She cried with fear when her uncle took her up a ladder.", ["cr|fear|afraid", "ladder|tank|height|uncle"]],
    ["How is a cockpit different from a ladder, according to the teacher?", "In a cockpit one sits safely and controls everything instead of standing at an edge.", ["sit|seat", "control|charge|edge|safe"]],
    ["What shows that she did not give up easily?", "She continued to apply even after she had been rejected two times.", ["refus|reject|fail|apply|appli", "two|twice|continu|again|second"]],
    ["What message does she give to schoolgirls?", "One can follow a dream even when fear goes along with it.", ["dream|goal", "fear|afraid"]],
  ]],
]);
