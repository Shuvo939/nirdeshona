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
