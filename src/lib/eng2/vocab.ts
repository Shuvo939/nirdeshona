/*
 * The course's store of synonyms and antonyms (question 11), one line a word: word|kind|Bangla|same|opposite. The sets are
 * marked by it, the lessons and the lab show it. Kinds: a adjective, p adjective for people, v verb, n noun, d adverb, o other.
 * Checked word by word when written; add a line here and every place knows it.
 */
const LINES = `
a lot|d|অনেক|much, a great deal, plenty|little, a little
abandon|v|ছেড়ে দেওয়া, পরিত্যাগ করা|leave, desert, give up, forsake|keep, continue, retain
abate|v|(জোর) কমে আসা|lessen, subside, decrease, diminish|increase, intensify
abbreviate|v|সংক্ষেপ করা|shorten, abridge, cut|lengthen, expand, extend
ability|n|সামর্থ্য|capacity, capability, skill, power|inability, incapacity
absurd|a|উদ্ভট, অযৌক্তিক|ridiculous, foolish, silly, illogical|sensible, reasonable, logical
accumulate|v|জমা হওয়া বা করা|gather, collect, amass, pile up|scatter, spend
accurate|a|নির্ভুল|exact, correct, precise|inaccurate, wrong, incorrect
achieve|v|অর্জন করা|gain, attain, accomplish, win, get, reach|lose, fail
acknowledge|v|স্বীকার করা|admit, accept, recognise|deny, reject, ignore
act|v|কাজ করা|work, do, move, perform|rest, stop
active|p|সক্রিয়|busy, energetic, lively|inactive, idle, lazy, passive
admiration|n|মুগ্ধ শ্রদ্ধা|respect, regard, appreciation|contempt, scorn, disdain
adopt|v|গ্রহণ করা|accept, take up, embrace|reject, abandon
advice|n|উপদেশ|counsel, guidance, suggestion, instruction|
advisable|a|উচিত, পরামর্শযোগ্য|recommended, sensible, desirable|inadvisable, unwise
afraid|p|ভীত|scared, frightened, terrified, fearful|brave, fearless, bold, unafraid
against|o|বিপক্ষে|opposed to|for, in favour of, with
ailment|n|অসুস্থতা|illness, disease, sickness|health, wellness
aim|n|লক্ষ্য|goal, objective, purpose, target|aimlessness
alert|p|সতর্ক|watchful, careful, attentive, vigilant, cautious|careless, inattentive
all|o|সব|every, everyone, the whole|none, nothing, some
always|d|সব সময়|ever, constantly, forever|never, seldom, rarely
ambiguous|a|দ্ব্যর্থক, অস্পষ্ট|unclear, vague, doubtful|clear, definite, unambiguous
ambition|n|উচ্চাকাঙ্ক্ষা|aspiration, desire, aim|contentment, indifference
amity|n|বন্ধুত্ব|friendship, harmony, goodwill|enmity, hostility
amount|n|পরিমাণ|quantity, volume, sum|
anarchy|n|অরাজকতা|lawlessness, disorder, chaos|order, law
ancient|a|প্রাচীন|old, very old, antique, age-old|modern, new, recent
anger|n|রাগ|rage, fury, wrath|calmness, patience, pleasure
angry|p|রাগান্বিত|furious, annoyed, enraged, cross|calm, pleased, happy
anonymous|a|নামহীন, অজ্ঞাতনামা|unnamed, nameless, unknown|named, known, signed
antipathy|n|বিরাগ|dislike, hostility, aversion|sympathy, liking, affection
anxious|p|উদ্বিগ্ন|worried, uneasy, nervous, concerned, troubled|calm, unworried, relaxed
appear|v|দেখা দেওয়া, মনে হওয়া|seem, look, emerge, come out|disappear, vanish
appreciate|v|কদর করা|admire, value, praise|undervalue, criticise, belittle, disregard
aptitude|n|প্রবণতা, যোগ্যতা|talent, flair, ability|inaptitude, inability
arrive|v|পৌঁছানো|come, reach, get to|leave, depart, go
assist|v|সহায়তা করা|help, aid, support|hinder, obstruct
attitude|n|মনোভাব|outlook, view, opinion, mindset, approach|
authentic|a|খাঁটি, আসল|genuine, real, true|fake, false
autonomous|a|স্বায়ত্তশাসিত|independent, self-governing, free|dependent
avoid|v|এড়ানো|shun, escape, evade, keep away from, dodge|face, seek, meet, confront
aware|p|সচেতন|conscious, mindful, informed|unaware, ignorant
awkward|a|আনাড়ি, বেখাপ্পা|clumsy, ungraceful, uncomfortable|graceful, skilful, easy
bad|a|খারাপ|evil, poor, wicked, harmful, terrible|good, fine, nice
ban|v|নিষিদ্ধ করা|prohibit, forbid, outlaw|allow, permit
basic|a|মৌলিক|fundamental, primary, essential|secondary, additional
beast|n|পশু|animal, creature, brute|human
beautiful|a|সুন্দর|pretty, lovely, charming, attractive|ugly, plain
beauty|n|সৌন্দর্য|loveliness, charm, grace|ugliness
because|o|কারণ|since, as, for|
begin|v|শুরু করা|start, commence|end, finish, stop, conclude
believe|v|বিশ্বাস করা|trust, accept|disbelieve, doubt, distrust, reject
belligerent|p|যুদ্ধংদেহী, ঝগড়াটে|aggressive, hostile, quarrelsome|peaceful, friendly
beneficial|a|উপকারী|helpful, useful, advantageous|harmful, detrimental, disadvantageous
benevolent|p|পরোপকারী, দয়ালু|kind, generous, charitable|cruel, malevolent, unkind
best|a|সবচেয়ে ভালো|finest, greatest, top|worst
better|a|আরও ভালো|superior, finer|worse, inferior
brave|p|সাহসী|bold, courageous, fearless, daring, heroic|cowardly, timid, fearful, afraid
brief|a|সংক্ষিপ্ত|short, concise|long, lengthy
bright|a|উজ্জ্বল|shining, brilliant, radiant|dull, dim, dark, gloomy
bring|v|আনা|carry, fetch, give, produce|take, take away, remove
brittle|a|ভঙ্গুর|breakable, fragile|flexible, tough
brutal|a|নির্মম|cruel, savage, ruthless|humane, kind, gentle
build|v|নির্মাণ করা|make, construct, erect, set up|destroy, demolish, break, ruin
busy|a|ব্যস্ত|active, engaged, occupied|idle, quiet, free, lazy
cabin|n|ছোট ঘর, কুঠুরি|hut, compartment, small room|
calamity|n|দুর্যোগ|disaster, catastrophe|blessing, boon
call|v|ডাকা, নাম দেওয়া|name, term|
calm|a|শান্ত|quiet, peaceful, still, tranquil, serene|excited, restless, violent, rough, agitated, angry
careful|p|সাবধানী|cautious, alert, attentive, watchful|careless, reckless, inattentive
carelessly|d|অসাবধানে|recklessly, negligently, heedlessly|carefully, cautiously, attentively
catastrophe|n|মহাবিপর্যয়|disaster, calamity, tragedy|blessing
cause|v|ঘটানো|bring about, lead to, create|prevent, stop
cautious|p|সতর্ক|careful, watchful, wary|careless, reckless
ceaselessly|d|অবিরাম|continuously, endlessly, nonstop|occasionally, intermittently
chance|n|সম্ভাবনা, দৈবাৎ ঘটনা|possibility, likelihood, luck, accident, fortune|impossibility, plan, design
change|v|বদলানো|alter, transform, modify|keep, preserve, retain
charitable|p|দানশীল|generous, kind, benevolent|mean, selfish, uncharitable
cheap|a|সস্তা|inexpensive, low-priced|dear, costly, expensive
cheat|v|ঠকানো|deceive, trick, swindle, defraud|
cheerful|p|প্রফুল্ল|happy, merry, jolly, joyful, glad|cheerless, gloomy, sad, unhappy
chief|a|প্রধান|main, principal, major, primary, leading|minor, unimportant, secondary
choose|v|বেছে নেওয়া|select, pick, opt for|reject, refuse
chuck|v|ছুড়ে ফেলা, ছাড়া|throw, quit, give up, toss|keep, retain
citizen|n|নাগরিক|national, inhabitant, resident|alien, foreigner
clear|a|পরিষ্কার|plain, distinct, understandable|unclear, vague, confusing
close|a|কাছের, ঘনিষ্ঠ|near, intimate, dear|distant, remote
cold|a|ঠান্ডা|chilly, cool, freezing, icy|hot, warm
comfortable|a|আরামদায়ক|cosy, easy, pleasant|uncomfortable, uneasy, unpleasant
common|a|সাধারণ, প্রচলিত|usual, general, ordinary, widespread|rare, uncommon, unusual
compel|v|বাধ্য করা|force, oblige, press|
comprehend|v|বোঝা|understand, grasp, realise|misunderstand
compulsory|a|বাধ্যতামূলক|mandatory, required, obligatory|optional, voluntary
condition|n|অবস্থা|state, situation, circumstance|
confident|p|আত্মবিশ্বাসী|sure, certain, assured, self-assured|unsure, doubtful, diffident, uncertain
connected|a|যুক্ত|linked, joined, attached|disconnected, separated, detached
conservative|p|রক্ষণশীল|traditional, orthodox, conventional|liberal, progressive, modern
consideration|n|বিবেচনা|thought, thinking, deliberation|disregard, neglect
contain|v|ধারণ করা|include, hold, have|exclude
contaminate|v|দূষিত করা|pollute, infect, taint|purify, clean
control|n|নিয়ন্ত্রণ|command, power, mastery|chaos, freedom, disorder
convincing|a|বিশ্বাসযোগ্য|persuasive, believable, credible|unconvincing, implausible
copious|a|প্রচুর|plentiful, abundant, ample|scanty, scarce
cordiality|n|আন্তরিকতা|warmth, friendliness, sincerity|hostility, coldness, unfriendliness
counsellor|n|পরামর্শদাতা|adviser, guide, mentor|
countless|a|অগণিত|innumerable, numberless, many|few, countable, limited
courage|n|সাহস|bravery, boldness, valour, daring|cowardice, fear, timidity
courteous|p|ভদ্র|polite, civil, well-mannered|discourteous, rude, impolite
create|v|সৃষ্টি করা|make, produce, invent, generate, form|destroy
criticize|v|সমালোচনা করা|censure, blame, condemn|praise, admire, applaud
crowded|a|ভিড়ে ভরা|packed, full, congested|empty, deserted
cruel|p|নিষ্ঠুর|unkind, merciless, heartless, brutal, harsh|kind, merciful, gentle
cry|v|কাঁদা|weep, sob, wail|laugh, smile
cultivate|v|চর্চা করা, চাষ করা|practise, develop, nurture, foster|neglect
curious|p|কৌতূহলী|inquisitive, interested, eager|indifferent, uninterested, incurious
curse|n|অভিশাপ|bane, evil, misfortune|blessing, boon
damage|v|ক্ষতি, ক্ষতি করা|harm, hurt, injure, injury, destruction, loss, ruin, spoil|repair, mend
danger|n|বিপদ|risk, peril, hazard, threat|safety, security
dangerous|a|বিপজ্জনক|risky, unsafe, harmful, perilous, hazardous|safe, harmless
dark|a|অন্ধকার|black, gloomy, dim|bright, light, clear
darkness|n|অন্ধকার|dark, gloom, blackness|light, brightness
decay|v|পচা, ক্ষয় হওয়া|rot, decompose, decline|grow, flourish
deed|n|কাজ|act, action, work|inaction
deep|a|গভীর|profound|shallow
delay|v|দেরি করা|postpone, put off, defer|hasten, hurry, speed up
delicious|a|সুস্বাদু|tasty, savoury, yummy, delightful|tasteless, unsavoury
demonstrate|v|দেখানো, প্রমাণ করা|show, prove, display|hide, conceal
deprive|v|বঞ্চিত করা|rob, strip|give, provide
derail|v|পথ থেকে সরা|deviate, go astray, slip|
desirable|a|কাম্য|wanted, wished-for, preferable, agreeable|undesirable, unwanted
desire|v|আকাঙ্ক্ষা করা|want, wish, wish for, long for, crave|dislike, hate
desperate|p|মরিয়া|hopeless, reckless|hopeful, calm
destroy|v|ধ্বংস করা|ruin, spoil, demolish, wreck, damage|build, create, save, protect, preserve
deter|v|নিবৃত্ত করা|discourage, prevent, stop|encourage
determined|p|দৃঢ়প্রতিজ্ঞ|resolute, firm, resolved|undetermined, irresolute, hesitant, undecided, wavering
develop|v|বিকশিত হওয়া|grow, improve, advance, progress|decline, deteriorate, worsen
development|n|উন্নয়ন|progress, growth, improvement, advancement|decline, deterioration, regression
devote|v|উৎসর্গ করা|dedicate, commit, give|withhold
devotion|n|নিষ্ঠা, উৎসর্গ|dedication, commitment, loyalty|indifference, disloyalty
different|a|ভিন্ন|dissimilar, unlike, distinct|same, similar, identical, alike
difficult|a|কঠিন|hard, tough, complex, complicated|easy, simple
diligence|n|অধ্যবসায়|industry, hard work, perseverance|idleness, laziness
diligent|p|পরিশ্রমী|hard-working, industrious, laborious|lazy, idle, indolent
direction|n|নির্দেশনা, দিক|guidance, course, way|misdirection
dirty|a|নোংরা|unclean, filthy, foul|clean, neat, tidy
disappointing|a|হতাশাজনক|discouraging, unsatisfactory, frustrating|satisfactory, encouraging, satisfying
disciplined|p|সুশৃঙ্খল|orderly, trained, controlled|undisciplined, disorderly, unruly
discomfort|n|অস্বস্তি|uneasiness, pain, distress|comfort, ease
discourage|v|নিরুৎসাহ করা|dishearten, demoralise, dissuade|encourage, inspire, motivate
discourtesy|n|অভদ্রতা|rudeness, impoliteness, incivility|courtesy, politeness
disobey|v|অমান্য করা|break, violate, defy|obey, follow, comply with
dispute|n|বিরোধ|quarrel, argument, disagreement, conflict|agreement
dissent|n|ভিন্নমত|disagreement, opposition|agreement, assent
distant|a|দূরবর্তী|far, faraway, remote, far-off|near, nearby, close
distract|v|মনোযোগ সরানো|divert, disturb|
doctrine|n|মতবাদ|belief, principle, creed|
dream|n|স্বপ্ন|vision, fantasy, aspiration, ambition|reality
dry|a|শুকনো|arid, waterless|wet, moist, damp
dull|a|নিরানন্দ, অনুজ্জ্বল|boring, gloomy, dim, tedious|bright, lively, interesting
dynamic|a|গতিশীল|energetic, active, lively|static, inactive, passive
eager|p|আগ্রহী|keen, enthusiastic, anxious|reluctant, unwilling, indifferent, apathetic
early|a|আগাম, শুরুর|initial, premature|late, delayed
easy|a|সহজ|simple, effortless, light|difficult, hard, tough
educate|v|শিক্ষা দেওয়া|teach, train, instruct|
educated|p|শিক্ষিত|literate, learned, schooled|uneducated, illiterate, ignorant
effect|n|প্রভাব, ফল|result, consequence, impact, outcome|cause, reason
emerge|v|বেরিয়ে আসা|appear, arise, come out|disappear, vanish, fade
empty|a|খালি|vacant, bare, unoccupied|full, filled, occupied, crowded
enable|v|সক্ষম করা|empower, allow, help|disable, prevent, hinder
encourage|v|উৎসাহ দেওয়া|inspire, motivate|discourage, dissuade
endorsement|n|সমর্থন, অনুমোদন|approval, support|disapproval, rejection
endure|v|সহ্য করা|bear, suffer, tolerate, withstand|
enemy|n|শত্রু|foe, opponent, rival|friend, ally
enjoy|v|উপভোগ করা|like, love, relish, delight in|dislike, hate
enjoyable|a|উপভোগ্য|pleasant, delightful, entertaining|unenjoyable, boring, unpleasant, dull
ensure|v|নিশ্চিত করা|make sure, guarantee, confirm, secure|endanger
entertainment|n|বিনোদন|amusement, recreation, fun, enjoyment|boredom
enthusiasm|n|উৎসাহ|eagerness, zeal, passion|apathy, indifference
environment|n|পরিবেশ|surroundings, atmosphere|
equal|a|সমান|same, identical, even|unequal, different
equally|d|সমানভাবে|evenly, alike, uniformly|unequally, differently
erroneous|a|ভুল|wrong, incorrect, mistaken|correct, right, accurate
essential|a|অপরিহার্য|necessary, vital, crucial, indispensable|unnecessary, optional, unimportant
eternal|a|চিরন্তন|everlasting, endless, permanent|temporary, brief
ethical|a|নীতিসম্মত|moral, right, principled|unethical, immoral
etiquette|n|শিষ্টাচার|manners, courtesy, politeness|rudeness, bad manners
everlasting|a|চিরস্থায়ী|eternal, permanent, endless|temporary, short-lived, transient
everyone|o|সবাই|everybody, all|no one, nobody, none
evil|a|মন্দ|wicked, bad, immoral|good, virtuous
execute|v|সম্পাদন করা|carry out, perform, accomplish|
expensive|a|ব্যয়বহুল|costly, dear, high-priced|cheap, inexpensive
experience|n|অভিজ্ঞতা|knowledge, practice, expertise|inexperience
explain|v|ব্যাখ্যা করা|clarify, describe, interpret, make clear|confuse
exploit|v|(স্বার্থে) কাজে লাগানো, শোষণ করা|use, misuse, take advantage of|
extend|v|বাড়ানো|expand, enlarge, stretch, lengthen|shorten, reduce, contract
extremely|d|অত্যন্ত|very, highly, exceedingly, intensely|slightly, mildly, moderately
facilitate|v|সহজ করা|ease, help, assist|hinder, obstruct
fail|v|ব্যর্থ হওয়া|be unsuccessful, flop|succeed, pass, win
fall|v|কমা, পড়া|drop, decrease, go down|rise, increase, go up
false|a|মিথ্যা|untrue, fake, wrong|true, correct, real, genuine
famous|a|বিখ্যাত|renowned, well-known, celebrated, noted|unknown, obscure, notorious
fascinating|a|মনোমুগ্ধকর|charming, attractive, captivating, interesting|boring, dull, uninteresting
fatal|a|মারাত্মক|deadly, lethal, mortal|harmless, life-giving
faultless|a|ত্রুটিহীন|perfect, flawless, impeccable|faulty, defective, flawed
faulty|a|ত্রুটিপূর্ণ|defective, broken, imperfect, damaged|faultless, perfect
favourite|a|প্রিয়|best-loved, beloved, preferred, dearest|
fear|v|ভয় পাওয়া|dread, be afraid of|dare, face
feasible|a|সম্ভবপর, করার মতো|possible, practicable, workable|impossible, impracticable
feeble|a|দুর্বল|weak, frail, faint|strong, powerful
fertile|a|উর্বর|productive, fruitful, rich|infertile, barren, unproductive
fidelity|n|বিশ্বস্ততা|loyalty, faithfulness, devotion|disloyalty, treachery
find|v|খুঁজে পাওয়া|discover, get, locate|lose, miss
first|a|প্রথম|earliest, initial|last, final
flawless|a|নিখুঁত|perfect, faultless, spotless, impeccable|flawed, imperfect, defective
flexible|a|নমনীয়|adaptable, bendable, elastic|rigid, stiff, inflexible
follow|v|মেনে চলা|obey, observe, abide by|break, disobey, violate
foolish|p|বোকা|silly, stupid, unwise|wise, clever, sensible, intelligent
foreign|a|বিদেশি|alien, overseas|native, local, domestic
forgive|v|ক্ষমা করা|pardon, excuse, spare|punish, blame
form|n|ধরন, রূপ|type, kind, sort, shape|
formidable|a|ভীতিকর, দুর্জয়|fearsome, powerful|weak, easy
fragile|a|ভঙ্গুর|delicate, breakable, brittle|strong, sturdy
free|a|স্বাধীন, মুক্ত|independent, liberated, at liberty|bound, captive, controlled, unfree, dependent
frequent|a|ঘন ঘন ঘটে এমন|common, regular, repeated|rare, infrequent, occasional
frequently|d|ঘন ঘন|often, repeatedly, regularly|rarely, seldom, infrequently
fresh|a|তাজা, নির্মল|pure, clean, new|stale, polluted, rotten, impure
friend|n|বন্ধু|companion, mate, ally, pal|enemy, foe
friendly|p|বন্ধুসুলভ|kind, warm, cordial, amiable|unfriendly, hostile
frightful|a|ভয়াবহ|horrible, terrible, dreadful|pleasant
frugal|p|মিতব্যয়ী|thrifty, economical|extravagant, wasteful, spendthrift
frustrating|a|হতাশাজনক|disappointing, discouraging, annoying|encouraging, satisfying, inspiring
futile|a|নিষ্ফল|useless, fruitless, vain|useful, fruitful, effective
future|n|ভবিষ্যৎ|days to come, time to come|past
generally|d|সাধারণত|usually, commonly, normally, mostly|rarely, specially, seldom
generous|p|উদার|kind, liberal, charitable, big-hearted|selfish, mean, miserly, stingy, ungenerous
gentle|a|কোমল|soft, mild, kind, tender|harsh, rough, rude, cruel
give|v|দেওয়া|offer, provide, supply, grant|take, receive
glorious|a|গৌরবময়|splendid, magnificent, grand|shameful, inglorious, disgraceful
glory|n|গৌরব|honour, fame, renown|shame, disgrace, dishonour
goal|n|লক্ষ্য|aim, target, objective, purpose, object|
good|a|ভালো|nice, fine, excellent, beneficial|bad, harmful, evil
good-looking|p|সুদর্শন|beautiful, handsome, attractive, pretty|ugly, unattractive, plain
graceful|a|লাবণ্যময়|elegant, charming, refined|awkward, clumsy, graceless
grateful|p|কৃতজ্ঞ|thankful|ungrateful, thankless
gratitude|n|কৃতজ্ঞতা|gratefulness, thankfulness, thanks|ingratitude, ungratefulness
gravity|n|গুরুত্ব, গাম্ভীর্য|seriousness, severity, importance|triviality, insignificance
great|a|মহান|noble, grand, excellent, big|small, little, ordinary
greedy|p|লোভী|avaricious, covetous, grasping|contented, generous, selfless, content
growth|n|বৃদ্ধি|development, increase, progress, expansion|decline, decrease, stagnation
guide|v|পথ দেখানো|lead, direct, instruct, advise|misguide, mislead
guideline|n|নির্দেশনা|instruction, direction, advice, rule|
happiness|n|সুখ|joy, delight, pleasure, bliss|unhappiness, sorrow, sadness, misery
happy|p|সুখী|glad, cheerful, joyful, delighted, content, pleased|unhappy, sad, sorrowful, miserable
harass|v|হয়রানি করা|disturb, torment, annoy, bother|comfort, support
harbour|v|মনে পোষণ করা|cherish, nurse, hold, entertain|
hard|d|কঠোরভাবে|diligently, strenuously, industriously|lazily
harm|n|ক্ষতি|damage, injury, hurt|good, benefit
harmful|a|ক্ষতিকর|injurious, damaging, dangerous, bad|harmless, useful, beneficial, good
hate|v|ঘৃণা করা|dislike, detest, despise, loathe|love, like
having|v|থাকা|possessing, owning, holding|lacking
healthy|a|সুস্থ|fit, sound, well, strong|unhealthy, sick, ill, weak
help|v|সাহায্য, সাহায্য করা|aid, assist, support, assistance|hinder, harm, obstruct
hide|v|লুকানো|conceal, cover, mask|show, reveal, expose, disclose
hinder|v|বাধা দেওয়া|obstruct, impede, hamper, block|help, assist, facilitate
honest|p|সৎ|truthful, upright, sincere|dishonest, corrupt
honesty|n|সততা|truthfulness, integrity, uprightness|dishonesty, corruption
hopeful|p|আশাবাদী|optimistic, confident|hopeless, pessimistic
horrible|a|ভয়ংকর|terrible, dreadful, awful, frightful, horrifying|pleasant, lovely, wonderful
hospitality|n|আতিথেয়তা|cordiality, welcome, friendliness|hostility, unfriendliness, inhospitality
hot|a|গরম|warm, burning, boiling|cold, cool
huge|a|বিশাল|enormous, vast, very big, very large, gigantic, big, large|tiny, small, little
human|a|মানবিক, মানুষের|humane, mortal|inhuman, animal, non-human
humanity|n|মানবতা|humankind, mankind, kindness, compassion|inhumanity, cruelty
humble|p|বিনয়ী|modest, polite, meek|proud, arrogant, haughty, boastful
idea|n|ধারণা|thought, concept, notion|
ideal|a|আদর্শ|perfect, model, exemplary|imperfect, flawed
idle|p|অলস|lazy, inactive, indolent|busy, active, hard-working, industrious
ignore|v|উপেক্ষা করা|neglect, disregard, overlook|notice, heed, regard, consider
ill|p|অসুস্থ|sick, unwell, ailing|healthy, well, fit
illiterate|p|নিরক্ষর|uneducated, unlettered, unlearned|literate, educated, lettered
illogical|a|অযৌক্তিক|irrational, unreasonable, senseless|logical, reasonable, rational
immoral|a|অনৈতিক|unethical, sinful, corrupt|moral, ethical, virtuous
impatient|p|অধৈর্য|restless, intolerant, hasty|patient, tolerant
impede|v|বাধা দেওয়া|hinder, obstruct, block, hamper|facilitate, help, assist
imperialism|n|সাম্রাজ্যবাদ|colonialism, expansionism|
importance|n|গুরুত্ব|significance, value, worth|unimportance, insignificance, triviality
important|a|গুরুত্বপূর্ণ|significant, essential, valuable, vital|unimportant, trivial, insignificant
impossible|a|অসম্ভব|unachievable, not possible|possible
impressed|p|মুগ্ধ|moved, touched, fascinated, affected|unimpressed, unmoved
inaccessibility|n|নাগালের বাইরে থাকা|unavailability, remoteness|accessibility, access, availability
increase|v|বাড়ানো|raise, enhance, add to, develop, enlarge|decrease, reduce, lessen
incurable|a|আরোগ্যহীন|untreatable, irremediable|curable, treatable
indifferent|p|উদাসীন|uninterested, unconcerned, apathetic|interested, concerned, eager
industrious|p|পরিশ্রমী|hard-working, diligent, laborious|lazy, idle, indolent
influence|n|প্রভাব|effect, impact, power|
inform|v|জানানো|tell, notify, let know, report to|
injured|p|আহত|hurt, wounded|unhurt, uninjured, unharmed
injurious|a|ক্ষতিকর|harmful, damaging, detrimental|harmless, beneficial
innocent|p|নির্দোষ|guiltless, blameless|guilty
inside|o|ভেতরে|within, in, indoors|outside, outdoors
instruct|v|নির্দেশ দেওয়া, শেখানো|teach, direct, guide|misguide, mislead
instructive|a|শিক্ষামূলক|educational, informative, enlightening|uninformative
instructor|n|প্রশিক্ষক|teacher, trainer, coach, tutor|learner, student
insult|v|অপমান করা|humiliate, offend, dishonour|honour, praise, respect
intelligence|n|বুদ্ধি|intellect, cleverness, wit|stupidity, foolishness
intelligibility|n|বোধগম্যতা|clarity, understandability|unintelligibility, obscurity
intention|n|উদ্দেশ্য|purpose, aim, motive, plan|accident
interest|n|আগ্রহ|curiosity, attention, attraction|disinterest, indifference, boredom
job|n|কাজ, চাকরি|work, task, occupation, employment|unemployment
jovial|p|হাসিখুশি|cheerful, jolly, merry|gloomy, sad, melancholy
joy|n|আনন্দ|happiness, delight, pleasure, gladness|sorrow, sadness, grief
just|a|ন্যায্য|fair, right, rightful, lawful, legitimate|unjust, unfair, wrong
keep|v|রাখা|hold, retain, confine|release, free, let go
kill|v|হত্যা করা|murder, slay, slaughter|save
know|v|জানা|understand, realise, be aware of|
knowledge|n|জ্ঞান|learning, wisdom, understanding|ignorance
laborious|a|পরিশ্রমী|industrious, hard-working, diligent|lazy, idle, easy
large|a|বড়|big, huge, great, vast|small, little, tiny
largest|a|সবচেয়ে বড়|biggest, greatest|smallest, tiniest
last|a|শেষ|final, ultimate|first
latent|a|সুপ্ত|hidden, concealed, dormant|visible, evident, manifest, apparent
later|d|পরে|afterwards, subsequently|earlier, before
laugh|v|হাসা|chuckle, giggle|cry, weep
launch|n|উৎক্ষেপণ, সূচনা|start, beginning, take-off|landing
lazy|p|অলস|idle, indolent, inactive|hard-working, active, industrious, diligent
learned|p|জ্ঞানী|educated, scholarly, knowledgeable, erudite|ignorant, unlearned, uneducated, illiterate
leave|v|ছেড়ে যাওয়া|abandon, desert, forsake, quit|stay with, join, stay
leisure|n|অবসর|free time, rest, spare time|work, duty
liberation|n|মুক্তি|freedom, independence, emancipation|captivity, slavery, subjugation
life|n|জীবন|existence, being|death
little|a|অল্প|small, slight, not much|much, great, big
located|a|অবস্থিত|situated, placed, positioned|displaced
logic|n|যুক্তি|reason, reasoning, rationale|illogicality, irrationality
loneliness|n|একাকিত্ব|solitude, isolation, solitariness|companionship, company
lonely|p|নিঃসঙ্গ|alone, friendless, solitary, companionless|
long|a|লম্বা|lengthy, extended|short, brief
lost|a|হারানো|missing, gone|found, regained, recovered
love|v|ভালোবাসা|like, adore, be fond of|hate, dislike
low|a|নিচু|mean, inferior, humble|high, noble
main|a|প্রধান|chief, principal, major, primary, key|minor, secondary
maintain|v|বজায় রাখা|keep, preserve, continue|abandon, neglect
major|a|প্রধান, বড়|main, chief, significant|minor, unimportant
make|v|বানানো|create, build, form, produce|break, destroy
many|a|অনেক|numerous, countless, a lot of|few
massacre|n|গণহত্যা|slaughter, carnage, mass killing|
master|n|দক্ষ ব্যক্তি|expert, specialist|novice, beginner
materialize|v|বাস্তবায়ন করা|realise, fulfil, actualise|
maximum|a|সর্বোচ্চ|highest, greatest, utmost|minimum, least, lowest
means|n|উপায়|way, method, medium|
measure|n|ব্যবস্থা|step, action|
mentor|n|পথপ্রদর্শক|guide, adviser, teacher|
mere|a|কেবল|only, simple, sheer|great, considerable, significant
method|n|পদ্ধতি|way, system, process, technique|
mighty|a|প্রবল|powerful, strong, great|weak, feeble
mistake|n|ভুল|error, fault, blunder|accuracy, correctness
modern|a|আধুনিক|new, recent, up-to-date, contemporary|ancient, old, outdated, old-fashioned
money|n|টাকা|cash, currency, wealth|
moral|a|নৈতিক|ethical, virtuous, right|immoral, unethical
more|a|আরও বেশি|greater, additional, extra|less, fewer
mortifying|a|পীড়াদায়ক, অপমানকর|humiliating, embarrassing, shameful|gratifying, pleasing
moving|a|চলমান|running, going, active|still, stationary, motionless
multinational|a|বহুজাতিক|international, global|national, local
narrow|a|সরু|thin, slim|wide, broad
nation|n|জাতি|country, state, people|
national|a|জাতীয়|state, nationwide|international, foreign
native|a|স্থানীয়|local, indigenous, original|foreign, alien
nausea|n|বমি বমি ভাব|sickness, queasiness, vomiting|
near|a|কাছে|close, nearby, close by|far, distant, away, far away
necessary|a|প্রয়োজনীয়|essential, needed, required, important, needful, indispensable|unnecessary, needless
need|v|দরকার হওয়া|require, want, demand|have enough
never|d|কখনও না|at no time, not ever|always, ever
new|a|নতুন|fresh, recent|old
night|n|রাত|night-time, dark|day, daytime
nightmare|n|দুঃস্বপ্ন|bad dream|sweet dream
noble|a|মহৎ|great, honourable, dignified|ignoble, mean, base
noise|n|শব্দ, কোলাহল|sound, din, clamour|silence, quiet, quietness
normal|a|স্বাভাবিক|usual, natural, regular|abnormal, unusual
notice|v|লক্ষ করা|observe, note, see|ignore, overlook, disregard
obedient|p|বাধ্য|dutiful, submissive, compliant|disobedient, defiant, rebellious
obey|v|মেনে চলা|follow, abide by, submit to|disobey, defy
observation|n|পর্যবেক্ষণ|watching, examination, study|inattention
obstacle|n|বাধা|barrier, hindrance, hurdle, obstruction, impediment|help, aid
obviously|d|স্পষ্টতই|clearly, evidently, plainly|doubtfully, unclearly
occur|v|ঘটা|happen, take place, befall|
old|a|বৃদ্ধ, পুরোনো|aged, elderly, ancient|young, new
oppose|v|বিরোধিতা করা|resist, object to, stand against|support, favour, back
oppressor|n|অত্যাচারী|tyrant, persecutor, tormentor|liberator
optimistic|p|আশাবাদী|hopeful, confident, positive|pessimistic, hopeless
ordinary|a|সাধারণ|common, usual, normal|extraordinary, special, uncommon
organize|v|আয়োজন করা|arrange, manage, set up|disorganise
outcome|n|ফল|result, consequence, effect|cause
outer|a|বাইরের|external, outside, exterior|inner, internal
overcome|v|কাটিয়ে ওঠা|conquer, defeat, surmount|surrender, yield
passive|a|নিষ্ক্রিয়|inactive, submissive|active, energetic
past|n|অতীত|days gone by, yesterday, history|future, present
patient|p|ধৈর্যশীল|tolerant, forbearing|impatient, intolerant
pay|v|পরিশোধ করা|spend, give|receive, earn
peace|n|শান্তি|calm, calmness, harmony, tranquillity|war, unrest, conflict, disorder
peaceful|a|শান্তিপূর্ণ|calm, quiet, tranquil|violent, restless, disturbed, turbulent, warlike
peak|n|চূড়া|summit, top, height, pinnacle|bottom, base
people|n|মানুষ|human beings, persons, folk|
perfect|a|নিখুঁত|flawless, faultless, ideal|imperfect, flawed, faulty
permanent|a|স্থায়ী|lasting, everlasting|temporary, passing, short-lived
perplexing|a|বিভ্রান্তিকর|confusing, puzzling, baffling|clear, simple
plan|n|পরিকল্পনা|design, scheme, project|planlessness
plant|v|রোপণ করা|grow, sow, set|uproot
pleasant|a|মনোরম|enjoyable, agreeable, delightful|unpleasant, disagreeable
pleasure|n|আনন্দ|joy, delight, happiness, enjoyment|pain, sorrow, displeasure
plentiful|a|প্রচুর|abundant, ample, enough|scarce, rare, scanty
poisonous|a|বিষাক্ত|toxic, venomous|non-toxic, harmless
polite|p|ভদ্র|courteous, well-mannered, gentle|impolite, rude, discourteous
pollute|v|দূষিত করা|contaminate, dirty|purify, clean
poor|a|গরিব|needy, penniless, destitute|rich, wealthy, well-off
popular|a|জনপ্রিয়|well-liked, favourite, famous|unpopular, disliked
population|n|জনসংখ্যা|inhabitants, people, residents|
positive|a|ইতিবাচক|hopeful, optimistic|negative
possible|a|সম্ভব|achievable, feasible, likely|impossible, unachievable
poverty|n|দারিদ্র্য|need, want, destitution, hardship|wealth, affluence, prosperity
powerful|a|শক্তিশালী|strong, mighty|weak, powerless, feeble
praise|v|প্রশংসা করা|admire, commend, applaud|blame, criticise, condemn, scold
precious|a|মূল্যবান|valuable, priceless, costly, dear|worthless, cheap, valueless
prepare|v|প্রস্তুত হওয়া|get ready, arrange, make ready|
prestige|n|মর্যাদা|honour, reputation, status, fame|disgrace, dishonour
presumably|d|সম্ভবত|probably, supposedly, apparently|certainly, definitely, surely
prevent|v|প্রতিরোধ করা|stop, check, avert|allow, cause, permit
problems|n|সমস্যা|difficulties, troubles|solutions
profession|n|পেশা|occupation, career, job, vocation|pastime, hobby
proficiency|n|দক্ষতা|skill, expertise, competence|incompetence, inability
profit|n|লাভ|gain, benefit|loss
proletarian|p|শ্রমজীবী শ্রেণির|working-class, common|aristocratic, noble
properly|d|ঠিকমতো|correctly, rightly, appropriately|improperly, wrongly
protect|v|রক্ষা করা|save, guard, defend, shield, shelter|harm, destroy, attack
proud|p|অহংকারী|arrogant, haughty, vain|humble, modest
prove|v|প্রমাণ করা|show, demonstrate, establish, turn out|disprove
punctual|p|সময়নিষ্ঠ|on time, prompt, timely|late, unpunctual
qualify|v|যোগ্য হওয়া|pass, be eligible|disqualify, fail
quick|a|দ্রুত|fast, rapid, speedy, swift|slow
quiet|a|নীরব|silent, calm, peaceful, still, noiseless|noisy, loud
rare|a|বিরল|uncommon, scarce, unusual|common, usual, frequent
real|a|প্রকৃত|true, genuine, actual|unreal, false, fake
really|d|সত্যিই|truly, actually, indeed|falsely
receive|v|পাওয়া|get, accept, obtain|give, send, offer, reject
recitation|n|আবৃত্তি|reading aloud, recital, oration|
reckless|p|বেপরোয়া|careless, rash, heedless|careful, cautious
recognition|n|স্বীকৃতি|acknowledgement, acceptance|rejection, disregard
reduce|v|কমানো|decrease, lessen, lower, cut|increase, raise, add to
regular|a|নিয়মিত|steady, routine, habitual|irregular, occasional
regularly|d|নিয়মিত|routinely, daily|irregularly, rarely, occasionally
reliable|a|নির্ভরযোগ্য|dependable, trustworthy|unreliable, untrustworthy
rely|v|ভরসা করা|depend, count on, trust|distrust
remember|v|মনে রাখা|recall, recollect|forget
remove|v|দূর করা|eliminate, eradicate, take away|keep, retain
require|v|প্রয়োজন হওয়া|need, demand, call for|
respect|v|সম্মান করা|honour, admire, esteem|disrespect, dishonour, insult, hate
responsibility|n|দায়িত্ব|duty, obligation, charge|irresponsibility
responsible|p|দায়িত্বশীল|accountable, answerable, dutiful|irresponsible
rest|n|বাকি অংশ, বিশ্রাম|remainder, remaining part|whole, beginning
result|n|ফল|outcome, consequence, effect|cause
retard|v|বিলম্বিত করা|slow down, hinder, delay, hold back|advance, accelerate
return|v|ফিরে আসা|come back, go back, get back|leave, depart, go away
reveal|v|প্রকাশ করা|show, disclose, expose, uncover|hide, conceal, cover
reward|n|পুরস্কার|prize, award|punishment, penalty
right|n|অধিকার; ঠিক|proper, correct, appropriate, privilege, claim, due|wrong
ritual|n|আচার|ceremony, rite, custom|
romantic|a|রোমান্টিক, কল্পনাময়|imaginative, dreamy, loving|unromantic, realistic
rough|a|বন্ধুর, এবড়োখেবড়ো|uneven, bumpy, rugged|smooth, even, easy
rule|n|নিয়ম|law, regulation, principle|
sad|p|দুঃখিত|unhappy, sorrowful, gloomy, depressed|happy, glad, cheerful
safe|a|নিরাপদ|secure, unharmed|unsafe, dangerous, risky, in danger
same|a|একই|identical, alike, similar|different, dissimilar
sanitation|n|স্বাস্থ্যব্যবস্থা, পরিচ্ছন্নতা|cleanliness, hygiene|pollution
satisfied|p|সন্তুষ্ট|contented, pleased, content, happy|dissatisfied, unsatisfied, discontented
save|v|বাঁচানো|protect, rescue, preserve, guard|destroy, ruin, waste, spend
secretly|d|গোপনে|privately, covertly, in private|openly, publicly
seek|v|খোঁজা|look for, search for, try|
self-centred|p|আত্মকেন্দ্রিক|selfish, egoistic, self-absorbed|selfless, altruistic, unselfish
serene|a|শান্ত|calm, peaceful, tranquil, quiet|agitated, turbulent
serious|p|আন্তরিক, গম্ভীর|earnest, solemn, sincere|playful, frivolous, casual
seriousness|n|আন্তরিকতা, গাম্ভীর্য|earnestness, gravity, sincerity|frivolity, levity
shallow|a|অগভীর|not deep|deep
shameful|a|লজ্জাজনক|disgraceful, dishonourable, humiliating|honourable, glorious, noble
sharp|a|ধারালো|keen, pointed|blunt, dull
shelter|n|আশ্রয়|refuge, cover, protection|
shine|v|উজ্জ্বল হওয়া, সফল হওয়া|glow, sparkle, excel, prosper|fade
shiny|a|চকচকে|glossy, bright, gleaming|dull, lustreless
short|a|ছোট|brief, little|long, lengthy, tall
shortage|n|ঘাটতি|lack, scarcity, want|abundance, plenty, surplus
silent|a|নীরব|quiet, mute, noiseless, speechless|noisy, loud, talkative
simple|a|সরল, সহজ|easy, plain|complex, complicated, difficult
sincere|p|আন্তরিক|honest, earnest, genuine|insincere, false, dishonest
sincerity|n|আন্তরিকতা|honesty, earnestness, genuineness|insincerity, hypocrisy
sleep|v|ঘুমানো|slumber, doze|wake, stay awake, awake, wake up
slender|a|ছিপছিপে|slim, thin, lean|fat, plump, stout
slow|a|ধীর|unhurried, sluggish|fast, quick, rapid
small|a|ছোট|little, tiny|big, large, great
sometimes|d|মাঝে মাঝে|occasionally, now and then, at times|always, never
soon|d|শিগগির|shortly, before long, quickly|late
sooner|d|আরও আগে|earlier, before|later
speaker|n|বক্তা|orator, lecturer, spokesperson|listener
spend|v|খরচ করা|use, expend, pay|save, earn
sponsor|v|পৃষ্ঠপোষকতা করা|finance, fund, support, back|
squander|v|অপচয় করা|waste, misuse|save, preserve
start|v|শুরু করা|begin, commence|end, finish, stop
stop|v|থামা|cease, quit, give up, halt|start, begin, continue
store|v|জমা রাখা|save, keep, preserve, hold, stock|
strange|a|অদ্ভুত|odd, unusual, peculiar, queer, uncommon|normal, familiar, usual
stranger|n|অপরিচিত ব্যক্তি|unknown person, outsider, newcomer|acquaintance, friend
strict|a|কঠোর|stern, severe, harsh, hard, rigid|lenient, soft
strong|a|শক্তিশালী|powerful, mighty, sturdy, robust|weak, feeble
stylishly|d|কেতাদুরস্তভাবে|fashionably, elegantly, smartly|unfashionably, plainly
succeed|v|সফল হওয়া|prosper, win, be successful|fail
success|n|সাফল্য|prosperity, achievement, triumph|failure
sudden|a|হঠাৎ|unexpected, abrupt|gradual, expected, slow
suffer|v|কষ্ট পাওয়া|undergo pain, be in pain, bear, endure|enjoy, be happy
suffering|n|কষ্ট|pain, misery, distress, hardship|comfort, happiness
suit|v|মানানো|fit, match, befit|mismatch
support|v|সমর্থন করা|help, assist, back, encourage|oppose, discourage
surround|v|ঘিরে ফেলা|encircle, enclose, besiege|
swallow|v|গিলে ফেলা|devour, engulf, eat up, gulp|
sweet|a|মিষ্টি|sugary|bitter, sour
sympathy|n|সহানুভূতি|compassion, pity, fellow feeling|antipathy, indifference
talent|n|প্রতিভা|gift, genius, skill, aptitude|inability
teach|v|শেখানো|instruct, educate, train, tutor|learn
teenager|n|কিশোর-কিশোরী|adolescent, youth|adult
temper|n|মেজাজ|mood, disposition, temperament|
terrible|a|ভয়াবহ|horrible, dreadful, awful, frightful, fearful|pleasant, wonderful
tested|a|পরীক্ষিত|examined, tried, assessed|untested, untried
thankful|p|কৃতজ্ঞ|grateful|thankless, ungrateful
theoretically|d|তত্ত্বগতভাবে|hypothetically, in theory|practically
thick|a|ঘন|dense, heavy|thin
though|o|যদিও|although, even though|
thrive|v|সমৃদ্ধ হওয়া|flourish, prosper, grow|decline, fail
throughout|o|সারা সময় বা জায়গা জুড়ে|all through, during the whole of|
tiny|a|ক্ষুদ্র|very small, little, small, minute|huge, big, large, giant
touch|n|যোগাযোগ, স্পর্শ|contact, connection, communication|
trained|p|প্রশিক্ষিত|skilled, qualified|untrained, unskilled
travel|v|ভ্রমণ করা|journey, tour, go|stay
treatment|n|আচরণ, চিকিৎসা|behaviour, handling, care|mistreatment, neglect
true|a|খাঁটি, সত্য|real, genuine, faithful|false, untrue, fake
trust|v|বিশ্বাস করা|believe, rely on, depend on|distrust, doubt, mistrust
try|v|চেষ্টা করা|attempt, do, strive|give up
unable|p|অক্ষম|incapable, powerless|able, capable
unconscious|p|অসচেতন|unaware, ignorant, senseless|conscious, aware
understand|v|বোঝা|realise, comprehend, grasp|misunderstand
unfortunately|d|দুর্ভাগ্যবশত|unluckily, sadly, regrettably|fortunately, luckily
unhappiness|n|অসুখী অবস্থা|sorrow, sadness, misery|happiness, joy
unique|a|অনন্য|matchless, unequalled, exceptional|common, ordinary, usual
united|a|ঐক্যবদ্ধ|joined, combined|divided, disunited, separated
unknown|a|অচেনা|unfamiliar, strange, unidentified|known, familiar
unlimited|a|সীমাহীন|boundless, endless, limitless|limited, restricted
upsetting|a|মন খারাপ করা|distressing, disturbing, troubling|comforting, soothing
useful|a|উপকারী|helpful, beneficial|useless
valuable|a|মূল্যবান|precious, important, worthy|worthless, valueless, useless
value|n|মূল্য|worth, importance, merit|worthlessness
variety|n|বৈচিত্র্য|diversity, assortment, range|uniformity, sameness
vary|v|ভিন্ন হওয়া|differ, change, alter|agree
victory|n|বিজয়|triumph, win, conquest|defeat, loss
violent|a|প্রচণ্ড|fierce, furious, wild|gentle, calm, mild, peaceful
virtue|n|গুণ|goodness, merit, good quality, morality|vice
warm|a|উষ্ণ|hot, thick, heated|cool, cold
watch|v|দেখা|see, observe, look at, view|ignore
way|n|উপায়, পথ|path, manner, method, road|
weak|a|দুর্বল|feeble, frail, powerless|strong, powerful, loud
whole|a|সম্পূর্ণ|entire, complete, total|partial, incomplete
wide|a|প্রশস্ত|broad, vast, extensive|narrow
win|v|জেতা|gain, triumph, conquer, earn|lose
wise|p|জ্ঞানী|intelligent, sensible, learned, prudent|foolish, unwise, stupid, silly
wonder|n|বিস্ময়|surprise, amazement, astonishment|
world|n|পৃথিবী|earth, globe, universe|
worry|v|চিন্তা করা|be anxious, fret, bother|relax, be calm
worthless|a|মূল্যহীন|useless, valueless, trivial|valuable, worthy, precious
worthy|a|যোগ্য|deserving, good, commendable|unworthy, worthless
writer|n|লেখক|author, novelist|reader
wrong|a|ভুল|incorrect, mistaken, false, untrue|right, correct
zeal|n|উদ্দীপনা|enthusiasm, eagerness, passion|apathy, indifference
medium|n|মাধ্যম|means, channel, way, mode|
feeling|n|অনুভূতি|emotion, sense, sentiment|numbness, indifference
thought|n|চিন্তা|idea, notion, reflection, thinking|thoughtlessness
chat|v|আলাপ করা|talk, gossip, converse|
automatic|a|স্বয়ংক্রিয়|self-operating, mechanical, self-acting|manual
hurried|a|তাড়াহুড়োর|hasty, rushed, quick|unhurried, slow, leisurely
except|o|ছাড়া, বাদে|but, excluding, save|including
thank|v|ধন্যবাদ দেওয়া|express gratitude to, show gratitude to|blame
refreshing|a|সতেজ করে এমন|reviving, invigorating, cooling|tiring, exhausting
irregular|a|অনিয়মিত|uneven, unsteady, erratic|regular, steady
constitute|v|গঠন করা|form, make up, compose|
core|n|মূল অংশ|centre, heart, essence, kernel|edge, surface, exterior
resource|n|সম্পদ|asset, means, supply, wealth|
renewal|n|নবায়ন|revival, restoration, regeneration|ending, termination, expiry
adolescence|n|কৈশোর|teens, youth, puberty|adulthood, old age
transition|n|এক অবস্থা থেকে অন্য অবস্থায় যাওয়া|change, passage, shift|stability
shape|v|গড়ে তোলা|form, mould, fashion|destroy, deform
situation|n|পরিস্থিতি|condition, circumstances, state, position|
characterise|v|বৈশিষ্ট্য হওয়া|mark, distinguish, typify|
inequality|n|অসমতা|disparity, imbalance, unfairness|equality, parity
fame|n|খ্যাতি|renown, reputation, celebrity, glory|obscurity, notoriety, infamy
wealthy|p|ধনী|rich, affluent, prosperous, well-off|poor, needy, destitute
servant|n|চাকর, সেবক|attendant, helper, domestic|master
gift|n|উপহার|present, donation, offering|
artificial|a|কৃত্রিম|man-made, synthetic, false, unnatural|natural, real, genuine
flower|n|ফুল|blossom, bloom|
social|a|সামাজিক|communal, public, collective|antisocial, unsocial, individual
abide by|v|মেনে চলা|follow, obey, comply with, observe|violate, disobey, break
obedience|n|বাধ্যতা|compliance, submission, dutifulness|disobedience, defiance
discipline|n|শৃঙ্খলা|order, control, self-control|indiscipline, disorder, chaos
absence|n|অনুপস্থিতি|non-attendance, lack|presence, attendance
discrimination|n|বৈষম্য|bias, prejudice, partiality, unfairness|equality, fairness, impartiality
conspicuous|a|সহজে চোখে পড়ে এমন|noticeable, obvious, prominent, visible|inconspicuous, hidden, unnoticeable
confine|v|আটকে রাখা, সীমাবদ্ধ রাখা|restrict, limit, imprison|free, release, liberate
tradition|n|ঐতিহ্য|custom, convention, practice, heritage|innovation, novelty
harsh|a|কঠোর|severe, cruel, rough, stern|gentle, mild, kind, soft
harshly|d|কঠোরভাবে|severely, cruelly, roughly, sternly|gently, mildly, kindly, softly
disqualified|p|অযোগ্য ঘোষিত|barred, debarred, ineligible|qualified, eligible
strength|n|শক্তি|power, might, force, vigour|weakness, feebleness
dishonour|v|অসম্মান করা|disgrace, disrespect, insult, shame|honour, respect
unsuitable|a|অনুপযুক্ত|inappropriate, unfit, improper|suitable, appropriate, fit
adulterated|a|ভেজাল মেশানো|impure, contaminated|pure, unadulterated
manufacturer|n|প্রস্তুতকারক|maker, producer|consumer
problem|n|সমস্যা|difficulty, trouble, issue|solution, answer
rotten|a|পচা|decayed, spoiled, bad|fresh, good
consumption|n|ভোগ, ব্যবহার|use, using up, intake|production, saving
involve|v|জড়ানো, অন্তর্ভুক্ত করা|include, engage, entail|exclude
involved|a|জড়িত|engaged, connected, concerned|uninvolved, unconcerned
malpractice|n|অসদাচরণ|misconduct, wrongdoing, corruption|
unhygienic|a|অস্বাস্থ্যকর|unhealthy, dirty, insanitary, unclean|hygienic, clean, sanitary
level|n|স্তর, মান|standard, stage, degree|
examination|n|পরীক্ষা|test, inspection, check|
perhaps|d|সম্ভবত|maybe, possibly, probably|certainly, definitely
well-known|p|সুপরিচিত|famous, renowned, noted, celebrated|unknown, obscure
chronicle|v|ঘটনাক্রম লিখে রাখা|record, narrate, document|
with|o|সঙ্গে|along with, together with|without
discover|v|আবিষ্কার করা, খুঁজে পাওয়া|find, detect, uncover|hide, conceal, miss
discovery|n|আবিষ্কার|finding, detection|concealment
send|v|পাঠানো|dispatch, transmit, forward|receive, get
account|n|বিবরণ|description, report, narrative, record|
internment|n|অন্তরীণ রাখা|imprisonment, confinement, detention|release, liberation
belief|n|বিশ্বাস|faith, trust, conviction|disbelief, doubt
blessing|n|আশীর্বাদ|boon, benefit, gift|curse, misfortune
provide|v|সরবরাহ করা|supply, give, furnish, offer|withhold, deprive, take
contact|n|যোগাযোগ|touch, connection, communication|
enlightened|p|আলোকিত, জ্ঞানী|educated, knowledgeable, informed|ignorant, unenlightened
publish|v|প্রকাশ করা|print, issue, bring out|suppress, withhold
allow|v|অনুমতি দেওয়া|permit, let|forbid, prohibit, prevent, disallow
freedom|n|স্বাধীনতা|liberty, independence|slavery, bondage, captivity, subjection
liberty|n|স্বাধীনতা|freedom, independence|slavery, bondage, captivity
division|n|বিভাজন|separation, partition, split|unity, union, unification
elect|v|নির্বাচন করা|choose, select, vote for, pick|reject
system|n|ব্যবস্থা|method, arrangement, order|disorder, chaos
facility|n|সুবিধা|amenity, convenience, advantage|inconvenience
descend|v|নামা|go down, come down, fall|ascend, climb, rise
raise|v|তোলা, বাড়ানো|lift, elevate, increase|lower, drop, reduce
domination|n|আধিপত্য|control, supremacy, rule, authority|submission, subjection
dominate|v|আধিপত্য করা|control, rule, govern|submit, obey, yield
merely|d|কেবল|only, just, simply|
progress|n|অগ্রগতি|advancement, improvement, development|regress, decline, setback
effort|n|প্রচেষ্টা|attempt, endeavour, try, exertion|idleness, inactivity
struggle|v|সংগ্রাম করা|fight, strive, try hard|surrender, yield, give up
competition|n|প্রতিযোগিতা|contest, rivalry|cooperation
competitive|a|প্রতিযোগিতামূলক|ambitious, rival|cooperative, uncompetitive
easily|d|সহজে|effortlessly, readily, smoothly|hardly, with difficulty
enjoyment|n|আনন্দ, উপভোগ|pleasure, delight, fun, happiness|displeasure, boredom, suffering
rapid|a|দ্রুত|quick, fast, swift, speedy|slow, gradual
scholar|n|পণ্ডিত|learned person, academic, intellectual|
implement|v|বাস্তবায়ন করা|carry out, execute, apply, put into practice|abandon, neglect
stringent|a|কড়া|strict, rigid, severe, tight|lenient, flexible, loose
initial|a|প্রাথমিক|first, early, beginning, primary|final, last
flexibility|n|নমনীয়তা|adaptability, pliability|rigidity, inflexibility
innovative|a|উদ্ভাবনী|creative, inventive, original, new|traditional, conventional
chaotic|a|বিশৃঙ্খল|disorderly, disorganised, confused|orderly, organised
outage|n|(বিদ্যুৎ) বন্ধ থাকা|blackout, power cut, failure|
sphere|n|ক্ষেত্র|field, area, domain|
education|n|শিক্ষা|learning, schooling, teaching|ignorance, illiteracy
able|p|সক্ষম|capable, competent, skilled|unable, incapable
worth|n|মূল্য|value, merit|worthlessness
realization|n|উপলব্ধি|understanding, awareness|
concern|n|উদ্বেগ|worry, anxiety, care|indifference, unconcern
natural|a|প্রাকৃতিক, স্বাভাবিক|normal, inborn, organic|artificial, unnatural, man-made
naturally|d|স্বাভাবিকভাবে|normally, usually|unnaturally, artificially
various|a|নানা|different, several, diverse|same, similar, identical
every|o|প্রত্যেক|each, all|none, no
seem|v|মনে হওয়া|appear, look|
misery|n|দুর্দশা|suffering, distress, unhappiness, sorrow|happiness, joy, comfort
end|n|শেষ|finish, conclusion, close|beginning, start
mode|n|ধরন|way, manner, method, form|
efficiency|n|দক্ষতা|competence, skill, effectiveness|inefficiency, incompetence
rural|a|গ্রামীণ|rustic, country|urban
flourish|v|বিকশিত হওয়া|thrive, prosper, bloom, grow|decline, decay, wither
afford|v|সামর্থ্য থাকা|bear the cost of, manage|
enough|a|যথেষ্ট|sufficient, adequate, ample|insufficient, inadequate
greatly|d|খুব বেশি|highly, very much, largely, hugely|slightly, little
improve|v|উন্নত করা বা হওয়া|better, develop, enhance|worsen, deteriorate, decline
reason|n|কারণ|cause, ground, explanation|
objective|n|উদ্দেশ্য|aim, goal, purpose, target|
concentrate|v|মনোযোগ দেওয়া, জড়ো করা|focus, pay attention|distract, disperse
ample|a|প্রচুর|plentiful, abundant, enough, sufficient|insufficient, scanty, meagre
heritage|n|ঐতিহ্য|legacy, inheritance, tradition|
presence|n|উপস্থিতি|attendance, existence|absence
full|a|পূর্ণ|filled, complete, packed|empty, incomplete
undauntedly|d|নির্ভয়ে|bravely, fearlessly, boldly, courageously|timidly, fearfully
trend|n|ঝোঁক, প্রবণতা|tendency, inclination, fashion|
injustice|n|অন্যায়|unfairness, wrong, inequality|justice, fairness
sacrifice|v|ত্যাগ করা|give up, forgo, surrender|keep, retain
zone|n|অঞ্চল|area, region, district|
expert|p|দক্ষ|skilled, experienced, proficient|inexpert, unskilled, amateur
expertise|n|বিশেষ দক্ষতা|skill, proficiency, mastery|incompetence, inexperience
repetition|n|পুনরাবৃত্তি|recurrence, repeating|
innumerable|a|অসংখ্য|countless, numberless, numerous|few, countable
numerous|a|অনেক|many, countless, several|few
moment|n|মুহূর্ত|instant, second|eternity, age
alarmed|p|আতঙ্কিত|frightened, scared, worried|calm, unconcerned, composed
minor|a|ছোট, গৌণ|small, slight, unimportant|major, important
most|o|অধিকাংশ|the majority of, nearly all|least, fewest
aspect|n|দিক|side, feature, facet|
community|n|সম্প্রদায়, সমাজ|society, group|individual
cooperative|p|সহযোগিতাপূর্ণ|helpful, collaborative|uncooperative, competitive
scientific|a|বৈজ্ঞানিক|systematic, technical|unscientific
prompt|a|তাৎক্ষণিক|quick, immediate, swift, punctual|slow, late, delayed
proper|a|সঠিক, উপযুক্ত|right, correct, appropriate, suitable|improper, wrong, unsuitable
self-reliance|n|আত্মনির্ভরতা|independence, self-sufficiency|dependence
duty|n|কর্তব্য|responsibility, task, obligation|right, irresponsibility
frustration|n|হতাশা|disappointment, dissatisfaction, annoyance|satisfaction, fulfilment
depend|v|নির্ভর করা|rely, count|
successful|p|সফল|victorious, prosperous, triumphant|unsuccessful, failed
unsuccessful|p|ব্যর্থ|failed, fruitless|successful, victorious
neglect|v|অবহেলা করা|ignore, disregard, overlook|care for, attend to, look after
wilderness|n|জনহীন প্রান্তর|desert, wasteland, the wild|
hero|n|বীর|champion, brave man|coward, villain
blame|v|দোষ দেওয়া|accuse, condemn, criticise|praise, excuse
inevitable|a|অনিবার্য|unavoidable, certain, inescapable|avoidable, uncertain
force|v|বাধ্য করা|compel, oblige, make|
add|v|যোগ করা|join, include, attach|subtract, deduct, remove
visible|a|দৃশ্যমান|noticeable, seen, apparent|invisible, hidden
enormous|a|বিশাল|huge, vast, immense, gigantic|tiny, small, little
bother|v|বিরক্ত করা|disturb, annoy, trouble|comfort, please
circumstance|n|পরিস্থিতি|situation, condition, state|
personal|a|ব্যক্তিগত|private, individual, own|public, impersonal
household|n|পরিবার|family, home|
divorced|a|বিচ্ছিন্ন|separated, detached|married, united
triumph|n|বিজয়|victory, success, win|defeat, failure
matched|a|মিলে যাওয়া|paired, similar|unmatched, mismatched
continuous|a|অবিরাম|unbroken, non-stop, constant, uninterrupted|broken, interrupted, discontinuous
continue|v|চালিয়ে যাওয়া|go on, carry on, proceed, keep on|stop, discontinue, cease
society|n|সমাজ|community, public|
majority|n|বেশির ভাগ|most, greater part, bulk|minority
usually|d|সাধারণত|generally, normally, commonly|rarely, unusually, seldom
opinion|n|মত|view, belief, judgement, idea|fact
unnecessary|a|অপ্রয়োজনীয়|needless, useless|necessary, needful, essential
issue|n|বিষয়|matter, topic, question, subject|
subservient|p|অতি অনুগত|submissive, obedient, servile|dominant, domineering, rebellious
say|v|বলা|tell, state, utter, speak|
consider|v|বিবেচনা করা|think about, regard, ponder|ignore, disregard, neglect
maltreat|v|দুর্ব্যবহার করা|abuse, ill-treat, mistreat|care for, look after
define|v|সংজ্ঞা দেওয়া|explain, describe, specify|
perception|n|উপলব্ধি, ধারণা|understanding, view, awareness|misunderstanding
repulse|v|হটিয়ে দেওয়া, বিতৃষ্ণা জাগানো|repel, drive back, reject|attract, welcome
universal|a|সর্বজনীন|worldwide, general, global|local, particular, limited
beholder|n|দর্শক|viewer, onlooker, observer, spectator|
manifest|v|প্রকাশ করা|show, reveal, display, express|hide, conceal
impress|v|মুগ্ধ করা|influence, move, affect|
instead|d|বদলে|alternatively, rather|
often|d|প্রায়ই|frequently, regularly, repeatedly|seldom, rarely
seldom|d|কদাচিৎ|rarely, hardly ever, infrequently|often, frequently
present|a|বর্তমান, উপস্থিত|current, existing|absent, past
impact|n|প্রভাব|effect, influence, consequence|
degradation|n|অবনতি|decline, deterioration, worsening|improvement, upgradation
seriously|d|গুরুত্ব দিয়ে, গুরুতরভাবে|gravely, earnestly, badly|lightly, slightly
morality|n|নৈতিকতা|ethics, virtue, goodness, righteousness|immorality, vice
appreciation|n|কদর, প্রশংসা|praise, admiration, gratitude|criticism, disregard, ingratitude
institution|n|প্রতিষ্ঠান|organisation, establishment|
fruitful|a|ফলপ্রসূ|productive, successful, useful|fruitless, unproductive, vain
democratic|a|গণতান্ত্রিক|representative, popular|undemocratic, autocratic, dictatorial
crucial|a|অতি গুরুত্বপূর্ণ|vital, critical, essential, important|unimportant, trivial, minor
meaningful|a|অর্থপূর্ণ|significant, important|meaningless, pointless
heavenly|a|স্বর্গীয়|divine, celestial, blissful|earthly, hellish
durable|a|টেকসই|lasting, long-lasting, strong|fragile, weak, perishable
administrative|a|প্রশাসনিক|managerial, executive, official|
administration|n|প্রশাসন|management, government, authority|
primitive|a|আদিম|ancient, early, uncivilised|modern, advanced, civilised
completely|d|সম্পূর্ণভাবে|totally, fully, entirely, wholly|partly, partially
entertain|v|আনন্দ দেওয়া|amuse, please, delight|bore, tire
fascinate|v|মুগ্ধ করা|charm, attract, enchant, captivate|bore, repel
fascinated|p|মুগ্ধ|charmed, captivated, enchanted|bored, uninterested
award|n|পুরস্কার|prize, reward|punishment, penalty
gesture|n|অঙ্গভঙ্গি|sign, signal, movement|
disappear|v|অদৃশ্য হওয়া|vanish, fade away|appear, emerge
performance|n|সম্পাদন, পরিবেশনা|presentation, execution, show|
perform|v|সম্পাদন করা|do, carry out, execute, accomplish|neglect
high|a|উঁচু|tall, lofty, elevated|low
certain|a|নিশ্চিত|sure, definite, confident|uncertain, doubtful, unsure
example|n|উদাহরণ|instance, illustration, model|
security|n|নিরাপত্তা|safety, protection|insecurity, danger, risk
speak|v|কথা বলা|talk, say, tell|be silent, keep quiet
privilege|n|বিশেষ সুবিধা|advantage, benefit, right|disadvantage
property|n|সম্পত্তি|possession, belongings, estate, asset|
protection|n|সুরক্ষা|safety, security, defence, shelter|danger, exposure, attack
interfere|v|হস্তক্ষেপ করা|meddle, intervene, intrude|
affair|n|বিষয়, ব্যাপার|matter, event, business, concern|
key|a|প্রধান|main, chief, essential, crucial|minor, unimportant
automatically|d|আপনাআপনি|spontaneously, by itself, mechanically|manually
hindrance|n|বাধা|obstacle, barrier, obstruction, impediment|help, aid, assistance
perseverance|n|অধ্যবসায়|persistence, determination, diligence|idleness, laziness
entire|a|সমগ্র|whole, complete, total, full|partial, incomplete
include|v|অন্তর্ভুক্ত করা|contain, comprise, involve|exclude, omit
represent|v|প্রতিনিধিত্ব করা|stand for, symbolise, act for|
height|n|উচ্চতা|altitude, tallness, elevation|depth
grave|n|কবর|tomb, burial place|
foundation|n|ভিত্তি|base, basis, groundwork|top
cover|v|ঢাকা|hide, wrap, conceal|uncover, expose, reveal
rise|v|ওঠা, বাড়া|go up, ascend, increase, climb|fall, set, descend, decrease
supreme|a|সর্বোচ্চ|highest, greatest, chief, paramount|lowest, inferior
before|o|আগে|prior to, earlier than|after
bow|v|নত হওয়া|bend, stoop, submit|
constantly|d|অবিরাম|continually, always, continuously|occasionally, rarely, never
region|n|অঞ্চল|area, zone, territory, place|
variation|n|ভিন্নতা|difference, change, diversity|uniformity, similarity
variability|n|পরিবর্তনশীলতা|changeability, inconsistency|stability, constancy
pattern|n|ধরন, নকশা|design, model, form|
habitation|n|বসবাস, বাসস্থান|dwelling, residence, home|
adversely|d|প্রতিকূলভাবে|badly, harmfully, unfavourably|favourably, positively
adolescent|n|কিশোর বা কিশোরী|teenager, youth|adult
popularity|n|জনপ্রিয়তা|fame, favour, acceptance|unpopularity
gradually|d|ধীরে ধীরে|slowly, step by step, little by little|suddenly, rapidly, quickly
reality|n|বাস্তবতা|truth, fact, actuality|fantasy, imagination, dream
accomplishment|n|অর্জন|achievement, success, attainment|failure
anxiety|n|উদ্বেগ|worry, concern, tension, uneasiness|calmness, peace, relief
acceptable|a|গ্রহণযোগ্য|satisfactory, suitable, agreeable|unacceptable, unsatisfactory
accepted|a|স্বীকৃত|recognised, approved, established|rejected, unaccepted
sensible|p|বিচক্ষণ|wise, reasonable, rational, practical|foolish, unwise, silly
prosper|v|উন্নতি করা|flourish, thrive, succeed|fail, decline
prosperous|p|সমৃদ্ধ|wealthy, rich, flourishing, thriving|poor, needy
foolishness|n|বোকামি|folly, stupidity, silliness|wisdom, cleverness
adversity|n|দুর্দশা, প্রতিকূলতা|hardship, misfortune, difficulty|prosperity, good fortune
farmer|n|কৃষক|peasant, cultivator, grower|
worker|n|শ্রমিক|labourer, employee|employer, idler
donation|n|দান|contribution, gift, grant|
donate|v|দান করা|give, contribute, grant|receive, take
motivate|v|উদ্বুদ্ধ করা|inspire, encourage, stimulate|discourage, demotivate
humanitarian|a|মানবকল্যাণমূলক|charitable, humane, kind|inhumane, cruel
motto|n|মূলমন্ত্র|slogan, saying, maxim|
voluntary|a|স্বেচ্ছামূলক|willing, optional, unpaid|compulsory, forced, involuntary
envy|n|ঈর্ষা|jealousy, spite|goodwill, contentment
distinctive|a|স্বতন্ত্র|characteristic, unique, special|common, ordinary
harmony|n|সম্প্রীতি, মিল|agreement, unity, accord, peace|discord, conflict, disharmony
complexity|n|জটিলতা|complication, intricacy, difficulty|simplicity
complicated|a|জটিল|complex, intricate, difficult|simple, easy, uncomplicated
vice|n|পাপ, দোষ|evil, sin, wickedness|virtue
forefather|n|পূর্বপুরুষ|ancestor, predecessor|descendant
awareness|n|সচেতনতা|consciousness, knowledge|ignorance, unawareness
student|n|শিক্ষার্থী|learner, pupil|teacher
attract|v|আকর্ষণ করা|draw, charm, fascinate, allure|repel, repulse
merit|n|গুণ|virtue, worth, quality, excellence|demerit, fault, defect
demerit|n|দোষ|fault, defect, drawback, shortcoming|merit, virtue
recognize|v|চেনা, স্বীকৃতি দেওয়া|identify, know, acknowledge|ignore, forget, overlook
glamour|n|জাঁক, আকর্ষণ|charm, attraction, allure|dullness, plainness
intrinsic|a|অন্তর্নিহিত|inherent, inborn, essential, innate|extrinsic, external
glitter|v|ঝকমক করা|shine, sparkle, glow|
outward|a|বাহ্যিক|external, outer, visible|inward, inner, internal
identity|n|পরিচয়|individuality, self, name|
burn|v|পোড়া|blaze, be on fire, flame|
quicken|v|গতি বাড়ানো|hasten, speed up, accelerate|slow down, delay, slacken
information|n|তথ্য|data, facts, news, knowledge|
informative|a|তথ্যপূর্ণ|instructive, educational, enlightening|uninformative
lose|v|হারানো|mislay, be deprived of, misplace|find, gain, win
waste|v|অপচয় করা|squander, misuse|save, conserve
apt|a|উপযুক্ত|suitable, appropriate, fitting, proper|unsuitable, inappropriate, inapt
repeat|v|পুনরায় করা বা বলা|do again, say again, reiterate|
inspire|v|অনুপ্রাণিত করা|encourage, motivate, stimulate|discourage, dishearten
infinity|n|অসীমতা|endlessness, eternity|limit, finiteness
show|v|দেখানো|display, exhibit, demonstrate, reveal|hide, conceal
telecast|v|টেলিভিশনে দেখানো|broadcast, televise|
widespread|a|ব্যাপক|extensive, common, prevalent|limited, rare, local
widely|d|ব্যাপকভাবে|extensively, broadly, generally|narrowly
range|n|পরিসর|scope, extent, variety|
highly|d|খুব|greatly, very, extremely|slightly, little
run|v|দৌড়ানো, চালানো|race, rush, manage, operate|walk
expectation|n|প্রত্যাশা|hope, anticipation|despair, surprise
opposite|a|বিপরীত|contrary, reverse|same, similar, identical
piety|n|ধার্মিকতা|devotion, holiness, godliness|impiety, sin
contradiction|n|পরস্পরবিরোধিতা|conflict, inconsistency, disagreement|agreement, consistency
happen|v|ঘটা|occur, take place, come about|
comfort|n|আরাম|ease, relief, relaxation|discomfort, hardship, pain
advancement|n|অগ্রগতি|progress, improvement, development|decline, regression
latest|a|সর্বশেষ|newest, most recent, up-to-date|oldest, earliest
up-to-date|a|হালনাগাদ|modern, current, latest|outdated, out-of-date, old-fashioned
sector|n|খাত|area, field, division|
substitute|n|বিকল্প|replacement, alternative|
misuse|n|অপব্যবহার|abuse, wrong use|proper use
special|a|বিশেষ|particular, exceptional, extraordinary|ordinary, general, common
speed|n|গতি|velocity, pace, swiftness, rapidity|slowness
energy|n|শক্তি|power, strength, vigour|weakness, tiredness
threat|n|হুমকি|danger, menace, risk|safety, protection
home|n|বাড়ি|house, residence, dwelling|
fellow|n|সঙ্গী|companion, comrade, mate|
cease|v|থামা|stop, end, halt, discontinue|begin, start, continue
tame|v|পোষ মানানো|domesticate, train|
cage|v|খাঁচায় আটকানো|confine, imprison, shut up|free, release
trick|n|কৌশল, চালাকি|trickery, deception, ruse|honesty
grumble|v|গজগজ করা|complain, mutter, moan|praise
amusement|n|আমোদ|entertainment, fun, enjoyment, recreation|boredom
together|d|একসাথে|jointly, collectively|alone, separately, apart
crossness|n|মেজাজ খারাপ|irritability, bad temper, annoyance|cheerfulness, good humour
quickly|d|দ্রুত|rapidly, fast, swiftly, speedily|slowly
recently|d|সম্প্রতি|lately, newly|long ago
flood|n|বন্যা|deluge, overflow|drought
fundamental|a|মৌলিক|basic, essential, primary|secondary, unimportant
endanger|v|বিপন্ন করা|put at risk, imperil, threaten, risk|protect, save
eventually|d|শেষ পর্যন্ত|finally, at last, in the end, ultimately|initially, immediately
melt|v|গলা|thaw, dissolve, liquefy|freeze, solidify
primarily|d|প্রধানত|mainly, chiefly, mostly|secondarily
drug|n|ওষুধ, মাদক|medicine, narcotic|
supply|v|সরবরাহ করা|provide, furnish, give|withhold
dweller|n|বাসিন্দা|inhabitant, resident, occupant|
neighbouring|a|পাশের|nearby, adjacent, adjoining|distant, remote, faraway
produce|v|উৎপাদন করা|make, create, manufacture, generate|consume, destroy
trafficking|n|পাচার|smuggling, illegal trade|
largely|d|বেশির ভাগ|mainly, mostly, chiefly|partly, slightly
hazard|n|বিপদ|danger, risk, peril|safety
moreover|d|তা ছাড়া|besides, furthermore, in addition|
benefit|n|উপকার|advantage, profit, gain, good|harm, loss, disadvantage
mark|v|চিহ্নিত করা|indicate, label, denote|
independent|a|স্বাধীন|free, self-reliant, sovereign|dependent, subject
dependent|a|নির্ভরশীল|reliant, relying|independent, self-reliant
declare|v|ঘোষণা করা|announce, proclaim, state|conceal, hide
battle|n|যুদ্ধ|fight, combat, war, conflict|peace, truce
description|n|বর্ণনা|account, portrayal, depiction|
known|a|জানা|familiar, recognised|unknown, unfamiliar
victim|n|ভুক্তভোগী|sufferer, casualty|attacker, offender, victimiser
occupied|a|দখলকৃত, ব্যস্ত|taken, busy, engaged|free, vacant, unoccupied
born|a|জাত|brought into life, delivered|dead
during|o|(কোনো সময়) ধরে|in the course of, throughout|
holocaust|n|ব্যাপক হত্যাযজ্ঞ|massacre, genocide, mass murder|
diary|n|দিনলিপি|journal, daily record|
competence|n|দক্ষতা|ability, skill, capability, proficiency|incompetence, inability
appropriately|d|যথাযথভাবে|properly, suitably, fittingly|inappropriately, unsuitably
acquisition|n|অর্জন, আয়ত্ত করা|gaining, attainment, obtaining|loss
similar|a|একই রকম|alike, like, comparable|different, dissimilar, unlike
subconscious|a|অবচেতন|unconscious|conscious
communicate|v|যোগাযোগ করা, জানানো|convey, inform, tell, express|conceal, withhold
spontaneously|d|স্বতঃস্ফূর্তভাবে|naturally, instinctively, freely|deliberately, intentionally
implicit|a|অন্তর্নিহিত, ইঙ্গিতে বলা|implied, hinted, unspoken|explicit, stated, clear
work|n|কাজ|job, task, labour, duty|rest, leisure, idleness
learning|n|শেখা, জ্ঞান|education, knowledge, study|ignorance
employed|p|কর্মরত|engaged, working|unemployed, jobless
selection|n|বাছাই|choice, option, picking|rejection
young|p|অল্পবয়সী|youthful, juvenile|old, aged, elderly
cosmonaut|n|মহাকাশচারী|astronaut, spaceman|
law|n|আইন|rule, regulation, act|lawlessness, disorder
male|a|পুরুষ|masculine, manly|female
forward|d|সামনের দিকে|ahead, onward|backward
like|v|পছন্দ করা|love, enjoy, be fond of|dislike, hate
house|n|বাড়ি|home, residence, dwelling|
headache|n|মাথাব্যথা, ঝামেলা|trouble, worry, nuisance|
lie|v|মিথ্যা বলা|tell a lie, deceive|tell the truth
meet|v|দেখা করা|encounter, come across|avoid, part
traffic|n|যান চলাচল|movement of vehicles, transport|
economy|n|অর্থনীতি, মিতব্যয়|thrift, saving, frugality|extravagance, waste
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
/** What to ask now: words whose day has come first, then new ones, in the order given (the store's own, or the most asked first). */
export function dueWords(cards: Record<string, Card>, now: number, most = 10, fresh: readonly { w: string }[] = WORDS): string[] {
  const back = WORDS.filter((x) => cards[x.w] && cards[x.w].due <= now).sort((a, b) => cards[a.w].due - cards[b.w].due);
  return [...back, ...fresh.filter((x) => !cards[x.w])].slice(0, most).map((x) => x.w);
}
