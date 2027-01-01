import type { ShortQ } from "../../types";

/*
 * Chapter 6 short questions (জ্ঞানমূলক, অনুধাবনমূলক) with answers. Written for this course in board
 * style — no board or year is claimed. Its creative questions are in content/ict/cq/ch6.txt (→ ./cq/ch6.ts).
 * Every ```sql block in a model answer is run by sql-run.test.ts after that question's `cq6Setup`.
 */
const STUDENT = "CREATE TABLE student (roll INTEGER PRIMARY KEY, name TEXT, dept_id INTEGER REFERENCES department(id), marks INTEGER);";
const DEPT = "CREATE TABLE department (id INTEGER PRIMARY KEY, name TEXT);";
export const cq6Setup: string[] = [
  `${DEPT}${STUDENT}INSERT INTO department VALUES (1,'বিজ্ঞান'),(2,'মানবিক');INSERT INTO student VALUES (101,'রাফি',1,85),(102,'মিতু',1,92),(103,'রহিম',2,67);`,
  "",
  "CREATE TABLE employee (id INTEGER PRIMARY KEY, name TEXT, dept TEXT, salary INTEGER);INSERT INTO employee VALUES (1,'করিম','বিক্রয়',25000),(2,'লিপি','হিসাব',32000),(3,'সুমন','বিক্রয়',18000),(4,'নীলা','উৎপাদন',28000);",
  "",
  "CREATE TABLE patient (id INTEGER PRIMARY KEY, name TEXT, phone TEXT);INSERT INTO patient VALUES (1,'রাফি','01711'),(2,'মিতু','01822');",
  "",
  "",
  "CREATE TABLE product (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price INTEGER, stock INTEGER);INSERT INTO product VALUES (1,'খাতা','স্টেশনারি',60,120),(2,'কলম','স্টেশনারি',10,300),(3,'মাউস','ইলেকট্রনিক্স',450,8),(4,'কিবোর্ড','ইলেকট্রনিক্স',850,0),(5,'ব্যাগ','পোশাক',1200,20);",
  "CREATE TABLE member (id INTEGER PRIMARY KEY, name TEXT, due INTEGER);INSERT INTO member VALUES (1,'রাফি',0),(2,'মিতু',500);CREATE TABLE old_member (id INTEGER PRIMARY KEY, name TEXT);",
  "",
  "",
  "CREATE TABLE book (bid INTEGER PRIMARY KEY, title TEXT, price INTEGER);INSERT INTO book VALUES (1,'নদীর গল্প',320),(2,'গণিতের মজা',250);CREATE TABLE buyer (cid INTEGER PRIMARY KEY, name TEXT, city TEXT);INSERT INTO buyer VALUES (1,'আনিস','রাজশাহী'),(2,'বীথি','খুলনা');CREATE TABLE sale (cid INTEGER, bid INTEGER, qty INTEGER);INSERT INTO sale VALUES (1,1,2),(1,2,1),(2,1,1);",
];

export const short6: ShortQ[] = [
  { level: 1, q: "ডেটাবেজ কী?", a: "পরস্পর সম্পর্কযুক্ত এক বা একাধিক ডেটা টেবিলের সুসংগঠিত সমষ্টি।" },
  { level: 1, q: "রেকর্ড কী?", a: "পরস্পর সম্পর্কযুক্ত কয়েকটি ফিল্ডের মান নিয়ে গঠিত টেবিলের একটি সারি।" },
  { level: 1, q: "RDBMS-এর পূর্ণরূপ কী?", a: "Relational Database Management System।" },
  { level: 1, q: "প্রাইমারি কী কী?", a: "যে ফিল্ডের অনন্য মান দিয়ে টেবিলের প্রতিটি রেকর্ড আলাদাভাবে শনাক্ত করা যায়।" },
  { level: 1, q: "ফরেন কী কী?", a: "এক টেবিলের প্রাইমারি কী অন্য টেবিলে সম্পর্ক তৈরিতে ব্যবহৃত হলে দ্বিতীয় টেবিলের ওই ফিল্ড।" },
  { level: 1, q: "SQL-এর পূর্ণরূপ কী?", a: "Structured Query Language।" },
  { level: 1, q: "ডেটাবেজ রিলেশন কী?", a: "কমন ফিল্ডের মাধ্যমে একাধিক টেবিলের রেকর্ডের মধ্যে তৈরি লজিক্যাল সম্পর্ক।" },
  { level: 1, q: "ইনডেক্সিং কী?", a: "মূল টেবিলের ক্রম না বদলে ফিল্ডের মান সাজিয়ে রেকর্ডের অবস্থানসহ আলাদা সূচি তৈরি করা।" },
  { level: 1, q: "ডেটা এনক্রিপশন কী?", a: "নির্দিষ্ট নিয়ম ও কী দিয়ে মূল ডেটাকে দুর্বোধ্য রূপে পরিবর্তন করা।" },
  { level: 1, q: "কর্পোরেট ডেটাবেজ কী?", a: "বড় প্রতিষ্ঠানের সব বিভাগ ও শাখার ডেটা নিয়ে গঠিত সমন্বিত ডেটাবেজ।" },
  { level: 2, q: "“রোল নম্বর প্রাইমারি কী হতে পারে, নাম পারে না”: ব্যাখ্যা করো।", a: "প্রাইমারি কী-এর মান অনন্য হতে হয় এবং খালি থাকা যায় না। একই নামের একাধিক শিক্ষার্থী থাকতে পারে, কিন্তু একই শ্রেণিতে রোল কারও সঙ্গে মেলে না। তাই রোল দিয়ে একজনকেই চেনা যায়।" },
  { level: 2, q: "RDBMS-এ রিলেশন তৈরির শর্ত কী কী?", a: "দুই টেবিলে অন্তত একটি কমন ফিল্ড থাকতে হবে; তার ডেটা টাইপ, মাপ ও ফরম্যাট একই হতে হবে; এবং অন্তত একটি টেবিলে সেটি প্রাইমারি কী হতে হবে।" },
  { level: 2, q: "SQL-কে non-procedural ভাষা বলা হয় কেন?", a: "SQL-এ কোন ডেটা চাই তা বলা হয়, কীভাবে খুঁজতে হবে তার ধাপ লিখতে হয় না। সেই পথ DBMS নিজে ঠিক করে। C-এর মতো ভাষায় প্রতিটি ধাপ লিখতে হয়।" },
  { level: 2, q: "DDL ও DML-এর পার্থক্য কী?", a: "DDL টেবিলের গঠন তৈরি, বদল বা মোছে (CREATE, ALTER, DROP)। DML টেবিলের ভেতরের ডেটা নিয়ে কাজ করে (INSERT, UPDATE, DELETE, SELECT)।" },
  { level: 2, q: "NULL ও শূন্য (0) এক নয় কেন?", a: "0 একটি নির্দিষ্ট মান, যেমন মজুদ শেষ। NULL মানে মান দেওয়া হয়নি বা জানা নেই। তাই NULL দিয়ে হিসাব করলে ফলও NULL হয়, আর তা খুঁজতে IS NULL লিখতে হয়।" },
  { level: 2, q: "বহু-বহু সম্পর্কে জাংশন টেবিল লাগে কেন?", a: "এক ফিল্ডে একাধিক মান রাখা যায় না, আবার প্রতিটি মানের জন্য কলাম বাড়ানোও সম্ভব নয়। জাংশন টেবিল দুই টেবিলের প্রাইমারি কী জোড়ায় জোড়ায় রেখে সম্পর্কটিকে দুটি এক-বহু সম্পর্কে ভাগ করে।" },
  { level: 2, q: "সর্টিংয়ের চেয়ে ইনডেক্সিং সুবিধাজনক কেন?", a: "ইনডেক্সিংয়ে মূল টেবিলের ক্রম বদলায় না, নতুন রেকর্ড এলে সূচি নিজেই হালনাগাদ হয় এবং একাধিক ফিল্ডে আলাদা ইনডেক্স রাখা যায়। তাই বড় টেবিলে খোঁজা অনেক দ্রুত হয়।" },
  { level: 2, q: "সব ফিল্ডে ইনডেক্স দেওয়া ঠিক নয় কেন?", a: "প্রতিটি ইনডেক্সে বাড়তি মেমোরি লাগে, আর রেকর্ড যোগ বা বদলের সময় সব ইনডেক্সও বদলাতে হয়। এতে ডেটা এন্ট্রি ধীর হয়ে যায়।" },
  { level: 2, q: "সিমেট্রিক এনক্রিপশনের প্রধান সমস্যা কী?", a: "একই গোপন কী প্রেরক ও প্রাপক দুজনের কাছেই থাকতে হয়। কী-টি পৌঁছানোর পথে ধরা পড়লে সব বার্তাই পড়া যায়।" },
  { level: 2, q: "ডেটাবেজে সবাইকে একই অনুমতি দেওয়া হয় না কেন?", a: "ভুলে বা ইচ্ছা করে কেউ গুরুত্বপূর্ণ ডেটা বদলে বা মুছে ফেলতে পারে, গোপন তথ্যও ফাঁস হতে পারে। যার যতটুকু কাজ তাকে ততটুকু অনুমতি দিলে ঝুঁকি কমে এবং কে কী করেছে তা বোঝা যায়।" },
];
