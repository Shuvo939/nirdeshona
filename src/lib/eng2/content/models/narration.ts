import { asSets } from "./set";

/* Question 7 of the model tests (../narration-sets.ts has the format): a talk of five sentences. Our own; server only. */
/** "… asked him": the ways to report a question. */
const ask = (o: string) => `[asked ${o}/enquired of ${o}/inquired of ${o}/wanted to know from ${o}/asked]`;
/** "… told him that": the ways to report a statement. */
const tell = (o: string) => `[told ${o}/replied/said/replied to ${o}/said to ${o}/answered][ that/]`;
const IF = "[if/whether]", WOW = "[ with joy/ with delight/ with wonder/ in wonder/ in admiration/] that";
const yes = (who: string, short: string, no = false) => `${who} [replied/said/answered][ that/] ${short}|${who} [replied/answered] in the ${no ? "negative" : "affirmative"}|${who} replied in the ${no ? "negative" : "affirmative"} and said that ${short}`;
const talk = (...l: [old: string, answers: string, rule: string, signal: string, ask?: "Direct"][]) => l.map(([old, answers, rule, signal, to = "Indirect"]) => `{${old} → ${to}|${answers}#${rule}@${signal}}`).join("\n");

export const MODEL_NARRATION = asSets([
  ["The lost umbrella", talk(
    ["“Have you seen my umbrella?” Father said to me.", `Father ${ask("me")} ${IF} I had seen his umbrella`, "yesno", "Have you"],
    ["“I saw it on the bus yesterday,” I said to him.", `I ${tell("him")} I had seen it on the bus [the previous day/the day before]`, "time", "yesterday"],
    ["“Why did you not bring it?” he said to me.", `He ${ask("me")} why I had not brought it`, "wh", "Why"],
    ["“Please do not be angry with me,” I said to him.", "I [requested/begged/asked] him not to be angry with me", "request", "Please"],
    ["“Look for it at the bus station,” he said to me.", "He [told/ordered/asked/advised] me to look for it at the bus station", "order", "Look"])],
  ["At the ticket counter", talk(
    ["“Can I get two tickets to Sylhet?” the man said to the clerk.", `The man ${ask("the clerk")} ${IF} he could get two tickets to Sylhet`, "yesno", "Can I"],
    ["“There are no seats for today,” the clerk said to him.", `The clerk ${tell("him")} there were no seats for that day`, "time", "today"],
    ["“What shall I do?” the man said to him.", `The man ${ask("him")} what he [should/would] do`, "wh", "What"],
    ["“Take the train tomorrow morning,” the clerk said to him.", "The clerk [told/advised/asked] him to take the train [the next morning/the following morning]", "order", "Take"],
    ["“Thank you for your advice,” the man said to him.", "The man thanked him for his advice", "wish", "Thank you"])],
  ["Two sisters and a cake", talk(
    ["“What a nice cake you have made!” Tania said to her sister.", `Tania exclaimed${WOW} [her sister/she] had made a very nice cake`, "exclaim", "What a"],
    ["“I learned it from Mother,” her sister said to her.", `Her sister ${tell("her")} she had [learned/learnt] it from [Mother/their mother/her mother]`, "say", "learned"],
    ["“May I have a piece?” Tania said to her.", `Tania ${ask("her")} ${IF} she [might/could] have a piece`, "yesno", "May I"],
    ["“No, you may not,” her sister said.", yes("Her sister", "she might not", true), "reply", "No"],
    ["“Let us wait for Father,” she said to Tania.", "She [proposed/suggested] to Tania that they should wait for [Father/their father]|She suggested that they should wait for [Father/their father]", "let", "Let us"])],
  ["The sun and the earth", talk(
    ["“Does the earth move round the sun?” a student said to the teacher.", `A student ${ask("the teacher")} ${IF} the earth [moves/moved] round the sun`, "yesno", "Does"],
    ["“Yes, it does,” the teacher said.", yes("The teacher", "it [does/did]"), "reply", "Yes"],
    ["“The earth takes a year to go round the sun,” he said to the students.", `He ${tell("the students")} the earth takes a year to go round the sun`, "truth", "চিরসত্য"],
    ["“Who will draw the picture?” he said to them.", `He ${ask("them")} who would draw the picture`, "wh", "Who"],
    ["“Please look at the map first,” he said to Raju.", "He [requested/asked] Raju to look at the map first", "request", "Please"])],
  ["A visitor from abroad", talk(
    ["“How do you like our country?” Nasrin said to Mr Brown.", `Nasrin ${ask("Mr Brown")} how he liked [their/her] country`, "wh", "How"],
    ["“It is a green and beautiful country,” he said to her.", `He ${tell("her")} it was a green and beautiful country`, "say", "is"],
    ["“Did you visit Sylhet last week?” she said to him.", `She ${ask("him")} ${IF} he had visited Sylhet [the previous week/the week before]`, "time", "last week"],
    ["“How green the hills are!” he said.", `He exclaimed${WOW} the hills were very green`, "exclaim", "How green"],
    ["“May you visit us again,” she said to him.", "She [wished/prayed] that he might visit them again|She wished him to visit them again", "wish", "May"])],
  ["The bicycle", talk(
    ["Ratul asked his father if he would buy him a bicycle.", "Ratul said to his father, “[Will/Would] you buy me a bicycle?”|“[Will/Would] you buy me a bicycle?” Ratul said to his father", "direct", "if", "Direct"],
    ["His father asked him why he needed it.", "His father said to him, “Why do you need it?”|“Why do you need it?” his father said to him", "direct", "why", "Direct"],
    ["“I have to walk three miles every day,” Ratul said to him.", `Ratul ${tell("him")} he had to walk three miles every day`, "say", "have to"],
    ["“Do well in your exam,” his father said to him.", "His father [told/advised/asked] him to do well in his exam", "order", "Do well"],
    ["“I will do my best,” Ratul said.", "Ratul [said/replied/answered/promised][ that/] he would do his best", "say", "will"])],
  ["The wounded bird", talk(
    ["“The bird cannot fly,” Moni said to her brother.", `Moni ${tell("her brother")} the bird could not fly`, "say", "cannot"],
    ["“Do not touch its wing,” he said to her.", "He [told/advised/asked/warned/ordered] her not to touch its wing|He forbade her to touch its wing", "order", "Do not"],
    ["“Is it going to die?” she said to him.", `She ${ask("him")} ${IF} it was going to die`, "yesno", "Is it"],
    ["“If I were a doctor, I would save it,” he said to her.", `He ${tell("her")} if he were a doctor, he would save it|He ${tell("her")} if he had been a doctor, he would have saved it`, "truth", "If I were"],
    ["“Alas! It has closed its eyes,” she said.", "She exclaimed with [sorrow/grief/great sorrow] that it had closed its eyes", "exclaim", "Alas"])],
  ["Buying mangoes", talk(
    ["“How much are these mangoes?” I said to the seller.", `I ${ask("the seller")} how much those mangoes were`, "time", "these"],
    ["“They are one hundred taka a kilo,” he said to me.", `He ${tell("me")} they were one hundred taka a kilo`, "say", "are"],
    ["“Did they come from Rajshahi?” I said to him.", `I ${ask("him")} ${IF} they had come from Rajshahi`, "yesno", "Did"],
    ["“Yes, they did,” he said.", yes("He", "they had"), "reply", "Yes"],
    ["“Please taste one of them,” he said to me.", "He [requested/asked] me to taste one of them", "request", "Please"])],
  ["Before the launch leaves", talk(
    ["“Good evening, everybody,” the captain said to the passengers.", "The captain [wished/bade] [the passengers/all the passengers/everybody] good evening|The captain wished the passengers a good evening|The captain wished good evening to the passengers", "wish", "Good evening"],
    ["“We shall reach Bhola tomorrow morning,” he said to them.", `He ${tell("them")} they [would/should] reach Bhola [the next morning/the following morning]`, "time", "tomorrow"],
    ["“Where are the life jackets kept?” a woman said to him.", `A woman ${ask("him")} where the life jackets were kept`, "wh", "Where"],
    ["“They are under your seats,” he said to the passengers.", `He ${tell("the passengers")} they were under their seats`, "say", "are"],
    ["“Let us begin our journey,” he said to them.", "He [proposed/suggested] to them that they should begin their journey|He suggested that they should begin their journey", "let", "Let us"])],
  ["Grandmother and the tiger", talk(
    ["“Tell us a story,” the children said to their grandmother.", "The children [requested/asked/told] their grandmother to tell them a story", "order", "Tell"],
    ["“Do you want to hear about a tiger?” she said to them.", `She ${ask("them")} ${IF} they wanted to hear about a tiger`, "yesno", "Do you"],
    ["“Yes, we do,” they said.", yes("They", "they did"), "reply", "Yes"],
    ["“I saw a tiger when I was ten,” she said to them.", `She ${tell("them")} she had seen a tiger when she [was/had been] ten`, "say", "saw"],
    ["“How brave you were!” they said to her.", `They exclaimed${WOW} she [was/had been] very brave`, "exclaim", "How brave"])],
]);
