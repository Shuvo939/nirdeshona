-- Starter questions and answers for the community Q&A (by the Nirdeshona team account).
-- Idempotent: skips a question whose title already exists; does nothing when the team account is missing.
WITH team AS (SELECT id FROM users WHERE username = 'nirdeshon' LIMIT 1),
q AS (
  INSERT INTO forum_threads (kind, author_id, title, body, tags, locale, faq, answer_count, score, created_at, last_activity_at)
  SELECT 'question', team.id, 'নির্দেশনায় পরীক্ষা কীভাবে দেব? লগইন ছাড়া কি দেওয়া যায়?', 'নির্দেশনায় নতুন এসেছি। কোন পরীক্ষা ফ্রি, আর ফলাফল কোথায় দেখব?', ARRAY['নির্দেশনা','পরীক্ষা']::text[], 'bn', true, 1, 0, now() - interval '6 hours', now() - interval '6 hours'
  FROM team WHERE NOT EXISTS (SELECT 1 FROM forum_threads WHERE title = 'নির্দেশনায় পরীক্ষা কীভাবে দেব? লগইন ছাড়া কি দেওয়া যায়?')
  RETURNING id, author_id
),
a AS (
  INSERT INTO forum_answers (thread_id, author_id, body, created_at)
  SELECT q.id, q.author_id, 'উপরের মেনু থেকে **পরীক্ষা** খুলুন। সেখানে বিষয় আর ধরন অনুযায়ী সব পরীক্ষা সাজানো আছে।

- অনেক পরীক্ষা লগইন ছাড়াই দেওয়া যায়। তবে ফলাফল সংরক্ষণ, মেধাতালিকা আর পয়েন্টের জন্য একটি ফ্রি অ্যাকাউন্ট খুলে নিন।
- সময় গোনে সার্ভার, তাই পেজ রিফ্রেশ করলেও সময় ঠিক থাকে।
- MCQ-এর ফল সাথে সাথে আসে। লিখিত উত্তর মূল্যায়ন হয়ে ফল এলে নোটিফিকেশন পাবেন।
- সব ফলাফল পাবেন **ড্যাশবোর্ড → ফলাফল**-এ।

নিজে বিষয়, অধ্যায় আর সময় বেছে **নিজের কুইজ**ও বানাতে পারেন — ফ্রি প্ল্যানে দিনে ৩০টি।', now() - interval '6 hours' + interval '5 minutes' FROM q
  RETURNING id, thread_id
)
UPDATE forum_threads SET accepted_answer_id = a.id FROM a WHERE forum_threads.id = a.thread_id;
--> statement-breakpoint
WITH team AS (SELECT id FROM users WHERE username = 'nirdeshon' LIMIT 1),
q AS (
  INSERT INTO forum_threads (kind, author_id, title, body, tags, locale, faq, answer_count, score, created_at, last_activity_at)
  SELECT 'question', team.id, 'প্রশ্নোত্তরে নাম গোপন রেখে প্রশ্ন করা যায় কি?', 'কিছু প্রশ্ন সবার সামনে নাম দিয়ে করতে সংকোচ লাগে। উপায় আছে?', ARRAY['নির্দেশনা','প্রশ্নোত্তর']::text[], 'bn', true, 1, 0, now() - interval '5 hours', now() - interval '5 hours'
  FROM team WHERE NOT EXISTS (SELECT 1 FROM forum_threads WHERE title = 'প্রশ্নোত্তরে নাম গোপন রেখে প্রশ্ন করা যায় কি?')
  RETURNING id, author_id
),
a AS (
  INSERT INTO forum_answers (thread_id, author_id, body, created_at)
  SELECT q.id, q.author_id, 'হ্যাঁ। প্রশ্ন বা উত্তর লেখার সময় **"নাম গোপন রেখে"** ঘরে টিক দিন। তখন অন্যরা আপনার নাম বা ছবি দেখবেন না, শুধু "নাম গোপন" দেখাবে।

নিয়ম রক্ষার জন্য শুধু মডারেটররা দেখতে পারেন কে লিখেছেন। তাই নাম গোপন থাকলেও কমিউনিটির নিয়ম মেনে চলুন।', now() - interval '5 hours' + interval '5 minutes' FROM q
  RETURNING id, thread_id
)
UPDATE forum_threads SET accepted_answer_id = a.id FROM a WHERE forum_threads.id = a.thread_id;
--> statement-breakpoint
WITH team AS (SELECT id FROM users WHERE username = 'nirdeshon' LIMIT 1),
q AS (
  INSERT INTO forum_threads (kind, author_id, title, body, tags, locale, faq, answer_count, score, created_at, last_activity_at)
  SELECT 'question', team.id, 'সেরা উত্তর কী, আর কে বাছাই করে?', 'কিছু উত্তরের উপরে সবুজ "সেরা উত্তর" লেখা দেখি। এটা কীভাবে হয়?', ARRAY['নির্দেশনা','প্রশ্নোত্তর']::text[], 'bn', true, 1, 0, now() - interval '4 hours', now() - interval '4 hours'
  FROM team WHERE NOT EXISTS (SELECT 1 FROM forum_threads WHERE title = 'সেরা উত্তর কী, আর কে বাছাই করে?')
  RETURNING id, author_id
),
a AS (
  INSERT INTO forum_answers (thread_id, author_id, body, created_at)
  SELECT q.id, q.author_id, 'যিনি প্রশ্ন করেছেন, তিনি যে উত্তরটি সবচেয়ে কাজের মনে করেন সেটিকে **সেরা উত্তর** হিসেবে বাছতে পারেন। সেটি সবার উপরে পিন হয়ে থাকে, আর প্রশ্নটি "সমাধান হয়েছে" দেখায়।

- সেরা উত্তরদাতা পান **+১৫ পয়েন্ট**।
- প্রতিটি উত্তরে পান +৫, আর প্রতিটি আপভোটে +২।
- নিয়মিত ভালো উত্তর দিলে লেভেল বাড়ে, আর "এ মাসের সেরা উত্তরদাতা" তালিকায় নাম আসে।', now() - interval '4 hours' + interval '5 minutes' FROM q
  RETURNING id, thread_id
)
UPDATE forum_threads SET accepted_answer_id = a.id FROM a WHERE forum_threads.id = a.thread_id;
--> statement-breakpoint
WITH team AS (SELECT id FROM users WHERE username = 'nirdeshon' LIMIT 1),
q AS (
  INSERT INTO forum_threads (kind, author_id, title, body, tags, locale, faq, answer_count, score, created_at, last_activity_at)
  SELECT 'question', team.id, 'কোর্স শেষ করে সার্টিফিকেট কীভাবে পাব?', 'নির্দেশনার কোর্সে কি সার্টিফিকেট দেওয়া হয়? চাকরির আবেদনে দেখানো যাবে?', ARRAY['নির্দেশনা','কোর্স','সার্টিফিকেট']::text[], 'bn', true, 1, 0, now() - interval '3 hours', now() - interval '3 hours'
  FROM team WHERE NOT EXISTS (SELECT 1 FROM forum_threads WHERE title = 'কোর্স শেষ করে সার্টিফিকেট কীভাবে পাব?')
  RETURNING id, author_id
),
a AS (
  INSERT INTO forum_answers (thread_id, author_id, body, created_at)
  SELECT q.id, q.author_id, 'হ্যাঁ। কোনো কোর্সের **সব পাঠ শেষ করলে** (কুইজ থাকলে পাস নম্বরসহ) নিজে থেকেই সার্টিফিকেট তৈরি হয়।

- সার্টিফিকেট ইংরেজিতে, তাই যেকোনো জায়গায় দেখানো যায়।
- প্রতিটিতে একটি যাচাই লিংক আর QR কোড থাকে, যা দিয়ে নিয়োগকর্তা সত্যতা যাচাই করতে পারেন।
- **ড্যাশবোর্ড → সার্টিফিকেট** থেকে ডাউনলোড বা প্রিন্ট করুন, এমনকি LinkedIn-এ যোগ করুন।', now() - interval '3 hours' + interval '5 minutes' FROM q
  RETURNING id, thread_id
)
UPDATE forum_threads SET accepted_answer_id = a.id FROM a WHERE forum_threads.id = a.thread_id;
--> statement-breakpoint
WITH team AS (SELECT id FROM users WHERE username = 'nirdeshon' LIMIT 1),
q AS (
  INSERT INTO forum_threads (kind, author_id, title, body, tags, locale, faq, answer_count, score, created_at, last_activity_at)
  SELECT 'question', team.id, 'পড়ায় মন বসে না — দিনে কীভাবে নিয়মিত পড়ার অভ্যাস করব?', 'এইচএসসি সামনে, কিন্তু ফোনে সময় চলে যায়। একটানা পড়তে পারি না।', ARRAY['পড়াশোনা','অভ্যাস','এইচএসসি']::text[], 'bn', false, 1, 0, now() - interval '2 hours', now() - interval '2 hours'
  FROM team WHERE NOT EXISTS (SELECT 1 FROM forum_threads WHERE title = 'পড়ায় মন বসে না — দিনে কীভাবে নিয়মিত পড়ার অভ্যাস করব?')
  RETURNING id, author_id
),
a AS (
  INSERT INTO forum_answers (thread_id, author_id, body, created_at)
  SELECT q.id, q.author_id, 'ছোট আর নিয়মিত — এটাই মূল কথা।

1. **২৫ মিনিট পড়া, ৫ মিনিট বিরতি** (পোমোডোরো)। চারবার হলে লম্বা বিরতি।
2. পড়ার সময় ফোন **অন্য ঘরে** রাখুন, অথবা Do Not Disturb চালু করুন।
3. প্রতিদিন একই সময়ে, একই জায়গায় শুরু করুন — অভ্যাস তৈরি হয় জায়গা আর সময় থেকে।
4. আগের রাতেই লিখে রাখুন কাল কোন অধ্যায়ের কোন অংশ পড়বেন। "পদার্থবিজ্ঞান পড়ব" নয়, "ভেক্টরের ৫টি অঙ্ক করব"।
5. দিনের শেষে নিজেকে ছোট একটা **কুইজ** দিন — কী মনে আছে দেখলে আত্মবিশ্বাস বাড়ে।

প্রথম সপ্তাহে দিনে ২ ঘণ্টা ঠিকমতো পড়তে পারলেই যথেষ্ট; এরপর ধীরে ধীরে বাড়ান।', now() - interval '2 hours' + interval '5 minutes' FROM q
  RETURNING id, thread_id
)
UPDATE forum_threads SET accepted_answer_id = a.id FROM a WHERE forum_threads.id = a.thread_id;
--> statement-breakpoint
WITH team AS (SELECT id FROM users WHERE username = 'nirdeshon' LIMIT 1),
q AS (
  INSERT INTO forum_threads (kind, author_id, title, body, tags, locale, faq, answer_count, score, created_at, last_activity_at)
  SELECT 'question', team.id, 'বিসিএস প্রিলিমিনারির প্রস্তুতি কোথা থেকে শুরু করব?', 'অনার্স শেষ বর্ষে আছি। বিসিএসের প্রস্তুতি শূন্য থেকে শুরু করতে চাই। কোন বিষয় আগে ধরব?', ARRAY['বিসিএস','চাকরি','প্রস্তুতি']::text[], 'bn', false, 1, 0, now() - interval '1 hours', now() - interval '1 hours'
  FROM team WHERE NOT EXISTS (SELECT 1 FROM forum_threads WHERE title = 'বিসিএস প্রিলিমিনারির প্রস্তুতি কোথা থেকে শুরু করব?')
  RETURNING id, author_id
),
a AS (
  INSERT INTO forum_answers (thread_id, author_id, body, created_at)
  SELECT q.id, q.author_id, 'শুরুতেই সিলেবাস আর গত ১০ বছরের প্রশ্ন হাতে নিন — কোন অংশ থেকে কত নম্বর আসে বুঝলে সময় ভাগ করা সহজ হয়।

**প্রথম ২–৩ মাস ভিত্তি গড়ুন:**
- বাংলা ও ইংরেজি ব্যাকরণ, সাহিত্য
- গণিত ও মানসিক দক্ষতা — প্রতিদিন কিছু অঙ্ক
- বাংলাদেশ ও আন্তর্জাতিক বিষয়াবলি — রোজ পত্রিকা থেকে নোট

**এরপর:**
- বিষয়ভিত্তিক MCQ অনুশীলন, প্রতি সপ্তাহে একটি পূর্ণাঙ্গ মডেল টেস্ট
- ভুল উত্তরগুলো আলাদা খাতায় লিখে রিভিশন

নির্দেশনার **পরীক্ষা** অংশে বিষয়ভিত্তিক অনুশীলন আর **বিসিএস ও চাকরি প্রস্তুতি** গ্রুপে অন্যদের সাথে আলোচনা করতে পারেন।', now() - interval '1 hours' + interval '5 minutes' FROM q
  RETURNING id, thread_id
)
UPDATE forum_threads SET accepted_answer_id = a.id FROM a WHERE forum_threads.id = a.thread_id;
--> statement-breakpoint
-- A data-modifying CTE can't see rows inserted beside it, so mark the team's starter answers as best here.
UPDATE forum_threads t SET accepted_answer_id = a.id
FROM forum_answers a, users u
WHERE a.thread_id = t.id AND u.id = t.author_id AND u.username = 'nirdeshon' AND a.author_id = t.author_id AND t.accepted_answer_id IS NULL;
