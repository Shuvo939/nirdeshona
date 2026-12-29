/*
 * The course's store of synonyms and antonyms (question 11), one line a word: word|kind|Bangla|same|opposite. The sets are
 * marked by it, the lessons and the lab show it. Kinds: a adjective, p adjective for people, v verb, n noun, d adverb, o other.
 * Checked word by word when written; add a line here and every place knows it.
 */
const LINES = `
accurate|a|নির্ভুল|exact, correct, precise|inaccurate, wrong, incorrect
achieve|v|অর্জন করা|gain, attain, accomplish, win, get, reach|lose, fail
act|v|কাজ করা|work, do, move, perform|rest, stop
active|p|সক্রিয়|busy, energetic, lively|inactive, idle, lazy, passive
advice|n|উপদেশ|counsel, guidance, suggestion, instruction|
afraid|p|ভীত|scared, frightened, terrified, fearful|brave, fearless, bold, unafraid
against|o|বিপক্ষে|opposed to|for, in favour of, with
alert|p|সতর্ক|watchful, careful, attentive, vigilant, cautious|careless, inattentive
always|d|সব সময়|ever, constantly, forever|never, seldom, rarely
amount|n|পরিমাণ|quantity, volume, sum|
ancient|a|প্রাচীন|old, very old, antique, age-old|modern, new, recent
angry|p|রাগান্বিত|furious, annoyed, enraged, cross|calm, pleased, happy
anxious|p|উদ্বিগ্ন|worried, uneasy, nervous, concerned, troubled|calm, unworried, relaxed
arrive|v|পৌঁছানো|come, reach, get to|leave, depart, go
attitude|n|মনোভাব|outlook, view, opinion, mindset, approach|
avoid|v|এড়ানো|shun, escape, evade, keep away from, dodge|face, seek, meet, confront
bad|a|খারাপ|evil, poor, wicked, harmful, terrible|good, fine, nice
beautiful|a|সুন্দর|pretty, lovely, charming, attractive|ugly, plain
begin|v|শুরু করা|start, commence|end, finish, stop, conclude
believe|v|বিশ্বাস করা|trust, accept|disbelieve, doubt, distrust, reject
best|a|সবচেয়ে ভালো|finest, greatest, top|worst
brave|p|সাহসী|bold, courageous, fearless, daring, heroic|cowardly, timid, fearful, afraid
bright|a|উজ্জ্বল|shining, brilliant, radiant|dull, dim, dark, gloomy
bring|v|আনা|carry, fetch, give, produce|take, take away, remove
build|v|নির্মাণ করা|make, construct, erect, set up|destroy, demolish, break, ruin
busy|a|ব্যস্ত|active, engaged, occupied|idle, quiet, free, lazy
calm|a|শান্ত|quiet, peaceful, still, tranquil, serene|excited, restless, violent, rough, agitated, angry
careful|p|সাবধানী|cautious, alert, attentive, watchful|careless, reckless, inattentive
carelessly|d|অসাবধানে|recklessly, negligently, heedlessly|carefully, cautiously, attentively
chance|n|দৈবাৎ ঘটনা|luck, accident, fortune|plan, design
change|v|বদলানো|alter, transform, modify|keep, preserve, retain
cheap|a|সস্তা|inexpensive, low-priced|dear, costly, expensive
cheat|v|ঠকানো|deceive, trick, swindle, defraud|
cheerful|p|প্রফুল্ল|happy, merry, jolly, joyful, glad|cheerless, gloomy, sad, unhappy
chief|a|প্রধান|main, principal, major, primary, leading|minor, unimportant, secondary
choose|v|বেছে নেওয়া|select, pick, opt for|reject, refuse
clear|a|পরিষ্কার|plain, distinct, understandable|unclear, vague, confusing
cold|a|ঠান্ডা|chilly, cool, freezing, icy|hot, warm
comfortable|a|আরামদায়ক|cosy, easy, pleasant|uncomfortable, uneasy, unpleasant
common|a|সাধারণ, প্রচলিত|usual, general, ordinary, widespread|rare, uncommon, unusual
confident|p|আত্মবিশ্বাসী|sure, certain, assured, self-assured|unsure, doubtful, diffident, uncertain
courage|n|সাহস|bravery, boldness, valour, daring|cowardice, fear, timidity
create|v|সৃষ্টি করা|make, produce, invent, generate, form|destroy
crowded|a|ভিড়ে ভরা|packed, full, congested|empty, deserted
cruel|p|নিষ্ঠুর|unkind, merciless, heartless, brutal, harsh|kind, merciful, gentle
cry|v|কাঁদা|weep, sob, wail|laugh, smile
damage|v|ক্ষতি, ক্ষতি করা|harm, hurt, injure, injury, destruction, loss, ruin, spoil|repair, mend
danger|n|বিপদ|risk, peril, hazard, threat|safety, security
dangerous|a|বিপজ্জনক|risky, unsafe, harmful, perilous, hazardous|safe, harmless
dark|a|অন্ধকার|black, gloomy, dim|bright, light, clear
deep|a|গভীর|profound|shallow
delay|v|দেরি করা|postpone, put off, defer|hasten, hurry, speed up
delicious|a|সুস্বাদু|tasty, savoury, yummy, delightful|tasteless, unsavoury
desire|v|আকাঙ্ক্ষা করা|want, wish, wish for, long for, crave|dislike, hate
destroy|v|ধ্বংস করা|ruin, spoil, demolish, wreck, damage|build, create, save, protect, preserve
determined|p|দৃঢ়প্রতিজ্ঞ|resolute, firm, resolved|undetermined, irresolute, hesitant, undecided, wavering
difficult|a|কঠিন|hard, tough, complex, complicated|easy, simple
diligent|p|পরিশ্রমী|hard-working, industrious, laborious|lazy, idle, indolent
dirty|a|নোংরা|unclean, filthy, foul|clean, neat, tidy
disciplined|p|সুশৃঙ্খল|orderly, trained, controlled|undisciplined, disorderly, unruly
disobey|v|অমান্য করা|break, violate, defy|obey, follow, comply with
distant|a|দূরবর্তী|far, faraway, remote, far-off|near, nearby, close
dry|a|শুকনো|arid, waterless|wet, moist, damp
dull|a|নিরানন্দ, অনুজ্জ্বল|boring, gloomy, dim, tedious|bright, lively, interesting
easy|a|সহজ|simple, effortless, light|difficult, hard, tough
educated|p|শিক্ষিত|literate, learned, schooled|uneducated, illiterate, ignorant
empty|a|খালি|vacant, bare, unoccupied|full, filled, occupied, crowded
encourage|v|উৎসাহ দেওয়া|inspire, motivate|discourage, dissuade
enemy|n|শত্রু|foe, opponent, rival|friend, ally
enjoy|v|উপভোগ করা|like, love, relish, delight in|dislike, hate
environment|n|পরিবেশ|surroundings, atmosphere|
equal|a|সমান|same, identical, even|unequal, different
expensive|a|ব্যয়বহুল|costly, dear, high-priced|cheap, inexpensive
experience|n|অভিজ্ঞতা|knowledge, practice, expertise|inexperience
explain|v|ব্যাখ্যা করা|clarify, describe, interpret, make clear|confuse
fail|v|ব্যর্থ হওয়া|be unsuccessful, flop|succeed, pass, win
fall|v|কমা, পড়া|drop, decrease, go down|rise, increase, go up
false|a|মিথ্যা|untrue, fake, wrong|true, correct, real, genuine
famous|a|বিখ্যাত|renowned, well-known, celebrated, noted|unknown, obscure, notorious
faulty|a|ত্রুটিপূর্ণ|defective, broken, imperfect, damaged|faultless, perfect
favourite|a|প্রিয়|best-loved, beloved, preferred, dearest|
fear|v|ভয় পাওয়া|dread, be afraid of|dare, face
fertile|a|উর্বর|productive, fruitful, rich|infertile, barren, unproductive
find|v|খুঁজে পাওয়া|discover, get, locate|lose, miss
first|a|প্রথম|earliest, initial|last, final
follow|v|মেনে চলা|obey, observe, abide by|break, disobey, violate
foolish|p|বোকা|silly, stupid, unwise|wise, clever, sensible, intelligent
foreign|a|বিদেশি|alien, overseas|native, local, domestic
forgive|v|ক্ষমা করা|pardon, excuse, spare|punish, blame
free|a|স্বাধীন, মুক্ত|independent, liberated, at liberty|bound, captive, controlled, unfree, dependent
frequent|a|ঘন ঘন ঘটে এমন|common, regular, repeated|rare, infrequent, occasional
fresh|a|তাজা, নির্মল|pure, clean, new|stale, polluted, rotten, impure
friendly|p|বন্ধুসুলভ|kind, warm, cordial, amiable|unfriendly, hostile
future|n|ভবিষ্যৎ|days to come, time to come|past
generous|p|উদার|kind, liberal, charitable, big-hearted|selfish, mean, miserly, stingy, ungenerous
gentle|a|কোমল|soft, mild, kind, tender|harsh, rough, rude, cruel
give|v|দেওয়া|offer, provide, supply, grant|take, receive
glorious|a|গৌরবময়|splendid, magnificent, grand|shameful, inglorious, disgraceful
glory|n|গৌরব|honour, fame, renown|shame, disgrace, dishonour
goal|n|লক্ষ্য|aim, target, objective, purpose, object|
good|a|ভালো|nice, fine, excellent, beneficial|bad, harmful, evil
grateful|p|কৃতজ্ঞ|thankful|ungrateful, thankless
gratitude|n|কৃতজ্ঞতা|gratefulness, thankfulness, thanks|ingratitude, ungratefulness
great|a|মহান|noble, grand, excellent, big|small, little, ordinary
greedy|p|লোভী|avaricious, covetous, grasping|contented, generous, selfless, content
happy|p|সুখী|glad, cheerful, joyful, delighted, content, pleased|unhappy, sad, sorrowful, miserable
harmful|a|ক্ষতিকর|injurious, damaging, dangerous, bad|harmless, useful, beneficial, good
hate|v|ঘৃণা করা|dislike, detest, despise, loathe|love, like
healthy|a|সুস্থ|fit, sound, well, strong|unhealthy, sick, ill, weak
help|v|সাহায্য, সাহায্য করা|aid, assist, support, assistance|hinder, harm, obstruct
hide|v|লুকানো|conceal, cover, mask|show, reveal, expose, disclose
honest|p|সৎ|truthful, upright, sincere|dishonest, corrupt
hopeful|p|আশাবাদী|optimistic, confident|hopeless, pessimistic
hot|a|গরম|warm, burning, boiling|cold, cool
huge|a|বিশাল|enormous, vast, very big, very large, gigantic, big, large|tiny, small, little
humble|p|বিনয়ী|modest, polite, meek|proud, arrogant, haughty, boastful
idle|p|অলস|lazy, inactive, indolent|busy, active, hard-working, industrious
ignore|v|উপেক্ষা করা|neglect, disregard, overlook|notice, heed, regard, consider
important|a|গুরুত্বপূর্ণ|significant, essential, valuable, vital|unimportant, trivial, insignificant
impossible|a|অসম্ভব|unachievable, not possible|possible
increase|v|বাড়ানো|raise, enhance, add to, develop, enlarge|decrease, reduce, lessen
influence|n|প্রভাব|effect, impact, power|
inform|v|জানানো|tell, notify, let know, report to|
injured|p|আহত|hurt, wounded|unhurt, uninjured, unharmed
innocent|p|নির্দোষ|guiltless, blameless|guilty
joy|n|আনন্দ|happiness, delight, pleasure, gladness|sorrow, sadness, grief
just|a|ন্যায্য|fair, right, rightful, lawful, legitimate|unjust, unfair, wrong
keep|v|রাখা|hold, retain, confine|release, free, let go
large|a|বড়|big, huge, great, vast|small, little, tiny
last|a|শেষ|final, ultimate|first
laugh|v|হাসা|chuckle, giggle|cry, weep
lazy|p|অলস|idle, indolent, inactive|hard-working, active, industrious, diligent
learned|p|জ্ঞানী|educated, scholarly, knowledgeable, erudite|ignorant, unlearned, uneducated, illiterate
leave|v|ছেড়ে যাওয়া|abandon, desert, forsake, quit|stay with, join, stay
lonely|p|নিঃসঙ্গ|alone, friendless, solitary, companionless|
long|a|লম্বা|lengthy, extended|short, brief
lost|a|হারানো|missing, gone|found, regained, recovered
love|v|ভালোবাসা|like, adore, be fond of|hate, dislike
low|a|নিচু|mean, inferior, humble|high, noble
main|a|প্রধান|chief, principal, major, primary, key|minor, secondary
many|a|অনেক|numerous, countless, a lot of|few
mighty|a|প্রবল|powerful, strong, great|weak, feeble
modern|a|আধুনিক|new, recent, up-to-date, contemporary|ancient, old, outdated, old-fashioned
narrow|a|সরু|thin, slim|wide, broad
nation|n|জাতি|country, state, people|
near|a|কাছে|close, nearby, close by|far, distant, away, far away
necessary|a|প্রয়োজনীয়|essential, needed, required, important, needful, indispensable|unnecessary, needless
need|v|দরকার হওয়া|require, want, demand|
new|a|নতুন|fresh, recent|old
noise|n|শব্দ, কোলাহল|sound, din, clamour|silence, quiet, quietness
obey|v|মেনে চলা|follow, abide by, submit to|disobey, defy
obstacle|n|বাধা|barrier, hindrance, hurdle, obstruction, impediment|help, aid
old|a|বৃদ্ধ, পুরোনো|aged, elderly, ancient|young, new
oppose|v|বিরোধিতা করা|resist, object to, stand against|support, favour, back
ordinary|a|সাধারণ|common, usual, normal|extraordinary, special, uncommon
past|n|অতীত|days gone by, yesterday, history|future, present
patient|p|ধৈর্যশীল|tolerant, forbearing|impatient, intolerant
peace|n|শান্তি|calm, calmness, harmony, tranquillity|war, unrest, conflict, disorder
peaceful|a|শান্তিপূর্ণ|calm, quiet, tranquil|violent, restless, disturbed, turbulent, warlike
permanent|a|স্থায়ী|lasting, everlasting|temporary, passing, short-lived
plant|v|রোপণ করা|grow, sow, set|uproot
pleasure|n|আনন্দ|joy, delight, happiness, enjoyment|pain, sorrow, displeasure
plentiful|a|প্রচুর|abundant, ample, enough|scarce, rare, scanty
polite|p|ভদ্র|courteous, well-mannered, gentle|impolite, rude, discourteous
pollute|v|দূষিত করা|contaminate, dirty|purify, clean
poor|a|গরিব|needy, penniless, destitute|rich, wealthy, well-off
positive|a|ইতিবাচক|hopeful, optimistic|negative
powerful|a|শক্তিশালী|strong, mighty|weak, powerless, feeble
praise|v|প্রশংসা করা|admire, commend, applaud|blame, criticise, condemn, scold
precious|a|মূল্যবান|valuable, priceless, costly, dear|worthless, cheap, valueless
prevent|v|প্রতিরোধ করা|stop, check, avert|allow, cause, permit
problems|n|সমস্যা|difficulties, troubles|solutions
profit|n|লাভ|gain, benefit|loss
protect|v|রক্ষা করা|save, guard, defend, shield, shelter|harm, destroy, attack
proud|p|অহংকারী|arrogant, haughty, vain|humble, modest
punctual|p|সময়নিষ্ঠ|on time, prompt, timely|late, unpunctual
quick|a|দ্রুত|fast, rapid, speedy, swift|slow
quiet|a|নীরব|silent, calm, peaceful, still, noiseless|noisy, loud
rare|a|বিরল|uncommon, scarce, unusual|common, usual, frequent
real|a|প্রকৃত|true, genuine, actual|unreal, false, fake
receive|v|পাওয়া|get, accept, obtain|give, send, offer, reject
reckless|p|বেপরোয়া|careless, rash, heedless|careful, cautious
reduce|v|কমানো|decrease, lessen, lower, cut|increase, raise, add to
regularly|d|নিয়মিত|routinely, daily|irregularly, rarely, occasionally
remember|v|মনে রাখা|recall, recollect|forget
respect|v|সম্মান করা|honour, admire, esteem|disrespect, dishonour, insult, hate
result|n|ফল|outcome, consequence, effect|cause
return|v|ফিরে আসা|come back, go back, get back|leave, depart, go away
reveal|v|প্রকাশ করা|show, disclose, expose, uncover|hide, conceal, cover
reward|n|পুরস্কার|prize, award|punishment, penalty
right|n|অধিকার, ঠিক|privilege, claim, due|wrong
rough|a|বন্ধুর, এবড়োখেবড়ো|uneven, bumpy, rugged|smooth, even, easy
sad|p|দুঃখিত|unhappy, sorrowful, gloomy, depressed|happy, glad, cheerful
safe|a|নিরাপদ|secure, unharmed|unsafe, dangerous, risky, in danger
satisfied|p|সন্তুষ্ট|contented, pleased, content, happy|dissatisfied, unsatisfied, discontented
save|v|বাঁচানো|protect, rescue, preserve, guard|destroy, ruin, waste, spend
shallow|a|অগভীর|not deep|deep
shameful|a|লজ্জাজনক|disgraceful, dishonourable, humiliating|honourable, glorious, noble
sharp|a|ধারালো|keen, pointed|blunt, dull
shelter|n|আশ্রয়|refuge, cover, protection|
short|a|ছোট|brief, little|long, lengthy, tall
shortage|n|ঘাটতি|lack, scarcity, want|abundance, plenty, surplus
silent|a|নীরব|quiet, mute, noiseless, speechless|noisy, loud, talkative
simple|a|সরল, সহজ|easy, plain|complex, complicated, difficult
sleep|v|ঘুমানো|slumber, doze|wake, stay awake, awake, wake up
slow|a|ধীর|unhurried, sluggish|fast, quick, rapid
small|a|ছোট|little, tiny|big, large, great
soon|d|শিগগির|shortly, before long, quickly|late
start|v|শুরু করা|begin, commence|end, finish, stop
stop|v|থামা|cease, quit, give up, halt|start, begin, continue
store|v|জমা রাখা|save, keep, preserve, hold, stock|
strange|a|অদ্ভুত|odd, unusual, peculiar, queer, uncommon|normal, familiar, usual
strict|a|কঠোর|stern, severe, harsh, hard, rigid|lenient, soft
strong|a|শক্তিশালী|powerful, mighty, sturdy, robust|weak, feeble
succeed|v|সফল হওয়া|prosper, win, be successful|fail
success|n|সাফল্য|prosperity, achievement, triumph|failure
sudden|a|হঠাৎ|unexpected, abrupt|gradual, expected, slow
suffer|v|কষ্ট পাওয়া|undergo pain, be in pain, bear, endure|enjoy, be happy
swallow|v|গিলে ফেলা|devour, engulf, eat up, gulp|
sweet|a|মিষ্টি|sugary|bitter, sour
teach|v|শেখানো|instruct, educate, train, tutor|learn
terrible|a|ভয়াবহ|horrible, dreadful, awful, frightful, fearful|pleasant, wonderful
thankful|p|কৃতজ্ঞ|grateful|thankless, ungrateful
thick|a|ঘন|dense, heavy|thin
tiny|a|ক্ষুদ্র|very small, little, small, minute|huge, big, large, giant
trained|p|প্রশিক্ষিত|skilled, qualified|untrained, unskilled
true|a|খাঁটি, সত্য|real, genuine, faithful|false, untrue, fake
trust|v|বিশ্বাস করা|believe, rely on, depend on|distrust, doubt, mistrust
try|v|চেষ্টা করা|attempt, do, strive|give up
united|a|ঐক্যবদ্ধ|joined, combined|divided, disunited, separated
useful|a|উপকারী|helpful, beneficial|useless
valuable|a|মূল্যবান|precious, important, worthy|worthless, valueless, useless
victory|n|বিজয়|triumph, win, conquest|defeat, loss
violent|a|প্রচণ্ড|fierce, furious, wild|gentle, calm, mild, peaceful
warm|a|উষ্ণ|hot, thick, heated|cool, cold
weak|a|দুর্বল|feeble, frail, powerless|strong, powerful, loud
wide|a|প্রশস্ত|broad, vast, extensive|narrow
wise|p|জ্ঞানী|intelligent, sensible, learned, prudent|foolish, unwise, stupid, silly
wrong|a|ভুল|incorrect, mistaken, false, untrue|right, correct
`;
export type Word = { w: string; kind: string; bn: string; same: string[]; opposite: string[] };
const cut = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);
export const WORDS: Word[] = LINES.trim().split("\n").map((l) => {
  const [w, kind, bn, same, opposite] = l.split("|");
  return { w, kind, bn, same: cut(same), opposite: cut(opposite) };
});
const BY = new Map(WORDS.map((x) => [x.w, x]));
export const wordOf = (w: string) => BY.get(w.toLowerCase());
export const KIND_NAMES: Record<string, string> = { a: "adjective", p: "adjective", v: "verb", n: "noun", d: "adverb", o: "preposition" };

/**
 * An answer for a word: in the list is right (either way round: "bold" lists "brave"); the word itself or one of the
 * other list is wrong; anything else we cannot know, and say so. A third part names words of the list that do not
 * fit this sentence ("old:opposite:new" of a man).
 */
export function judgeWord(ask: string, answer: string): "ok" | "no" | "unsure" {
  const [w, side, unfit] = ask.split(":") as [string, "same" | "opposite", string?];
  const a = answer.trim().toLowerCase().replace(/^to /, "");
  const x = wordOf(w);
  if (!x || !a || a === w || unfit?.split(",").includes(a)) return "no";
  if (x[side].includes(a) || wordOf(a)?.[side].includes(w)) return "ok";
  const other = side === "same" ? "opposite" : "same";
  return x[other].includes(a) || wordOf(a)?.[other].includes(w) ? "no" : "unsure";
}

/* Revision with growing gaps: a word known goes one box up and comes back later, a word forgotten starts again. */
export const BOX_DAYS = [0, 1, 3, 7, 16, 35];
export type Card = { box: number; due: number };
const DAY = 86_400_000;
export const nextCard = (c: Card | undefined, knew: boolean, now: number): Card => {
  const box = knew ? Math.min((c?.box ?? 0) + 1, BOX_DAYS.length - 1) : 0;
  return { box, due: now + BOX_DAYS[box] * DAY };
};
/** What to ask now: words whose day has come first, then new ones, in the store's own order. */
export function dueWords(cards: Record<string, Card>, now: number, most = 10): string[] {
  const back = WORDS.filter((x) => cards[x.w] && cards[x.w].due <= now).sort((a, b) => cards[a.w].due - cards[b.w].due);
  return [...back, ...WORDS.filter((x) => !cards[x.w])].slice(0, most).map((x) => x.w);
}
