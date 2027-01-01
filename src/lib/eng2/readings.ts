/*
 * The punctuation lab: the same words, and what the marks make of them. A pair has two right readings with two meanings;
 * a talk has one. Written like the sets (lib/course-kit/marks-text.ts). Our own sentences.
 */
export type MarksText = { id: string; name: string; readings: { text: string; bn: string }[] };
export const MARKS_TEXTS: MarksText[] = [
  { id: "eat", name: "Grandma", readings: [{ text: "Let's eat,^ Grandma.", bn: "দাদিকে ডেকে বলা হচ্ছে, চলো খাই।" }, { text: "Let's eat Grandma.", bn: "সর্বনাশ! বলা হচ্ছে, চলো দাদিকে খাই।" }] },
  { id: "late", name: "Who is late?", readings: [{ text: `The teacher said, "Rahim is late."`, bn: "রহিম দেরি করেছে, বলছেন শিক্ষক।" }, { text: `"The teacher," said Rahim, "is late."`, bn: "শিক্ষক দেরি করেছেন, বলছে রহিম।" }] },
  { id: "sorry", name: "Sorry", readings: [{ text: "I'm sorry,- you can't come.", bn: "দুঃখিত, তুমি আসতে পারবে না। (আমি মানা করছি)" }, { text: "I'm sorry you can't come.", bn: "তুমি আসতে পারছ না বলে আমার খারাপ লাগছে।" }] },
  { id: "no", name: "No help", readings: [{ text: "No,* help is needed.", bn: "না, সাহায্য লাগবে।" }, { text: "No help is needed.", bn: "কোনো সাহায্য লাগবে না।" }] },
  { id: "brothers", name: "My brother", readings: [{ text: "My brother,- who lives in Khulna,- is a doctor.", bn: "আমার একটিই ভাই। সে খুলনায় থাকে, সে ডাক্তার।" }, { text: "My brother who lives in Khulna is a doctor.", bn: "আমার একাধিক ভাই। যে খুলনায় থাকে, সে-ই ডাক্তার।" }] },
  { id: "talk1", name: "Talk 1", readings: [{ text: `"Where are you going,^ Mina?" asked her mother.`, bn: "মা মিনাকে ডেকে প্রশ্ন করছেন।" }] },
  { id: "talk2", name: "Talk 2", readings: [{ text: `Rafi said, "I've lost my father's umbrella."`, bn: "রাফি নিজের মুখে বলছে, বাবার ছাতা হারিয়েছে।" }] },
  { id: "talk3", name: "Talk 3", readings: [{ text: `"Yes,* sir," said Tania, "I'm ready."`, bn: "একটি sentence, মাঝে said Tania ঢুকে দুই ভাগ হয়েছে।" }] },
  { id: "talk4", name: "Talk 4", readings: [{ text: `"What a goal!/." cried Nabil. "Who scored it?"`, bn: "প্রথমে বিস্ময়, তারপর নতুন sentence-এ প্রশ্ন।" }] },
];
