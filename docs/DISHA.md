# Disha rebuilt (step 8f)

Command of 29 December 2026, before the rest of the tools (8e). The command itself is at the end, word for word.
Update this table after every part.

| Part | What | Done when | State |
|---|---|---|---|
| 0 | Small fixes now: no signature line, honest sync text, weak chapters with their subject | Asked anything, an answer ends without the introduction; a signed-in chat is found on another device; a chapter is named with its subject | live (#470) |
| 1 + 4a | The ladder of answers, consent and limits; what AI answered is kept and used again | Each question stops at the first good step; no credit goes without a yes or twice; the 50-question proof passes | live (#471) |
| 2 | Registry: everything on the site joined to Disha, `docs/DISHA_DATA.md`, admin page | A test post, course, quote and exam are known within 5 minutes, changed when changed, gone when deleted; CI fails on a table left out | live (#472) |
| 3 | Store on the CDN in shards, chosen for the person, searched in the browser | Four test people load different shards; first load under 200 KB; plain questions of guests never wake Neon | live (#473); searches of guests still ask the server |
| 4b | Store filled beforehand: 3,000 then 15,000+ | First batch costed and shown to Shuvo; 20 of each 200 checked again | live (#474); stopped (`disha.fillTo` is 0): the answers are written by hand now, `docs/DISHA_FILL.md` |
| 5 | Understands what is asked, no menu of modes | At least 90% of the 200 test messages get the right job | live (#475, with #476): 202 of the 203 known messages, 65 of 70 new ones (93%) at first sight |
| 6 | Tools become skills inside the chat | Each started from plain words; nothing saved without a yes | live (#566, 2 Jan 2027): see "Part 6" below |
| 7 | New look | 360, 390, 1280, light and dark, bn and en, keyboard and screen reader | **live** (#481, 29 Dec): new look, page held still while Disha or a chat is open. Pin and rename came with part 8. Left: a real screen reader and phone |
| 8 | Saving chats | Local first, batched; temporary chat leaves nothing; size reckoned | live (#567, 2 Jan 2027): see "Part 8" below |
| 9 | Learning from chats, personal Disha | Only signals, all of them seen and deletable; forbidden kinds never stored | **done** (2 Jan 2027): see "Part 9" below |

Order: 0, then 1 together with 4a, 2, 3, 4b (first 3,000), 5 to 9. More batches of 4b go between later steps.

## Measured at the start

The 203 messages of `lib/help/test-messages.ts`, on a copy of the data, with no AI really asked (`measure.db.test.ts`; `MEASURE=out.json ITEST=1`), before and after part 1:

| | Guest before | Guest after | Free member before | Free member after |
|---|---|---|---|---|
| Answered without AI | 96 (47%) | 79 (39%) | 109 (54%) | 91 (45%) |
| Free AI | 84 | 21 | 3 | 21 |
| Credits offered (guest: sign-in) | 23 | 103 | 91 | 91 |
| Database reads a message | 2.3 | 3.6 | 2.6 | 3.9 |
| Time on the server, half / nine of ten | 95 / 162 ms | 126 / 190 ms | 93 / 114 ms | 104 / 183 ms |

- **"Without AI" went down on purpose.** Before, a sum with its numbers, "why" and "the difference" were answered with a definition that did not answer them (a cell of the body for an electrochemical cell, a formula for "5 kg and 20 N"). A wrong answer is worse than an offer. Two of the lost ones were learned answers left in the test data.
- **Guests' free AI fell from 84 to 21 of 203:** the free AI no longer answers study questions from memory, only from our own texts.
- This is the first time each question is asked. The second time an answer costs nothing: in the proof 50 of 50 the same words, 50 of 50 reworded once checked, no AI call and no credit.
- **After part 2** the same messages: guest 80 without AI and 3.0 reads each, free member 92 and 3.3 reads: a sixth fewer database reads, because one index is asked instead of a dozen tables.
- **After part 5** (free member, no AI really asked): 112 of 203 without AI (55%, was 92), credits offered 78 (was 91), free AI 13 (was 20). Guest: 102 without AI, 2.4 reads each. The phone alone answers 79 of 203 (was 60).
- **After part 9** (2 Jan 2027, all nine parts): free member 114 without AI (56%), 127 without credits (63%), credits offered 76, free AI 13, 2.8 reads, half of the answers within 42 ms and nine of ten within 216 ms; guest 103 (51%), 2.4 reads.
- The aims of the command (70% without AI, 90% without credits) are **not reached yet**: they need the store of answers filled beforehand, which waits for Gemini billing.
- The live site on 29 Dec 2026: six counted replies in all (chat half in 279 ms, the one AI answer 3.9 s), three learned answers. Too few to say what a month costs.

## Part 6: skills inside the talk

- **How:** an answer may carry a small `skill` (`lib/help/skill-parts.ts`): which quiz, routine or coach card to show. Never questions, answers or results; `components/help/disha-skill.tsx` reads those live, for the reader alone, so a kept conversation holds none of them. A card begins by itself only in the newest answer.
- **Quiz:** "ICT অধ্যায় ৩ থেকে ৫টা প্রশ্ন করো", "লজিক গেট থেকে কুইজ দাও", "এই অধ্যায় থেকে…", "আমাকে যাচাই করো" after an answer. `quiz-topic.ts` reads class, subject, chapter and number from the words (pure, tested); `quiz-bank.ts` lists what the bank holds, read once an hour for everybody. A topic the bank doesn't have is never swapped for another: it goes on to the AI teacher, with its price. Questions and checking are the practice APIs: answers leave the server only after each one is given. The wrong ones go to revision cards when the button is pressed.
- **Routine:** months, weeks or days left and hours a day are read from the words. Made by rule from subjects, time and weak chapters. `previewRoutineAction(…, { draft: true })` keeps nothing; the routine, exam date and choices are saved together by the yes.
- **Coach:** share right, change, weakest chapters with "quiz me" beside each, cards due today.
- **Written answers, PDF, quiz from own notes** open beside the talk on a computer and over the whole screen on a phone, as before, from words or "/". "+" has only photo, photo from the gallery, PDF, and text from a photo or PDF.
- **Cost:** a quiz in the talk took the AI teacher's credits each time; now no AI and no credits where the bank has the topic (today HSC ICT whole, and a few small sets). One database read an hour for the list, the rest as in practice.
- **Not done:** the two English courses' own question sets aren't in this bank, so "English grammar quiz" still goes to the teacher, with the lesson linked.

## Part 8: saving chats

- **When:** first on the device. To the account once nothing has been said for 12 seconds, when another conversation is opened, or when the page is put away; what didn't get there goes when Disha is opened next. Five questions in a row are one write instead of five.
- **Guest:** in the tab only; signing in takes the conversation along.
- **Temporary chat** (button in the header of an empty conversation, guests too): only in the memory of the page. Not in the browser's storage, not in the account, and the server neither keeps its answer for others nor its words in the count of open questions. Gone when left or reloaded.
- **Text only:** a photo, PDF or sound never goes with it; only "there was a photo".
- **Theirs to handle:** pin, rename, save one as a text file or all in one file, delete one or all (Trash, 30 days). A name of their own stays when the talk goes on, also on another device.
- **Staff** have no page, query or search over conversations. A report carries the question and the answer only, and what came before only with the member's tick.
- **Room:** at most 200 messages in a conversation and 200 conversations a person (the oldest unpinned goes to the Trash). Buttons and signatures of older answers are left out, and Postgres packs the text. Measured on made-up talks: 5 questions 4.9 KB, 20 questions 18 KB, 100 questions 90 KB, before leaving those out (a further 25–30% less). Reckoned: 20 talks of 5 questions is about 100 KB a member, 1 GB for 10,000 such members; the most one person can fill is about 23 MB.
- **Loading:** the list comes without messages, 30 rows shown at a time; one conversation is read when opened; "save all" comes 20 at a time.

## Part 9: learning from talks

- **What is taken** (`lib/help/chat-signals.ts`, by rules in the browser, no AI): the subject, the exam (SSC, HSC, admission, job) and the chapter or subject somebody says they don't get. At most two or three words of ours go out ("sub:ict", "ict/3"), never the question.
- **Where:** the feed's events (`type: "ask"`), checked again on the server against the syllabus and the chapters there are, into `feed_interests`: `t:sub:…`, `t:lvl:…` and `c:<chapter or subject>` for a stuck place. No new table. So the feed, groups, courses and quotes that go by interests gain from it by themselves.
- **Not from one sentence:** a stuck place counts from the second time on, and everything fades by half in 45 days. `studyOf(…).stuck` gives the strongest five: exam lists put that subject higher, Disha's device loads its file, and the first questions offer a quiz on it.
- **Never:** faith, politics, health, mood, family, money troubles, a question for somebody else ("আমার ভাইয়ের জন্য"), a temporary chat, a guest, or anything while `prefs.learn` is off. Words decide this, so a study question that names one of them is left out too; better that than the other way round.
- **How they like the answers** (`lib/help/style.ts`, `prefs.disha`, a guest's in the browser): short or detailed, "তুমি" or "আপনি", a hint first in sums. Chosen in the settings or said in words ("এখন থেকে ছোট করে উত্তর দিও"). "সংক্ষেপে বলো" alone is for that answer only. It shapes what the AI teacher writes; an answer made short or long for one reader isn't kept for everybody, and ready answers stay as they are.
- **To the AI:** besides the question, only the class and that manner. Interests and stuck places never go to it.
- **"What Disha knows about me"** (menu → Settings, `/api/help/me`): manner, class, exam date, weak chapters, stuck places, interests. Each learned thing can be deleted, or all of them; the switch is the feed's own (`prefs.learn`).
- **First questions** say what really waits: "গতকালের আইসিটি পরীক্ষায় ৩টা ভুল, একসাথে দেখি?", a quiz on the chapter they are stuck in, a routine when an exam date is set and there is none. All of them are answered without credits, guarded by `starters.test.ts`.
- **Cost:** no AI, and a few words in the batches the feed sends already. The list is read only when the settings are opened.

## Decisions

**Part 1 and 4a**
- **The steps** are in `lib/help/disha.ts` (`climb`): kept answers, the site and general knowledge (`agent.ts`), our question bank (`bank.ts`), the free AI with our own texts (`study.ts`), the AI teacher for credits. The first step, in the browser, comes with parts 2 and 3; sums, percentages and units belong there too.
- **When is it the same question** (`lib/help/same.ts`, no AI): the words that matter, their endings and spelling evened out, Bangla, English and Banglish, in any order. What is asked (what, why, types, difference …), "not", every number, unit and sign must agree. With two numbers the order of the words counts as well ("bought for 80, sold for 100").
- **Trust in two stages:** a new answer goes only to the very same question. Asked a second time, it goes for a second check by another AI call at half price (Batch, `ai/batch.ts`, `second-check.ts`); after that also to the same question in other words. A sum keeps its rule and is worked out in code for other numbers.
- **A question in the bank** is matched in code, not by likeness in the database: likeness alone once took "HTML table lesson" for a question on headings.
- **Asked first, always:** the button carries the price, a photo stays on the phone until it is pressed, a higher price is asked again. "Don't ask up to 5", and a limit a day and a month: Settings → Usage. Marking written exam answers is outside these limits, so that no exam stays half marked.
- **Wrong answers:** two different people say so, or the check finds it: hidden, and everyone who paid gets the credits back with a notice (`pay-back.ts`).
- **Conversations are signed** (`signSaid`): a follow-up is kept only when Disha really said what stands before it, so nobody can plant an answer for others.
- **Not kept:** about oneself, health, law, feelings, money troubles, hints, tests, marking, code, temporary chats, questions of an exam still to come. Who asked is stored nowhere.
- **Free AI a day (a proposal, not changed):** guest 10, member 20, Pro 60, instead of 15, 40 and 100. Reckoned, not measured: an answer from our own texts is about 4,000 tokens in and 600 out, at most $0.003 with Gemini Flash-Lite, so a member who uses all 20 every day costs at most about $1.7 a month. Admin → Settings → Free AI use.

**Part 2** (how it works: `docs/DISHA_DATA.md`)
- **The database notes changes itself** (triggers), not each action in the code: there are over a hundred places that change content, and a forgotten one would mean an old answer.
- **One row a thing, not one a keyword:** the words, subject and level sit in `topics` with the feed's own keys, so step 11a needs no second table.
- **Known in one to two minutes:** the message waits 30 seconds and up to 30 more for others, so a hundred edits are one run on a database that is awake anyway.
- **Names first, then the words inside:** a card whose title fits beats one that mentions the word somewhere; the long texts are only read when no title fits.
- **"Not here yet"** is said only to a plain question whether we have a course or exam; "I have an exam tomorrow" is not one. It counts as not found, so it joins the gap list.
- **Prices, own results and questions of the bank are never copied:** they are read live, under their own rules.
- **The site's search** (`/search`) still reads the tables itself. It moves to the index in a small change of its own once the index has proved itself live.

**Part 4b** (`lib/help/fill.ts`, Admin → Disha → Knowledge → Filled beforehand)
- **What:** 441 topics of SSC, HSC and job exams in 5 rounds of 5 questions (`fill-plan.ts`, about 11,000), and 5 from each of our public posts and lessons. A quarter of a batch comes from our own texts. Posts that need an expert's eye, religion, law and health are left out.
- **Three models, three steps:** Flash-Lite writes, Gemini 3.8 Flash checks every answer in all its tellings, Gemini 4 Neon checks 20 again. One wrong among the 20 and Neon checks the whole batch. All through Batch, at half the price. No answer reaches a reader before the end.
- **Checked in code too:** finished, sums right, numbers only from the source when there is one.
- **Wrong or doubtful** answers wait for an editor with the reason (Knowledge → Waiting).
- **Our text changed:** its answers are checked again against the new text, and hidden when it no longer supports them.
- **The money:** `disha.fillTo` (only the owner) says how many may be made; it is 0 since 2 January 2027, because the store is filled by hand (`docs/DISHA_FILL.md`). The page shows its real cost and what 3,000 and 15,000 would cost. Reckoned before the first one: $1 to $1.50 a batch.
- **The syllabus on the live site has chapters for ICT only**, so the topics are kept in the code, not in the syllabus tables.
- **To 15,000:** needs more topics or rounds than are listed now.

**Part 5** (`lib/help/intent.ts`, `skills.ts`, `units.ts`)
- **Rules first, then no model of its own for this:** when the rules aren't sure, the model that answers works out what is wanted in the same call. A separate cheap call would cost a little and make every such answer slower.
- **What was understood** stands above the answer ("Understood: ..."), one press changes it and asks again. A choice made by hand holds until it is taken away.
- **A hint stays a hint** until the whole answer is asked for, also when the answer is kept already.
- **Units, land, temperature, age and percentages** are worked out in code on the phone. An exchange rate is never said from memory: the link to Bangladesh Bank instead.
- **A short question back** only when the message fits nothing ("help", "this one"), with two or three buttons.
- **Honest number:** the 70 new messages were written after the rules; 65 were right on the first run, all 70 after the rules were mended. The second number proves little.

**Part 3** (how it works: `docs/DISHA_DATA.md`, "On the CDN")
- **The rules are the same code in both places** (`lib/help/front.ts`, `kept-match.ts`, `local.ts`): the browser answers as the server would, or leaves it to the server. `local.db.test.ts` compares the two over the test messages.
- **What a browser never answers:** one's own results, plan or credits, photos, code, follow-ups it can't place, circulars, anything that needs AI. Those go to the server as before.
- **Which files** is worked out on the device from the class, subjects, weak chapters, running course, coming exam, recent questions and the open page. The server only sees that a public file is fetched, never why.
- **First load:** the worker (about 140 KB gzip) and at most 55 KB of files; the rest when idle, with data saver only what the question needs.
- **Prices and coming exams** are in the list, which is published again when they change; an open browser reads the list at most every five minutes.
- **A corrected answer** opened from its notification is asked from the server (`fresh`), so nobody sees the old one.
- **During an exam** the browser store is closed as well; whether one is running is asked again every five minutes.
- **Measured:** of the 203 test messages a guest's phone answers 60 by itself, all the same as the server's; the server answers 20 more without AI. **Left for part 5:** those 20 still reach the database, mostly searches (quotes, circulars, groups, "is there a post on ..."). So "guests never wake Neon" holds for general knowledge, talk, prices and coming exams, not yet for these.
- **Counts and ratings** go in batches to `/api/help/seen`, wait in the Durable Object and reach the database with the 3-hourly run.

**Part 0**
- The introduction came from the prompt itself ("if asked … say exactly that"), which the model took as something to always say. The prompt now says when not to, and the answer is also cleaned in code (`unsigned` in `lib/ict/tutor-rules.ts`), kept answers too.
- Conversations did not reach the account when they were older than the feature, or when the one try after an answer failed: nothing sent them later. On 29 Dec the live table was empty. Now everything that waits is sent when Disha is opened, and the text under the list tells how many still wait.
- A chapter is named with its subject everywhere the coach and Disha name one ("ইংরেজি ২য় পত্র: Grammar").


## Part 7, the look

Moved before the English modules on Shuvo's word (29 Dec 2026).

- Empty chat: a greeting, the box, at most four things to ask (`disha-start.tsx`). No cards, no price line: the price is asked for on the offer.
- Talk: the reader's words in a light bubble at the right (copy, edit and ask again: `disha-turn.tsx`), Disha's over the whole width without a box. Tables and
  code scroll by themselves; a formula on its own line no longer lands in a code box.
- One row under an answer (`AnswerBar`): copy, read aloud (only where the device has a voice for the language), helpful or not, another way, more (revision,
  report), credits taken. While working by hints the next hint stays a visible button.
- Stop is where Send was; a button leads to the latest answer; what is being written and which chat is open are kept for the tab (`nd.sathi.*`, wiped at sign-out).
- Computers: a taller window with "open full size"; `/messages/disha` has its own list of chats at the left, the talk in the middle, the study tool at the right.
- An answer is still shown whole, after it was checked; words are not streamed, because a wrong fact would be on screen before the check.
- **The page doesn't scroll behind a chat**, on any screen (`lib/browser/scroll-lock.ts`; course Notes are the exception, they are written beside a lesson). On
  phones no layer held the page before: `html` has `overflow-x: clip`, so `overflow: hidden` on body did nothing. Every layer uses the same lock now. Going to
  another page folds open chat windows into their bubbles.

## In the courses

- **The lesson on screen** is known in every built-in course (`place.ts`, `kind: "course"`), not only ICT. HSC ICT keeps its own teacher (code, output);
  the English courses use the ordinary one with the lesson's text in front of it. Whether a Pro lesson's text may be used is asked of the same gate (`kitVerdict`).
- **All lessons are in the index** with their words from the course files, and the labs and the grammar rules as rows of their own (`docs/DISHA_DATA.md`).
- **The marks of a paper, before any AI and without a login** (`lib/help/marks.ts`): "ICT MCQ কয়টা আসে", "English 2nd paper মানবণ্টন", "narration কত নম্বর" (inside its course), in Bangla and English, on the device too. The numbers are the kits' own (`marks.test.ts`).
- **Grammar from our own rules, before any AI** (`lib/help/grammar.ts`): "এই বাক্যটা passive কেন?" gets the rule and its lesson, "আমার narration-টা দেখো" what the rules
  can see in the text. In the reader's browser already, so it costs nothing. The sentence itself is offered after it; nobody is told "all right" by a rule.
  Only in Bangla (the rules are written in Bangla); "passive" counts as grammar only beside a word of grammar or inside an English course.
- **Stuck in a practice set:** "Hint" gives the rule of the next empty place and the word that gives it away, never the answer (`lib/course-kit/hint.ts`, `hint: true` of the sets API, behind the same gate).
- **A kept answer's basis** names the course: `ict:ch3/x`, `eng2:m5/x`. When the lesson changes the answer is checked again.

## The command

দিশাকে নতুন করে গুছিয়ে বিশ্বমানের করতে হবে। ইউজার স্বাভাবিকভাবে লিখবে, দিশা নিজে বুঝে ঠিক কাজটা করবে। পুরো প্রজেক্টের সবকিছু দিশার জানা থাকবে, নতুন কিছু যোগ হলে নিজে থেকেই জেনে যাবে, আর একবার AI দিয়ে যা শিখবে তা পরে আর AI ছাড়াই বলবে।

== চার লক্ষ্য, প্রতিটি সিদ্ধান্তে ==
১. সেরা সেবা: সঠিক, দ্রুত ও কাজের উত্তর।
২. সবচেয়ে কম AI ও ক্রেডিট: ক্রেডিট হবে শেষ উপায়, একই প্রশ্নে দ্বিতীয়বার AI নয়।
৩. সবচেয়ে কম সার্ভার: যা CDN ও ব্রাউজারে হয় তা সার্ভার বা ডাটাবেসে নয়।
৪. সবচেয়ে সমৃদ্ধ দিশা ভাণ্ডার: প্রতিদিন নিজে থেকে বড় ও নির্ভুল হবে।
দ্বন্দ্ব হলে উত্তরের সঠিকতা আগে। খরচ বাঁচাতে ভুল বা দুর্বল উত্তর নয়।

== শুরু ও ক্রম ==
- পুরো কমান্ড docs/DISHA.md-তে রাখো, প্রতিটি পর্বের "Done when" ও অগ্রগতির টেবিলসহ। ROADMAP-এ ধাপ ৮চ (8f): ৮ঘ (বাণী)-র পরে, ৮ঙ (টুলস)-এর আগে। কোনো ধাপ বাদ যাবে না।
- আগে পড়ো lib/help/*, lib/tutor/*, lib/ict/tutor*, lib/credits/*, lib/ai/tasks.ts, lib/ai/free-use.ts, components/help/*। এক দিশা, এক ChatDock: সমান্তরাল চ্যাট নয়।
- শুরুতেই মাপো: কত শতাংশ উত্তর AI ছাড়া যায়, প্রতি প্রশ্নে কত সার্ভার অনুরোধ, ডাটাবেস কোয়েরি ও AI খরচ, কত সময় লাগে। শেষে একই মাপ দিয়ে তুলনা।
- যেখানে নির্দেশ নেই সেখানে নিজে সিদ্ধান্ত নিয়ে কারণসহ DISHA.md-তে লেখো।

== পর্ব ০: এখনই, আলাদা ছোট PR ==
1. উত্তরের শেষে "আমি দিশা, নির্দেশনা AI টিউটর।" আসবে না, পরিচয় জানতে চাইলেই শুধু বলবে।
2. আগের কথোপকথনে "শুধু এই ডিভাইসে" আর নিচের "সব ডিভাইসে পাবেন" পরস্পরবিরোধী। সিঙ্ক কেন হয়নি বের করে ঠিক করো, লেখা আসল অবস্থা বলবে।
3. দুর্বল অধ্যায়ে বিষয়ের নামসহ দেখাও: "ইংরেজি ২য় পত্র: Grammar"।

== পর্ব ১: উত্তরের সিঁড়ি ==
ফ্রি বা প্রিমিয়াম নামে কোনো ট্যাব বা মোড নেই। প্রতিটি প্রশ্নে এই ক্রমে উঠবে, ভালো উত্তর পেলেই থামবে:
১. ব্রাউজারে: নিয়ম, হিসাব, টুল, সাইটের সাহায্য, আর CDN থেকে নামানো ভাণ্ডার। সার্ভারে কোনো অনুরোধ নয়।
২. সার্ভারে, AI ছাড়া: ইউজারের নিজের তথ্য, ভাণ্ডারের গভীর খোঁজ (আগে AI দিয়ে শেখা উত্তরসহ), প্রশ্নব্যাংকের ব্যাখ্যা।
৩. ফ্রি AI: পাওয়া উৎস হাতে দিয়ে সাজানো উত্তর। পড়ার তথ্য শুধু উৎস থেকে, নিজের স্মৃতি থেকে নয়, কারণ ধাপ ৭-এর পরীক্ষায় এই মডেল সাধারণ তথ্যে ভুল করেছে।
৪. ক্রেডিট: ১–৩ সত্যিই না পারলে, বা কাজটাই ভারী হলে (ছবির কঠিন অঙ্ক, লিখিত উত্তর যাচাই)।

- উত্তর যথেষ্ট ভালো কি না তার স্পষ্ট পরীক্ষা থাকবে। কাছাকাছি প্রশ্নের উত্তর ভুল করে বসিয়ে দেবে না, সন্দেহ হলে পরের ধাপে।
- ৪ নম্বরে গেলে: যতটুকু পেয়েছে আগে দেখাবে, নিচে "আরও ভালো করে সমাধান করি? ৪ ক্রেডিট"। চাপলে তবেই কাটবে, আবার লিখতে হবে না।
- প্রথমবার বুঝিয়ে জিজ্ঞেস করবে, সাথে অপশন: "৫ ক্রেডিট পর্যন্ত আর জিজ্ঞেস কোরো না"। সেটিংসে বদলানো যাবে, নিজের দৈনিক ও মাসিক সীমাও দেওয়া যাবে।
- একই প্রশ্ন আবার করলে, ব্যর্থ হলে বা উত্তর আসার আগে থামালে ক্রেডিট কাটবে না।
- সাজেশন, উদ্দেশ্য বোঝা, পেজ খোলা ও শেখায় কখনো ক্রেডিট নয়। যে বোতামে কাটতে পারে তাতে খরচ লেখা থাকবে।
- খরচের ইতিহাস: কোন কাজে কত, এই মাসে কত, বাকি কত।

AI-এর খরচ কমানো:
- ছোট প্রম্পট, শুধু দরকারি উৎস, উত্তরের দৈর্ঘ্যে সীমা। লম্বা চ্যাটের সংক্ষেপ আর শেষ কয়েকটা বার্তা যাবে।
- যে মডেলে কাজ চলে তার চেয়ে দামি মডেল নয়। তাড়াহীন কাজ Batch-এ।
- ফ্রি AI-তে জনপ্রতি দৈনিক সীমা: অতিথি, সদস্য ও প্রো আলাদা, Admin → Settings থেকে বদলানো যায়। খরচ মেপে সংখ্যা প্রস্তাব করো। সীমা শেষ হলে ধাপ ১ ও ২ চলবে, আর কখন আবার পাবে জানাবে।
- সীমা সার্ভারে মানা হবে, একসাথে কয়েকটা অনুরোধেও ফাঁকি দেওয়া যাবে না।

== পর্ব ২: পুরো প্রজেক্ট দিশার সাথে যুক্ত ==
সাইটের কনটেন্ট এখনো পূর্ণ নয়, সময়ের সাথে বাড়বে। তাই একবার ভরা নয়, স্থায়ী ব্যবস্থা চাই: কেউ কিছু প্রকাশ করলেই দিশা জানবে, আলাদা কিছু করতে হবে না।
1. এক জায়গায় সব ধরনের কনটেন্টের তালিকা (registry)। প্রতিটি ধরনের জন্য একটা "সংযোগ" বলে দেবে: কোথা থেকে পড়বে, কী কী নেবে, কে দেখতে পারবে, লিংক কী, কখন আপডেট হবে।
2. শুরুতেই যুক্ত হবে: ব্লগ পোস্ট, পরীক্ষা, প্রশ্নব্যাংক, কোর্স ও পাঠ, HSC ICT, বাণী ও লেখক, টুলস, গ্রুপ ও পাবলিক পোস্ট, ডকুমেন্টস, ডকুমেন্টেশন, সাহায্য কেন্দ্র, সাধারণ জিজ্ঞাসা, সার্কুলার, নোটিশ, জরিপ, প্ল্যান ও দাম, প্রতিষ্ঠান, লিডারবোর্ডের নিয়ম, নীতিমালা। কোড খুঁজে বাদ পড়া যা পাবে সেটাও।
3. প্রকাশ, সম্পাদনা, লুকানো বা মোছার সাথে সাথে নিজে থেকে আপডেট (Queue দিয়ে, কনটেন্টের hash মিলিয়ে, না বদলালে কিছু লেখা নয়)। মোছা বা লুকানো জিনিস দিশার উত্তর ও CDN থেকেও সরবে।
4. রোজ একবার মিলিয়ে দেখা: কিছু বাদ পড়েছে বা পুরোনো রয়ে গেছে কি না, নিজে ঠিক করবে, না পারলে অ্যাডমিনে সতর্কতা।
5. কে কী দেখবে, চার ভাগ: সবার জন্য, সদস্যের জন্য, প্রো বা কেনা কোর্সের জন্য, কখনোই নয়। কখনোই নয়: ব্যক্তিগত মেসেজ, কারও চ্যাট, বন্ধ গ্রুপের লেখা, লাইভ বা আসন্ন পরীক্ষার প্রশ্ন, উত্তরপত্র, অপ্রকাশিত ও অ্যাডমিনের তথ্য। নতুন ধরনে ভাগ বলা না থাকলে সেটা "কখনোই নয়" ধরা হবে।
6. পরীক্ষা থেকে দিশা জানবে নাম, বিষয়, সময়, নিয়ম ও লিংক। উত্তর ও ব্যাখ্যা শুধু যেখানে সাইটের নিয়মে দেখানো যায়।
7. সদস্যদের পোস্ট প্রমাণিত তথ্য নয়: "গ্রুপে একজন লিখেছেন" বলে লিংক দেবে, পড়ার উত্তর হিসেবে নয়।
8. কনটেন্ট না থাকলে সত্যিটা বলবে: "এই কোর্সটা এখনো আসেনি"। কাছাকাছি যা আছে দেখাবে, আর চাহিদাটা ভাণ্ডারের ফাঁকের তালিকায় যাবে।
9. ধাপ ১১ক-এর কীওয়ার্ড টেবিল এখানেই, এই একই registry দিয়ে বানাও। সার্চ, পার্সোনালাইজেশন ও দিশা একই তথ্য ব্যবহার করবে, তিনবার বানাবে না। ১১ক-তে শুধু বাকি অংশ থাকবে।

ডকুমেন্টেশন, নতুন ফাইল docs/DISHA_DATA.md:
- ডাটা কীভাবে আসে, কোথায় জমে, কীভাবে CDN-এ যায়, AI-এর উত্তর কীভাবে ভাণ্ডারে ঢোকে, ছবিসহ সহজ ব্যাখ্যা।
- সব সংযোগের টেবিল: ধরন, উৎস, কে দেখবে, কখন আপডেট, কোন ফাইলে কোড।
- "নতুন ধরনের কনটেন্ট যোগ করার নিয়ম": ধাপে ধাপে চেকলিস্ট ও একটা পূর্ণ উদাহরণ।
- আটকে গেলে কী দেখতে হবে, আবার কীভাবে পুরোটা চালাতে হবে।
- শুরুতে আমার জন্য এক পাতা সহজ বাংলা, বাকিটা ইংরেজিতে।
- CLAUDE.md-তে স্থায়ী নিয়ম: নতুন কোনো কনটেন্ট বা সেকশন দিশার সংযোগ ও এই ডকের সারি ছাড়া শেষ ধরা হবে না। একটা টেস্ট registry-র সাথে ডাটাবেসের কনটেন্ট টেবিল মেলাবে, বাদ পড়লে CI ব্যর্থ হবে।
- অ্যাডমিনে "দিশা কী জানে" পাতা: প্রতিটি ধরনের কতটা আছে, কতটা দিশার জানা, শেষ আপডেট, সমস্যা, আর "আবার মেলাও" বোতাম।

== পর্ব ৩: CDN আগে, আর ব্যক্তি অনুযায়ী ==
1. পাবলিক ভাণ্ডার ছোট ছোট স্থির ফাইলে: ভাষা, ক্লাস, বিষয় ও অধ্যায় ধরে ভাগ, সংস্করণসহ নামে, CDN-এ দীর্ঘ ক্যাশ। বদলালে শুধু সেই ভাগের নতুন ফাইল।
2. কার ফোনে কোন ভাগ নামবে তা ব্যক্তিগত। ফাইলগুলো সবার জন্য একই থাকবে (নইলে CDN-এর লাভ নেই), কিন্তু বাছাই ও ক্রম আলাদা:
   - ক্লাস, গ্রুপ ও নেওয়া বিষয় আগে। একজন SSC মানবিকের ছাত্রের ফোনে HSC পদার্থ নামবে না।
   - তারপর দুর্বল অধ্যায়, চলমান কোর্স, সামনের পরীক্ষা, সাম্প্রতিক আগ্রহ, খোলা পেজ।
   - অতিথির ক্ষেত্রে ব্রাউজারের ইতিহাস ও খোলা পেজ দেখে।
   - ক্লাস বা আগ্রহ বদলালে নতুন ভাগ নামবে, অব্যবহৃত পুরোনো ভাগ মুছে যাবে।
3. একই ভাগ থেকেও দেখানো আলাদা: স্তর অনুযায়ী সহজ বা বিস্তারিত রূপ, নিজের বিষয়ের উদাহরণ, সাজেশনের ক্রম। এগুলো ব্রাউজারেই ঠিক হবে।
4. ব্যক্তিগত তথ্য (ফলাফল, দুর্বলতা, প্ল্যান) কখনো CDN-এ নয়: একটা ছোট ব্যক্তিগত অনুরোধে, শুধু সেই ইউজারের জন্য, না বদলালে আবার নয়। লগআউট করলে ডিভাইস থেকে মুছবে। CDN ফাইলের নামে বা ঠিকানায়ও কারও পরিচয় থাকবে না।
5. প্রো ও কেনা কোর্সের লেখা CDN-এর পাবলিক ফাইলে নয়, অনুমতি যাচাই করে সার্ভার থেকে।
6. দিশা খোলার পর নামবে, প্রথমবার ২০০ KB-র মধ্যে, বাকিটা অবসরে। ডাটা সেভার চালু থাকলে শুধু দরকারিটুকু। অফলাইনেও চলবে।
7. খোঁজা ব্রাউজারে, Web Worker-এ, বানান ভুল ও বাংলিশ বুঝে।
8. গোনা, রেটিং ও শেখার সংকেত ব্যাচে যাবে। অতিথির সাধারণ প্রশ্নে Neon জাগবে না।
9. চলমান পরীক্ষায় ব্রাউজারের ভাণ্ডারও বন্ধ। বিপদের কথা চেনার নিয়ম ব্রাউজারেও থাকবে, নেট না থাকলেও যত্নের উত্তর আসবে।

== পর্ব ৪: ভাণ্ডার সমৃদ্ধ করা ==
ক. একবার AI, পরে চিরকাল ফ্রি (সবচেয়ে জরুরি নিয়ম):
ফ্রি AI বা ক্রেডিট, যেভাবেই AI কোনো উত্তর দিক, সেটা নিজে থেকে ভাণ্ডারে জমা হবে। পরে যে-কেউ একই প্রশ্ন করলে ভাণ্ডার থেকেই উত্তর যাবে: তার ক্রেডিট কাটবে না, প্রজেক্টেরও কোনো AI টোকেন খরচ হবে না।
1. এখনকার rememberAnswer বাড়াও। এটা সংখ্যা থাকা, আগের কথার সূত্র ধরে করা ও ছবির প্রশ্ন বাদ দেয়। এখন এগুলোও জমবে:
   - আগের কথার সূত্রে করা প্রশ্ন ("এটা কেন হয়?") আগে পূর্ণ প্রশ্নে বদলে নিয়ে, AI উত্তরের সাথেই, আলাদা কল ছাড়া।
   - ছবির প্রশ্নের লেখাটুকু ও উত্তর জমবে, ছবি নয়।
   - "আরও সহজ করে", "৫টি পয়েন্টে", "উদাহরণ দাও": একই প্রশ্নের আলাদা রূপ হিসেবে।
2. একই প্রশ্ন চেনা: বানান, শব্দের ক্রম, বাংলা, ইংরেজি বা বাংলিশ আলাদা হলেও। অঙ্কে সংখ্যা, একক ও শর্ত হুবহু এক হলে তবেই একই। সংখ্যা আলাদা হলে পুরোনো উত্তর বসাবে না, সম্ভব হলে জমা নিয়ম দিয়ে কোডে হিসাব করবে।
3. ভুল উত্তর যেন হাজার জনের কাছে না যায়, দুই স্তর:
   - জমার আগে AI ছাড়া যাচাই: উত্তর অসম্পূর্ণ নয়, উৎসের সাথে মেলে, অঙ্ক কোডে মেলে। পাস করলে হুবহু একই প্রশ্নে সাথে সাথে ব্যবহার করা যাবে।
   - প্রশ্নটা দ্বিতীয়বার এলে একবার দ্বিতীয় যাচাই (Batch-এ)। পাস করলে পাকা: কাছাকাছি প্রশ্নেও ব্যবহার হবে, CDN-এর ভাগেও যাবে। একবারই আসা প্রশ্নে এই বাড়তি খরচ নয়।
4. যা জমবে না: ব্যক্তিগত প্রশ্ন ("আমার ফলাফল কেমন"), কারও লেখা যাচাইয়ের ফল, নাম বা ফোনের মতো তথ্য, স্বাস্থ্য, আইনি বা মনের কথা, অস্থায়ী চ্যাট, চলমান পরীক্ষার প্রশ্ন। প্রশ্নে ব্যক্তিগত অংশ থাকলে সেটা বাদ দিয়ে সাধারণ অংশ জমা যাবে। কে জিজ্ঞেস করেছিল তা থাকবে না।
5. প্রো বা কেনা কোর্সের লেখা থেকে তৈরি উত্তর শুধু যাদের সেই অনুমতি আছে তারা পাবে।
6. বদলে যায় এমন উত্তরে (দাম, তারিখ, নিয়ম) মেয়াদ থাকবে। মূল কনটেন্ট বদলালে তার থেকে তৈরি উত্তর আবার যাচাইয়ে যাবে।
7. একই মুহূর্তে অনেকে একই নতুন প্রশ্ন করলে যতটা সম্ভব একবারই AI কল হবে।
8. জমা উত্তর কাজে না লাগলে ইউজার "আরেকভাবে বুঝিয়ে দাও" চাইতে পারবে। তাতে AI লাগলে আগে জিজ্ঞেস করবে, আর নতুন রূপটাও জমবে।
9. দুজন আলাদা মানুষ ভুল বললে আবার যাচাই পর্যন্ত লুকানো। ভুল প্রমাণ হলে যাদের ক্রেডিট কেটেছিল ফেরত পাবে।
10. অ্যাডমিনে: এই মাসে কত প্রশ্ন জমা উত্তর থেকে গেছে, তাতে কত AI খরচ বেঁচেছে, আর কোন উত্তর সবচেয়ে বেশি কাজে লাগছে।

খ. আগে থেকে ভরা:
1. পর্ব ২-এর কনটেন্ট থেকে প্রশ্ন-উত্তর নিজে থেকে তৈরি, মূল লেখা বদলালে উত্তরও বদলাবে।
2. সিলেবাস ধরে: SSC, HSC, ভর্তি ও চাকরির প্রতিটি অধ্যায়ের সংজ্ঞা, সূত্র, পার্থক্য, উদাহরণ, সাধারণ ভুল ও বেশি আসা প্রশ্ন। কোন অধ্যায় কতটা ভরা তার মানচিত্র অ্যাডমিনে। আমাদের কোর্স বা পোস্ট এলে সেই অধ্যায়ে সেটাই প্রধান উৎস হবে।
3. আসল চাহিদা আগে: মানুষ যা জিজ্ঞেস করে অথচ নেই, আর যাতে বেশি ক্রেডিট লাগে, তার সাপ্তাহিক তালিকা, একই প্রশ্ন জড়ো করে। এটা থেকেই আমি বুঝব পরের পোস্ট বা কোর্স কী নিয়ে দরকার।
4. প্রতিটি উত্তরের সাথে জিজ্ঞেস করার নানা ধরন (বাংলা, ইংরেজি, বাংলিশ) এবং তিন রূপ: ছোট, সহজ, বিস্তারিত।
5. যাচাই: প্রতিটিতে উৎস, তারিখ ও অবস্থা। উৎসের সাথে মেলানো, আলাদা দ্বিতীয় যাচাই, অঙ্ক কোড দিয়ে। সন্দেহ হলে সম্পাদকের তালিকায়।
6. নিজেদের ভাষায় লেখা, কোনো বই বা সাইট থেকে কপি নয়।
7. লক্ষ্য: প্রথমে ৩,০০০, তারপর ১৫,০০০+ যাচাই করা উত্তর, ২০০টা করে, Gemini Batch-এ। প্রতি ব্যাচের ২০টা আবার মেলাও, একটাও ভুল পেলে পুরো ব্যাচ আবার দেখো। প্রথম ব্যাচের আসল খরচ দেখে মোট হিসাব আমাকে দাও, আমি হ্যাঁ বললে বাকিগুলো।
8. অ্যাডমিনে যোগ, সম্পাদনা, এক করা ও CSV ইমপোর্ট। ধাপ ১১-এর সার্চ এই ভাণ্ডারই ব্যবহার করবে।

== পর্ব ৫: নিজে বুঝে কাজ করা ==
1. "বুঝিয়ে দাও, অঙ্ক সমাধান, শুধু ইঙ্গিত, আমাকে যাচাই করো, উদাহরণ দাও, ভুল খুঁজে দাও, কোড ব্যাখ্যা, ধাপে ধাপে, লেখা ঠিক করো": এই মেনু ও শুরুর কার্ড উঠে যাবে, কাজগুলো থাকবে। দিশা লেখা, ছবি, কোড, ফাইল, খোলা পেজ ও আগের কথা থেকে বুঝবে।
2. আগে ব্রাউজারে নিয়ম দিয়ে, না পারলে সার্ভারে সস্তা মডেল।
3. যা বুঝেছে তা উত্তরের ওপরে ছোট করে দেখাবে, এক চাপে বদলানো যাবে।
4. নিশ্চিত না হলে সবচেয়ে সম্ভাব্যটা করবে। শুধু দামি বা একেবারে অস্পষ্ট হলে একটা ছোট প্রশ্ন, ২–৩টা বোতামসহ।
5. ছবি বা PDF দিলে মানানসই ২–৪টা কাজ লেখার ঘরের ওপরে।
6. "/"-এ সব কাজের খোঁজা যায় এমন তালিকা। "শুধু ইঙ্গিত" চাইলে উত্তর বলে দেবে না, জমা উত্তর থাকলেও।

== পর্ব ৬: টুল নয়, দিশার দক্ষতা ==
লিখিত উত্তর যাচাই, PDF সহকারী, নোট থেকে কুইজ, পারফরম্যান্স কোচ ও পড়ার রুটিন আলাদা বোতাম নয়, কথা থেকেই চালু হবে: "আমার উত্তরটা দেখে দাও", "৩ মাসে HSC-র রুটিন বানাও"।
1. এখানেও সিঁড়ি: কুইজ আগে প্রশ্নব্যাংক থেকে, রুটিন ও দুর্বলতার বিশ্লেষণ হিসাব করে, PDF ও ছবির লেখা ডিভাইসেই পড়া। AI শুধু বাকি অংশে।
2. ফল চ্যাটের ভেতরেই কাজ করবে। বড় ফল কম্পিউটারে পাশের প্যানেলে, মোবাইলে পূর্ণ পর্দায়।
3. কিছু সেভ বা বদলানোর আগে দেখিয়ে অনুমতি নেবে।
4. এক কাজ থেকে আরেক কাজ: ভুল উত্তর → ওই অধ্যায়ের কুইজ → রিভিশন কার্ড।
5. "+" মেনুতে শুধু ছবি তোলা, ছবি, PDF ও নোট।
6. প্রম্পট, যাচাই ও মডেল এক জায়গায়, lib/ai/tasks.ts। মডেল দিশা নিজে ঠিক করবে। ধাপ ৯-এর নিজের AI সিঁড়ির শেষে ক্রেডিটের বিকল্প।

== পর্ব ৭: উন্নত UI ==
ChatGPT ও Claude-এর মতো পরিষ্কার ও পরিচিত, কিন্তু আমাদের নিজস্ব ডিজাইন।
1. খালি চ্যাট: ছোট সম্ভাষণ, বড় লেখার ঘর, সর্বোচ্চ ৪টা ব্যক্তিগত সাজেশন। কার্ডের দেয়াল নয়।
2. উত্তর পুরো চওড়ায়, ধূসর বাক্স ছাড়া। ইউজারের কথা ডানে হালকা বাবলে। টেবিল, গণিত ও কোড মোবাইলে সুন্দর। সাইটের কনটেন্ট এলে সুন্দর কার্ড: কোর্স, পরীক্ষা, পোস্ট, বাণী।
3. ভাণ্ডারের উত্তর সাথে সাথে, বানানো দেরি ছাড়া। AI-এর উত্তর লেখা হতে হতে, অংশ ধরে যাচাই করে। ঝুঁকি থাকলে এখনকার নিয়ম রাখো ও জানাও।
4. উত্তরের নিচে: কপি, পড়ে শোনানো, কাজে লেগেছে বা লাগেনি, আরেকভাবে বোঝানো, আরও মেনু, উৎসের লিংক। ক্রেডিট লাগলে ছোট করে পরিমাণ।
5. নিজের বার্তা সম্পাদনা, উত্তর থামানো, নিচে যাওয়ার বোতাম, খসড়া হারাবে না।
6. কম্পিউটারে পূর্ণ পাতা (/messages/disha): বামে কথোপকথন (খোঁজা, পিন, নাম বদল), মাঝে চ্যাট, ডানে ফলের প্যানেল। পপ-আপ থেকে এক চাপে একই জায়গায়।
7. মোবাইলে কীবোর্ড খুললেও লেখার ঘর ও শেষ উত্তর দেখা যাবে।

== পর্ব ৮: চ্যাট সেভ ==
1. আগে ডিভাইসে, সদস্যের ক্ষেত্রে থেমে থেমে একসাথে অ্যাকাউন্টে, প্রতি বার্তায় ডাটাবেসে লেখা নয়। অতিথির শুধু ব্রাউজারে, লগইন করলে সাথে আসবে।
2. শুধু লেখা থাকবে। ছবি, PDF বা অডিও সার্ভারে জমবে না।
3. "অস্থায়ী চ্যাট": সেভ হয় না, এ থেকে কিছু শেখাও হয় না।
4. ইউজার একটা বা সব চ্যাট মুছতে ও নামাতে পারবে। স্টাফ কারও চ্যাট পড়তে পারবে না, ইউজার রিপোর্ট করলে শুধু সেই অংশ।
5. ভাগে ভাগে লোড, পুরোনো চ্যাট সংকুচিত। ডাটাবেসে কত জায়গা লাগবে হিসাব দাও।

== পর্ব ৯: চ্যাট থেকে শেখা ও ব্যক্তিগত দিশা ==
1. চ্যাট সেভ থাকুক বা পরে মুছুক, বার্তার সময়ই ছোট সংকেত: বিষয়, অধ্যায়, ক্লাস, কোথায় আটকাচ্ছে, লক্ষ্য ও পরীক্ষা, কেমন উত্তর পছন্দ। মূল লেখা নয়। ব্রাউজারে নিয়ম দিয়ে, AI ছাড়া, সার্ভারে আবার যাচাই করে।
2. যাবে এখনকার feed_interests ও studyOf-এ, নতুন ভান্ডার নয়। এতে ফিড, পরীক্ষা, কোর্স, গ্রুপ, বাণী, সাজেশন আর পর্ব ৩-এর ভাগ বাছাইও উন্নত হবে। ধাপ ১১খ এটাই ব্যবহার করবে।
3. এক কথায় বড় সিদ্ধান্ত নয়: বারবার এলে ওজন বাড়বে, সময়ের সাথে কমবে। "আমার ভাইয়ের জন্য" ধরনের প্রশ্ন নিজের আগ্রহ নয়।
4. কখনো নেবে না: ধর্ম, রাজনীতি, স্বাস্থ্য, মনের অবস্থা, পরিবার বা টাকার সমস্যা, অন্য মানুষের তথ্য। বিজ্ঞাপনেও নয়।
5. উত্তর ক্লাস, বিষয়, দুর্বলতা, পরীক্ষার তারিখ ও খোলা পেজ অনুযায়ী।
6. সেটিংস: ছোট বা বিস্তারিত, তুমি বা আপনি, আগে ইঙ্গিত না সরাসরি। কথায় বললেও মানবে।
7. "দিশা আমার সম্পর্কে যা জানে": তালিকা, প্রতিটি মোছা যায়, পুরোটা বন্ধ রাখা যায়। prefs.learn মানবে। প্রাইভেসি পলিসিতে সহজ ভাষায় লেখো, সাধারণ প্রশ্নের উত্তর নাম ছাড়া ভাণ্ডারে জমে সেটাও।
8. AI-তে নাম, ফোন, ইমেইল বা আইডি যাবে না।
9. সাজেশন সত্যিই কাজের: "গতকালের গণিতে ৩টা ভুল, একসাথে দেখি?" উত্তর দিতে পারবে না এমন নয়। আগে ক্রেডিট ছাড়া যায় এমনগুলো।

== মানের শর্ত ==
- ২০০টা আসল ধরনের বার্তার টেস্ট সেট (বাংলা, ইংরেজি, বাংলিশ, ভুল বানান, ছবি, কোড, অস্পষ্ট), প্রতিটি কনটেন্টের ধরন নিয়ে অন্তত ৫টা প্রশ্নসহ: অন্তত ৯০%-এ সঠিক কাজ বোঝা।
- শেখার প্রমাণ: ৫০টা নতুন প্রশ্ন একজন করল, AI লাগল। তারপর আরেকজন একই প্রশ্ন অন্যভাবে লিখে করল। দ্বিতীয়জনের ০ ক্রেডিট ও ০ AI টোকেন লাগবে। হুবহু প্রশ্নে সবগুলোতে, ঘুরিয়ে লেখায় পাকা হওয়ার পর অন্তত ৮০%-এ। সংখ্যা আলাদা অঙ্কে পুরোনো উত্তর একবারও আসবে না।
- যুক্ত হওয়ার প্রমাণ: পরীক্ষামূলক পোস্ট, কোর্স, বাণী ও পরীক্ষা প্রকাশ করলে ৫ মিনিটের মধ্যে দিশা জানে, বদলালে নতুনটা বলে, মুছলে আর বলে না।
- ব্যক্তিগত হওয়ার প্রমাণ: SSC বিজ্ঞান, HSC মানবিক, চাকরিপ্রার্থী ও নতুন ইউজারের ফোনে আলাদা ভাগ নামে, একই প্রশ্নে নিজের স্তরের উত্তর আসে। চারজনের ডাউনলোডের তালিকা আমাকে দেখাও।
- লক্ষ্য: অন্তত ৭০% উত্তর AI ছাড়া, ৯০% ক্রেডিট ছাড়া, ভাণ্ডারের উত্তর আধা সেকেন্ডে। মান কমিয়ে নয়। না পৌঁছালে সত্যি সংখ্যাটা জানাও।
- টেস্ট: অনুমতি ছাড়া বা দুবার ক্রেডিট কাটে না, সীমা পেরোয় না, ব্যর্থ হলে ফেরত আসে, অস্থায়ী চ্যাট থেকে শেখে না, ভাণ্ডারে বা পাবলিক ফাইলে গোপন, প্রো বা ব্যক্তিগত কিছু নেই।
- অ্যাডমিনে এক পাতায়: কোন ধাপে কত উত্তর, সার্ভার অনুরোধ, AI খরচ, কত বাঁচল, মাসিক মোট, ভাণ্ডারের আকার ও ফাঁক।
- বিপদে বা মন খারাপে থাকা মানুষের যত্নের উত্তর সবার আগে, সীমা বা ক্রেডিট ছাড়া।
- অ্যাডমিনের আচরণ, নিষিদ্ধ বিষয় ও রিপোর্ট চলবে, ব্রাউজারের উত্তরেও। পুরোনো কথোপকথন হারাবে না।
- 360, 390, 1280px, লাইট ও ডার্ক, বাংলা ও ইংরেজি, কীবোর্ড ও স্ক্রিন রিডার।

== কাজের নিয়ম ==
- প্রতি পর্বে আলাদা PR: টেস্ট, merge, লাইভ চেক, তারপর পরেরটা। ডাটাবেসে শুধু যোগ।
- পর্ব ৪-এর "ক" অংশ পর্ব ১-এর সাথেই চালু করো, যাতে প্রথম দিন থেকেই ভাণ্ডার বাড়ে।
- পর্ব ৪-এর প্রথম ৩,০০০ উত্তর হলে পরের পর্বে যাও, বাকি ব্যাচ অন্য ধাপের ফাঁকে।
- এরপরের সব ধাপে (টুলস, নিজের AI, বাকিগুলো) নতুন কনটেন্ট এলে docs/DISHA_DATA.md-এর চেকলিস্ট মানবে।
- প্রতি পর্ব শেষে DISHA.md ও DISHA_DATA.md আপডেট করে সহজ বাংলায় জানাও কী হলো, কী বাকি, কী যাচাই হয়নি, আর সার্ভার ও AI খরচ কত কমল।
