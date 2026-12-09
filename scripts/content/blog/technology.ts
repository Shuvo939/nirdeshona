import type { BlogPair } from "./types";

export const TECHNOLOGY: BlogPair[] = [
  {
    category: "technology",
    slug: "passwords-and-two-factor",
    bn: {
      title: "পাসওয়ার্ড আর টু-ফ্যাক্টর: অনলাইনে নিরাপদ থাকার প্রথম ধাপ",
      excerpt: "এক পাসওয়ার্ড সব জায়গায়? তাহলে একটি সাইট হ্যাক হলেই সব ঝুঁকিতে। শক্ত পাসওয়ার্ড, পাসওয়ার্ড ম্যানেজার আর টু-ফ্যাক্টর চালুর সহজ নির্দেশনা।",
      body: `ফেসবুক, ইমেইল, ব্যাংক, মোবাইল ব্যাংকিং — সব জায়গায় একই পাসওয়ার্ড অনেকেই ব্যবহার করেন। সমস্যা হলো, কোনো একটি ওয়েবসাইট থেকে তথ্য ফাঁস হলে সেই পাসওয়ার্ড দিয়ে অন্য অ্যাকাউন্টেও ঢোকার চেষ্টা হয়।

## শক্ত পাসওয়ার্ড কেমন

দৈর্ঘ্যই সবচেয়ে গুরুত্বপূর্ণ। জটিল ছোট পাসওয়ার্ডের চেয়ে লম্বা বাক্যাংশ বেশি নিরাপদ এবং মনে রাখাও সহজ:

| দুর্বল | ভালো |
|---|---|
| rahim123 | নিজের বানানো ৪-৫টি শব্দের বাক্যাংশ, মাঝে চিহ্ন ও সংখ্যা |
| জন্মতারিখ, ফোন নম্বর | যা অন্য কেউ আন্দাজ করতে পারবে না |
| সব সাইটে এক | প্রতিটি সাইটে আলাদা |

নিজের নাম, জন্মতারিখ, প্রিয় দলের নাম — এগুলো কখনো নয়।

## পাসওয়ার্ড ম্যানেজার

প্রতিটি সাইটে আলাদা লম্বা পাসওয়ার্ড মনে রাখা অসম্ভব। পাসওয়ার্ড ম্যানেজার এই কাজটা করে — আপনি শুধু একটি শক্ত মূল পাসওয়ার্ড মনে রাখবেন। ফোন ও ব্রাউজারে বিল্ট-ইন পাসওয়ার্ড ম্যানেজারও আছে, যেটা শুরু করার জন্য যথেষ্ট।

## টু-ফ্যাক্টর অথেনটিকেশন (2FA)

পাসওয়ার্ডের পাশাপাশি দ্বিতীয় একটি প্রমাণ — সাধারণত ফোনে আসা কোড বা অথেনটিকেটর অ্যাপের কোড। পাসওয়ার্ড কেউ জেনে গেলেও সেই কোড ছাড়া ঢুকতে পারবে না।

চালু করুন অন্তত এগুলোতে:

1. প্রধান ইমেইল (কারণ সব অ্যাকাউন্টের পাসওয়ার্ড রিসেট এখানেই আসে)
2. ফেসবুক ও হোয়াটসঅ্যাপ (হোয়াটসঅ্যাপে “Two-step verification”)
3. যেকোনো আর্থিক অ্যাপ

এসএমএস কোডের চেয়ে অথেনটিকেটর অ্যাপ বেশি নিরাপদ।

## ব্যাকআপ কোড

টু-ফ্যাক্টর চালুর সময় যে ব্যাকআপ কোড দেওয়া হয়, সেগুলো লিখে নিরাপদ জায়গায় রাখুন। ফোন হারালে এগুলোই অ্যাকাউন্টে ফেরার পথ।

## সোনালি নিয়ম

**কোনো কোড, ওটিপি বা পিন কাউকে বলবেন না** — নিজেকে ব্যাংক, কোম্পানি বা পরিচিত বলে দাবি করলেও। আসল প্রতিষ্ঠান কখনো ফোনে আপনার ওটিপি চায় না।

আজই অন্তত প্রধান ইমেইলে টু-ফ্যাক্টর চালু করুন — পাঁচ মিনিটের কাজ।`,
    },
    en: {
      title: "Passwords and two-factor sign-in: the first step to staying safe online",
      excerpt: "One password everywhere? Then one hacked site puts everything at risk. A simple guide to strong passwords, password managers and two-factor sign-in.",
      body: `Facebook, email, banking, mobile money — many people use the same password everywhere. The problem: when one website leaks its data, that password gets tried on other accounts too.

## What a strong password looks like

Length matters most. A long phrase is safer than a short complicated password, and easier to remember:

| Weak | Better |
|---|---|
| rahim123 | A phrase of 4–5 words you made up, with symbols and numbers in between |
| Birthday, phone number | Something nobody else could guess |
| The same on every site | Different on every site |

Never your own name, birthday or favourite team.

## Password managers

Remembering a different long password for every site is impossible. A password manager does it for you — you remember one strong master password. Phones and browsers have built-in password managers, which are enough to start.

## Two-factor authentication (2FA)

A second proof besides the password — usually a code sent to your phone or shown in an authenticator app. Even if someone learns your password, they can't get in without that code.

Turn it on at least for:

1. Your main email (because password resets for every account arrive there)
2. Facebook and WhatsApp (“Two-step verification” in WhatsApp)
3. Any financial app

An authenticator app is safer than SMS codes.

## Backup codes

When you turn on two-factor, write down the backup codes it gives you and keep them somewhere safe. If you lose your phone, they're your way back in.

## The golden rule

**Never tell anyone a code, OTP or PIN** — even if they claim to be a bank, a company or someone you know. Real organisations never ask for your OTP over the phone.

Turn on two-factor for your main email today — it takes five minutes.`,
    },
  },
  {
    category: "technology",
    slug: "spot-online-scams",
    bn: {
      title: "অনলাইন প্রতারণা চেনার উপায়: যে সংকেতগুলো দেখলেই সাবধান হবেন",
      excerpt: "লটারি জেতার বার্তা, “ভুল করে টাকা চলে গেছে” ফোন, সস্তা অফারের পেজ — প্রতারণার সাধারণ কৌশল আর নিজেকে রক্ষার নিয়ম।",
      body: `প্রতারকেরা প্রতিনিয়ত নতুন গল্প বানায়, কিন্তু কৌশলের মূল কাঠামো প্রায় একই থাকে: **তাড়াহুড়া, লোভ বা ভয়** তৈরি করে আপনাকে ভাবার সময় না দেওয়া।

## সাধারণ কয়েকটি ফাঁদ

### “ভুল করে টাকা পাঠিয়েছি”
একটি ভুয়া এসএমএস আসে যেন আপনার অ্যাকাউন্টে টাকা ঢুকেছে, তারপর ফোন: “ভাই, ভুল করে চলে গেছে, ফেরত দেন।” আগে নিজের অ্যাপ খুলে ব্যালান্স দেখুন — বেশির ভাগ সময় কোনো টাকাই আসেনি।

### লটারি বা পুরস্কার
“অভিনন্দন! আপনি পুরস্কার জিতেছেন, পেতে ফি পাঠান।” আপনি যে লটারিতে অংশই নেননি, তাতে জেতা সম্ভব নয়।

### ভুয়া চাকরি
বেশি বেতনের চাকরি, শর্ত শুধু “রেজিস্ট্রেশন” বা “ট্রেনিং” ফি। আসল নিয়োগদাতা চাকরি দেওয়ার জন্য টাকা চায় না।

### সস্তা অফারের পেজ
বাজারদরের চেয়ে অনেক কম দামে ফোন বা পোশাক, আগে পুরো টাকা পাঠাতে হবে। নতুন পেজ, কমেন্ট বন্ধ, রিভিউ নেই — সতর্ক হওয়ার কারণ।

### পরিচিতের অ্যাকাউন্ট থেকে টাকা চাওয়া
বন্ধুর ফেসবুক থেকে মেসেজ: “জরুরি, একটু টাকা পাঠাও।” অ্যাকাউন্টটি হ্যাক হতে পারে। ফোন করে নিশ্চিত হোন।

## সতর্কসংকেত

- “এখনই” না করলে সুযোগ চলে যাবে বা অ্যাকাউন্ট বন্ধ হবে — এমন চাপ
- ওটিপি, পিন বা পাসওয়ার্ড চাওয়া
- অচেনা লিংকে ক্লিক করে “ভেরিফাই” করতে বলা
- বানান ভুল, অদ্ভুত ওয়েবসাইট ঠিকানা

## নিজেকে রক্ষার নিয়ম

1. ওটিপি আর পিন কখনো কাউকে নয়।
2. লিংকে নয়, নিজে অ্যাপ বা ওয়েবসাইট খুলে যাচাই করুন।
3. অনলাইন কেনাকাটায় সম্ভব হলে ক্যাশ অন ডেলিভারি বেছে নিন।
4. সন্দেহ হলে কথা থামিয়ে পরিচিত কারও সঙ্গে আলোচনা করুন।

## প্রতারিত হলে

দেরি না করে সংশ্লিষ্ট মোবাইল ব্যাংকিং বা ব্যাংকের অফিশিয়াল হেল্পলাইনে জানান, পাসওয়ার্ড বদলান, আর নিকটস্থ থানায় অভিযোগ করুন। লেনদেনের স্ক্রিনশট ও নম্বর সংরক্ষণ করুন। লজ্জা পাবেন না — দ্রুত জানালে ক্ষতি কমানোর সম্ভাবনা বাড়ে।

পরিবারের বয়স্ক সদস্যদের সঙ্গে এই লেখাটা শেয়ার করুন — তারাই প্রায়ই প্রতারকদের প্রধান লক্ষ্য।`,
    },
    en: {
      title: "How to spot online scams: the signs that should make you stop",
      excerpt: "Lottery-win messages, “I sent money by mistake” calls, too-cheap offer pages — common scam tricks and the rules that protect you.",
      body: `Scammers keep inventing new stories, but the core of the trick stays the same: create **urgency, greed or fear** so you don't stop to think.

## Some common traps

### “I sent you money by mistake”
A fake SMS makes it look like money arrived in your account, then a call: “Brother, it went to you by mistake, please send it back.” Open your own app and check the balance first — usually no money arrived at all.

### Lotteries and prizes
“Congratulations! You've won a prize — send a fee to claim it.” You can't win a lottery you never entered.

### Fake jobs
A well-paid job whose only condition is a “registration” or “training” fee. Real employers don't charge you to give you a job.

### Too-cheap offer pages
Phones or clothes far below market price, full payment up front. A new page, comments turned off, no reviews — reasons to be careful.

### Money requests from a friend's account
A message from a friend's Facebook: “Urgent, please send some money.” The account may be hacked. Call to confirm.

## Warning signs

- Pressure that the chance will vanish or your account will close unless you act “now”
- Requests for an OTP, PIN or password
- Being asked to click an unknown link to “verify”
- Spelling mistakes, odd website addresses

## Rules to protect yourself

1. Never give anyone an OTP or PIN.
2. Don't use the link — open the app or website yourself to check.
3. When shopping online, choose cash on delivery where possible.
4. If in doubt, end the conversation and talk it over with someone you trust.

## If you've been scammed

Immediately contact the official helpline of your mobile money provider or bank, change your passwords, and file a complaint at the nearest police station. Keep screenshots and numbers from the transaction. Don't be embarrassed — reporting quickly improves the chance of limiting the damage.

Share this with older family members — they are often scammers' main targets.`,
    },
  },
  {
    category: "technology",
    slug: "ai-tools-for-students",
    bn: {
      title: "শিক্ষার্থীদের জন্য এআই টুল: কীভাবে কাজে লাগাবেন, কোথায় থামবেন",
      excerpt: "চ্যাটবট দিয়ে কঠিন বিষয় বোঝা, অনুশীলনের প্রশ্ন বানানো, লেখার মতামত — আর নকল, ভুল তথ্য আর নির্ভরতার ঝুঁকি।",
      body: `এআই চ্যাটবট এখন অনেক শিক্ষার্থীর ফোনেই আছে। সঠিকভাবে ব্যবহার করলে এটা ধৈর্যশীল একজন সহকারী; ভুলভাবে ব্যবহার করলে শেখার সুযোগটাই নষ্ট করে।

## যেসব কাজে সত্যিই সাহায্য করে

### কঠিন বিষয় সহজ করে বোঝা
“নিউটনের তৃতীয় সূত্র এমনভাবে বোঝাও যেন আমি নবম শ্রেণিতে পড়ি, দৈনন্দিন উদাহরণসহ।” না বুঝলে আবার জিজ্ঞেস করুন — বিরক্ত হবে না।

### অনুশীলনের প্রশ্ন
“এই অধ্যায় থেকে আমাকে পাঁচটি প্রশ্ন করো, আমি উত্তর দেওয়ার পর ঠিক-ভুল বলো।” নিজেকে যাচাই করার দারুণ উপায়।

### লেখার মতামত
নিজের লেখা রচনা দিয়ে বলুন: “কোন অংশ অস্পষ্ট, আর যুক্তি কোথায় দুর্বল?” লেখা নিজে লিখুন, মতামত নিন।

### পরিকল্পনা
“পরীক্ষার আর ৩০ দিন বাকি, এই বিষয়গুলো আছে — একটা রিভিশন রুটিন বানাও।”

## যেখানে সাবধান থাকতে হবে

### ভুল তথ্য
এআই আত্মবিশ্বাসের সঙ্গে ভুল তথ্য, ভুল সাল বা কাল্পনিক রেফারেন্স দিতে পারে। গুরুত্বপূর্ণ তথ্য সবসময় পাঠ্যবই বা নির্ভরযোগ্য উৎসে মিলিয়ে নিন।

### নকল
অ্যাসাইনমেন্ট পুরোটা এআই দিয়ে লিখিয়ে জমা দেওয়া অনেক প্রতিষ্ঠানে অসদাচরণ। তার চেয়েও বড় ক্ষতি — পরীক্ষার হলে এআই থাকবে না, আর আপনি নিজে শিখলেন না।

### ভাবনা বন্ধ হয়ে যাওয়া
প্রতিটি অঙ্কে সঙ্গে সঙ্গে সমাধান দেখলে সমস্যা সমাধানের দক্ষতা তৈরি হয় না। আগে নিজে অন্তত দশ মিনিট চেষ্টা করুন, আটকে গেলে শুধু **ইঙ্গিত** চান, পুরো উত্তর নয়।

### ব্যক্তিগত তথ্য
নিজের পুরো নাম, ঠিকানা, ফোন নম্বর, পরীক্ষার রোল বা পরিবারের ব্যক্তিগত তথ্য চ্যাটবটে দেবেন না।

## ভালো প্রশ্ন করার কৌশল

| অস্পষ্ট | স্পষ্ট |
|---|---|
| “ফটোসিনথেসিস” | “ফটোসিনথেসিস ধাপে ধাপে ব্যাখ্যা করো, এসএসসির উপযোগী করে, শেষে তিনটি প্রশ্ন দাও” |
| “রচনা লেখো” | “আমার লেখা এই অনুচ্ছেদের যুক্তি কোথায় দুর্বল?” |

নিয়ম একটাই: এআই যেন আপনার **ভাবনাকে সাহায্য করে, প্রতিস্থাপন না করে।**`,
    },
    en: {
      title: "AI tools for students: how to use them, and where to stop",
      excerpt: "Using chatbots to understand hard topics, make practice questions and get feedback on writing — and the risks of copying, wrong facts and over-reliance.",
      body: `AI chatbots are now on many students' phones. Used well, one is a patient assistant; used badly, it wastes the chance to learn.

## Where they really help

### Understanding hard topics
“Explain Newton's third law as if I'm in class nine, with everyday examples.” If it's still unclear, ask again — it won't get annoyed.

### Practice questions
“Ask me five questions from this chapter and tell me if my answers are right.” A great way to test yourself.

### Feedback on writing
Paste your own essay and ask: “Which parts are unclear, and where is the argument weak?” Write it yourself; get feedback.

### Planning
“My exam is in 30 days and these are the subjects — make me a revision routine.”

## Where to be careful

### Wrong information
AI can confidently give wrong facts, wrong dates or invented references. Always check important information against your textbook or a reliable source.

### Copying
Having AI write a whole assignment and submitting it is misconduct at many institutions. Even worse — there's no AI in the exam hall, and you didn't learn it.

### Thinking switched off
If you look at the solution to every problem straight away, you never build problem-solving skill. Try on your own for at least ten minutes first; if you're stuck, ask only for a **hint**, not the full answer.

### Personal information
Don't give a chatbot your full name, address, phone number, exam roll or your family's private details.

## How to ask good questions

| Vague | Clear |
|---|---|
| “Photosynthesis” | “Explain photosynthesis step by step at SSC level, then give me three questions” |
| “Write an essay” | “Where is the argument weak in this paragraph I wrote?” |

One rule: AI should **help your thinking, not replace it.**`,
    },
  },
  {
    category: "technology",
    slug: "git-basics-for-beginners",
    bn: {
      title: "গিট শুরু: নতুনদের জন্য দরকারি ১০টি কমান্ড",
      excerpt: "কোডের প্রতিটি পরিবর্তনের ইতিহাস রাখা, ভুল হলে আগের অবস্থায় ফেরা আর অন্যের সঙ্গে কাজ করা — গিটের মূল ধারণা আর প্রথম কমান্ডগুলো।",
      body: `প্রজেক্ট ফোল্ডারে \`final.zip\`, \`final-2.zip\`, \`final-real.zip\` — গিট না জানলে প্রায় সবারই এমন হয়। গিট হলো এমন একটি টুল যা কোডের প্রতিটি পরিবর্তনের ইতিহাস রাখে, আর দলের সবাইকে একসঙ্গে কাজ করতে দেয়।

## তিনটি মূল ধারণা

- **রিপোজিটরি (repo):** প্রজেক্টের ফোল্ডার, যার পুরো ইতিহাস গিট রাখছে।
- **কমিট (commit):** একটি নির্দিষ্ট সময়ের “স্ন্যাপশট”, সঙ্গে একটি বার্তা — কী বদলালেন।
- **ব্রাঞ্চ (branch):** মূল কোড না ছুঁয়ে আলাদা লাইনে কাজ করার জায়গা।

## প্রথম ১০টি কমান্ড

| কমান্ড | কাজ |
|---|---|
| \`git init\` | ফোল্ডারে নতুন রিপোজিটরি শুরু |
| \`git status\` | কোন ফাইল বদলেছে দেখা |
| \`git add ফাইল\` | পরিবর্তন কমিটের জন্য প্রস্তুত করা |
| \`git commit -m "বার্তা"\` | স্ন্যাপশট সংরক্ষণ |
| \`git log --oneline\` | কমিটের ইতিহাস |
| \`git diff\` | ঠিক কী বদলেছে |
| \`git branch নাম\` | নতুন ব্রাঞ্চ |
| \`git switch নাম\` | ব্রাঞ্চ বদলানো |
| \`git merge নাম\` | ব্রাঞ্চের কাজ মূল লাইনে আনা |
| \`git clone লিংক\` | অনলাইন রিপোজিটরি নামানো |

## একটি সাধারণ দিনের কাজ

1. \`git switch -c new-feature\` — নতুন কাজের জন্য ব্রাঞ্চ
2. কোড লিখুন
3. \`git status\` দিয়ে দেখুন কী বদলেছে
4. \`git add .\` তারপর \`git commit -m "Add login form"\`
5. কাজ শেষে মূল ব্রাঞ্চে মার্জ, বা অনলাইনে পুশ করে পুল রিকোয়েস্ট

## ভালো কমিট বার্তা

“update”, “fix” নয়। লিখুন কী আর কেন: “Fix total price when cart is empty”। ছয় মাস পর নিজেই ধন্যবাদ দেবেন।

## অনলাইন রিপোজিটরি

গিটহাব বা গিটল্যাবে রিপোজিটরি রাখলে কোডের ব্যাকআপ থাকে, অন্যের সঙ্গে কাজ করা যায়, আর পোর্টফোলিও হিসেবেও দেখানো যায়।

## সাবধানতা

- পাসওয়ার্ড, এপিআই কী বা গোপন তথ্যসহ ফাইল কখনো কমিট করবেন না — \`.gitignore\` ফাইলে সেগুলোর নাম লিখে রাখুন।
- বুঝে না নিয়ে \`--force\` দেওয়া কমান্ড চালাবেন না; এতে অন্যের কাজ মুছে যেতে পারে।

ছোট একটি প্রজেক্টে এক সপ্তাহ প্রতিদিন কমিট করে দেখুন — গিট তখন আর ভয়ের কিছু মনে হবে না।`,
    },
    en: {
      title: "Getting started with Git: 10 commands every beginner needs",
      excerpt: "Keeping a history of every change, going back when something breaks and working with others — Git's core ideas and your first commands.",
      body: `\`final.zip\`, \`final-2.zip\`, \`final-real.zip\` in a project folder — almost everyone ends up there without Git. Git is a tool that keeps the history of every change to your code and lets a whole team work together.

## Three core ideas

- **Repository (repo):** the project folder whose full history Git keeps.
- **Commit:** a “snapshot” at a point in time, with a message saying what changed.
- **Branch:** a separate line of work that doesn't touch the main code.

## Your first 10 commands

| Command | Does |
|---|---|
| \`git init\` | Start a new repository in a folder |
| \`git status\` | See which files changed |
| \`git add file\` | Stage a change for the next commit |
| \`git commit -m "message"\` | Save a snapshot |
| \`git log --oneline\` | Commit history |
| \`git diff\` | Exactly what changed |
| \`git branch name\` | Create a branch |
| \`git switch name\` | Change branch |
| \`git merge name\` | Bring a branch's work into the current line |
| \`git clone link\` | Download an online repository |

## An ordinary day's work

1. \`git switch -c new-feature\` — a branch for the new work
2. Write code
3. \`git status\` to see what changed
4. \`git add .\` then \`git commit -m "Add login form"\`
5. When done, merge into the main branch, or push online and open a pull request

## Good commit messages

Not “update” or “fix”. Write what and why: “Fix total price when cart is empty”. Six months later you'll thank yourself.

## Online repositories

Keeping a repository on GitHub or GitLab backs up your code, lets you work with others and doubles as a portfolio.

## Be careful

- Never commit files containing passwords, API keys or secrets — list them in a \`.gitignore\` file.
- Don't run commands with \`--force\` unless you understand them; they can wipe out other people's work.

Commit every day for a week on a small project — Git will stop feeling scary.`,
    },
  },
  {
    category: "technology",
    slug: "phone-battery-myths-and-facts",
    bn: {
      title: "ফোনের ব্যাটারি: কোনটা সত্যি, কোনটা মিথ",
      excerpt: "সারা রাত চার্জে রাখা, শূন্যে নামিয়ে চার্জ দেওয়া, অ্যাপ বন্ধ করা — ব্যাটারি নিয়ে প্রচলিত ধারণাগুলোর আসল ব্যাখ্যা।",
      body: `ফোনের ব্যাটারি নিয়ে উপদেশের শেষ নেই, আর তার অনেকগুলোই পুরোনো ব্যাটারির যুগের। এখনকার ফোনে প্রায় সবই লিথিয়াম-আয়ন ব্যাটারি, যার নিয়ম আলাদা।

## মিথ: শূন্যে নামিয়ে তারপর চার্জ দিতে হবে

**আসলে উল্টো।** লিথিয়াম-আয়ন ব্যাটারি বারবার পুরো খালি হলে বেশি ক্ষয় হয়। মাঝামাঝি — মোটামুটি ২০% থেকে ৮০% — রাখলে দীর্ঘদিন ভালো থাকে। মাঝে মাঝে ১০০% বা কম চার্জ হলে কোনো সমস্যা নেই।

## মিথ: সারা রাত চার্জে রাখলে ব্যাটারি নষ্ট

এখনকার ফোন ১০০% হলে চার্জ নেওয়া থামায়। তবে সারা রাত পুরো চার্জে থাকা আর গরম হওয়া দীর্ঘমেয়াদে কিছুটা ক্ষয় বাড়ায়। অনেক ফোনে “অপটিমাইজড চার্জিং” বা “৮০% এ থামানো” অপশন আছে — চালু রাখুন।

## সত্যি: গরম ব্যাটারির সবচেয়ে বড় শত্রু

- রোদে বা গাড়ির ড্যাশবোর্ডে ফোন রাখবেন না।
- চার্জের সময় ভারী গেম খেলা বা বালিশের নিচে রাখা — দুটোতেই তাপ বাড়ে।
- চার্জের সময় খুব গরম হলে মোটা কভার খুলে রাখুন।

## মিথ: ব্যাকগ্রাউন্ডের সব অ্যাপ বারবার বন্ধ করলে চার্জ বাঁচে

আধুনিক ফোন ব্যাকগ্রাউন্ডের অ্যাপ নিজেই সামলায়। বারবার বন্ধ করে আবার খুললে বরং বেশি শক্তি খরচ হয়। বরং সেটিংসে **ব্যাটারি ব্যবহারের তালিকা** দেখুন — কোনো অ্যাপ অস্বাভাবিক বেশি খরচ করলে সেটার ব্যবস্থা নিন।

## সত্যি: সস্তা নকল চার্জার ঝুঁকিপূর্ণ

মানহীন চার্জার ও তার ভোল্টেজ ঠিক রাখতে পারে না — ব্যাটারির ক্ষতি, এমনকি আগুনের ঝুঁকিও থাকে। ফোন কোম্পানির বা পরিচিত ব্র্যান্ডের চার্জার ব্যবহার করুন।

## চার্জ বেশিক্ষণ রাখার সহজ উপায়

| কী করবেন | কেন |
|---|---|
| স্ক্রিনের উজ্জ্বলতা অটো রাখুন | স্ক্রিনই সবচেয়ে বেশি চার্জ খায় |
| অপ্রয়োজনীয় নোটিফিকেশন বন্ধ | বারবার স্ক্রিন জ্বলা কমে |
| দুর্বল নেটওয়ার্কে ওয়াই-ফাই ব্যবহার | সিগন্যাল খুঁজতে শক্তি খরচ হয় |
| ডার্ক মোড (OLED স্ক্রিনে) | কালো পিক্সেলে শক্তি কম লাগে |

## কখন ব্যাটারি বদলাবেন

ফুল চার্জে আগের তুলনায় অর্ধেক সময়ও না চললে, ফোন হঠাৎ বন্ধ হয়ে গেলে, বা ব্যাটারি ফুলে উঠলে — অনুমোদিত সার্ভিস সেন্টারে দেখান। **ফুলে যাওয়া ব্যাটারি** ব্যবহার করবেন না।`,
    },
    en: {
      title: "Phone batteries: what's true and what's myth",
      excerpt: "Charging overnight, running it down to zero, closing apps — the real story behind common beliefs about batteries.",
      body: `There's no end of advice about phone batteries, and much of it dates from older battery types. Today's phones almost all use lithium-ion batteries, which follow different rules.

## Myth: run it down to zero before charging

**The opposite is true.** Lithium-ion batteries wear faster when repeatedly fully drained. Keeping them in the middle — roughly 20% to 80% — makes them last longer. Charging to 100% or running low now and then is no problem.

## Myth: charging overnight ruins the battery

Modern phones stop drawing charge at 100%. But sitting fully charged all night, and getting warm, does add some wear over time. Many phones have an “optimised charging” or “stop at 80%” option — keep it on.

## True: heat is the battery's biggest enemy

- Don't leave your phone in the sun or on a car dashboard.
- Playing heavy games while charging, or charging under a pillow, both raise the temperature.
- If it gets very hot while charging, take off a thick case.

## Myth: closing background apps all the time saves charge

Modern phones manage background apps themselves. Closing and reopening them repeatedly can actually use more power. Instead, check the **battery usage list** in settings — if an app uses an unusual amount, deal with that one.

## True: cheap fake chargers are risky

Poor-quality chargers and cables can't hold a steady voltage — they can damage the battery and even pose a fire risk. Use the manufacturer's charger or a known brand.

## Simple ways to make a charge last

| Do this | Why |
|---|---|
| Keep screen brightness on auto | The screen uses the most power |
| Turn off unnecessary notifications | The screen lights up less often |
| Use Wi-Fi where the signal is weak | Searching for signal uses power |
| Dark mode (on OLED screens) | Black pixels use less power |

## When to replace the battery

If a full charge lasts less than half as long as it used to, the phone shuts down suddenly, or the battery swells — take it to an authorised service centre. Don't use a **swollen battery**.`,
    },
  },
];
