# Writing answers for Disha's store

Disha is the study helper of nirdeshona.com, a free Bangladeshi learning site. What you write is given **word for word, without AI, to every student who asks that question**. A wrong answer teaches thousands of students something wrong, so leave out whatever you are not certain of. Nobody is counting: 45 right ones beat 50 with one wrong.

## The file

`data/<batch>/write/<writer>-<n>.json`: an array of about 10 answers a file (several files, never one huge one).

```json
{
  "ch": "ssc/physics/02",
  "lang": "bn",
  "q": "সুষম ত্বরণ কাকে বলে?",
  "answer": "40 to 110 words, Markdown. The answer itself in the first sentence, then why, or an example.",
  "short": "One or two sentences that stand alone.",
  "simple": "For a student weak in it: everyday words, one picture or example, up to 80 words.",
  "detail": "Optional, 100 to 200 words. Only when the topic truly needs it (about one in five).",
  "asks": ["4 to 6 other ways to ask exactly the same"],
  "rule": "n1*n2; মিটার; দূরত্ব = বেগ × সময়",
  "calc": [["15*20", 300]],
  "links": [{ "title": "বয়স ও তারিখ", "path": "/tools/calc/age" }]
}
```

- `ch`: a chapter key of `map.ts` (level/book/number, two digits). `npx tsx scripts/disha-fill/map.ts` counts them; read the file for the names.
- `lang`: "bn" nearly always. "en" only where your task says so; then everything in simple English.
- `rule`, `calc`: only for sums. `links`: only pages listed in `data/paths.json`, only when really useful.

## The question

- As a student types it, and able to stand alone: the subject is named so it can't be mistaken ("তড়িৎ কোষ কী?", not "কোষ কী?"; "একটি গাড়ি ..." for a sum, with all its numbers). Never "me", "my", "আমার", "আমি", "আমাদের" in `q` or `asks` (such questions are refused by the code).
- A mix for each subject: what, why, how, difference, example, formula, a worked sum, a common mistake, how to write it in the exam.
- Every question is really another one. Never the same one turned round to make more. Choose what students ask most and boards set most.

## `asks`

Exactly the same question, none broader or narrower; same numbers as `q`. About: 2 or 3 in everyday Bangla (one of them short, one chatty), 1 or 2 Banglish ("susom toron kake bole"), 1 with an ordinary misspelling ("সুসম ত্বরণ কাকে বলে"). Technical words in English letters are fine.

## The answer

- Your own words. Never copy or closely follow a textbook, guide or site. Terms, symbols, definitions and methods as in the present NCTB books (National Curriculum 2012, full syllabus).
- চলিত ভাষা, natural and warm but plain; address the reader as "তুমি" only where needed, on help about the site as "আপনি". No greeting, no praise, no "I", no name or signature, no "as the book says". Grammar terms of English stay English. No em dash (—).
- All tellings agree with one another in every fact, number and unit.
- Exam tips only when real ("একক না লিখলে নম্বর কাটা যায়").
- Never: religion, legal or medical advice, today's politics, office holders, prices, "latest", records that change, opinions on disputed matters (only what the textbook states as settled, neutrally), lines quoted from poems, songs or books still in copyright. Dates, names and numbers only when certain.
- Nothing about Nirdeshona that isn't in the code, docs or help texts you were told to read.

- `short` and `simple` must be as true as `answer`: simple words, but no "all", "only", "always", "never" or "একদম সব" that isn't literally so. Say "সাধারণত", "বেশির ভাগ" where there are exceptions. This was the commonest fault of the first 500.
- An example must really be of the class it stands for; a list that isn't complete says so ("যেমন").
- About the site: find the component, action and rule that decide it, not the docs. Say for whom and where it holds (guest, member, Pro, enrolled; live or practice; phone or computer) and use the words that stand on the button or page (`src/lib/i18n`). Nearly half of the first site answers were wrong in some detail.
- Official facts: every condition of the page, or plainly "আরও শর্ত আছে, পাতায় দেখুন"; whoever reads only the answer must not miss money or a date.

## Markdown and maths

- Maths as `$...$` (KaTeX) with English digits inside: `$v = u + at$`. Bangla inside a formula only in `\text{}`. In JSON a backslash is written twice: `"$\\frac{1}{2}$"`. Plain chemical formulas and units in text may be written as H₂O, m/s², or `মিটার/সেকেন্ড²`.
- Bangla digits in Bangla prose. Lists, a small table (at most 3 columns) or bold for key words where they help; no headings, no HTML.
- A worked sum: what is given, formula, steps, result with unit, in `answer`.
- `rule` lets the same question be worked out with other numbers: `n1`, `n2` ... are the numbers **in the order they stand in `q`** (every number of `q` must be used, each digit group counts, also "১০টি" or a year; powers as in a² or 2^5, and numbers fixed to a Latin letter as in H₂O, log₂ or x1, are part of the question and get no n); only + - * / ^ ( ) sqrt and fixed numbers; then the unit (words only, or empty); then the method in words. It is refused unless it gives the result written in `answer`. Give one whenever the sum allows it, and word `q` so that every number in it is used and the rule holds for any sensible numbers.
- `calc`: every sum behind a worked answer, in plain form, with its result.

## Before you finish

```bash
cd /home/claude/nirdeshona && npx tsx --conditions=react-server --env-file=.env.local scripts/disha-fill/check.ts <batch> <writer>
```

Mend everything it names, until nothing is left. "not reached ... answered by kb/chat/..." means that another part of Disha catches the question first: put it more precisely, or choose another question. "goes to the server" means the code doesn't take it for a plain question: put it another way. Missed wordings of `asks` are only a hint: a misspelt or Banglish one may miss, but most should be reached.
Then read every answer once more as a strict examiner: is each sentence true, is each sum right? Take out what you can't stand behind.
Touch no files but your own. No paid AI or other API, nothing sent anywhere.
