import type { Chapter } from "../types";
import { boardCq6 } from "./bank/board-cq/ch6";
import { short6 } from "./bank/ch6";
import { cq6 } from "./bank/cq/ch6";
import { databaseBasics, dataTypes6, dbmsRdbms, keys, relations } from "./ch6/a-concept";
import { queryTypes, sqlChange, sqlCreate, sqlGroup, sqlJoin, sqlSelect, sqlWhere } from "./ch6/b-sql";
import { dbSecurity, encryption, orgDatabases, sortIndex, sqlPractice } from "./ch6/c-use";
import { databasePractical } from "./ch6/d-practical";

export const ch6: Chapter = {
  n: 6,
  slug: "database-management",
  title: "ডেটাবেজ ম্যানেজমেন্ট সিস্টেম",
  en: "Database Management System",
  blurb: "ডেটা ও তথ্য, DBMS, টেবিল-রেকর্ড-ফিল্ড, কী ও রিলেশন, SQL দিয়ে টেবিল বানানো, ডেটা রাখা ও খোঁজা, সর্টিং-ইনডেক্সিং আর ডেটা এনক্রিপশন।",
  intro:
    "ব্যাংক, হাসপাতাল, পরীক্ষার ফলাফল: সব জায়গায় বিপুল তথ্য গুছিয়ে রাখতে ডেটাবেজ লাগে। এই অধ্যায়ে দেখব তথ্য কীভাবে টেবিলে সাজানো হয়, টেবিলগুলো কীভাবে একে অপরের সঙ্গে সম্পর্কিত থাকে, আর SQL লিখে কীভাবে তথ্য রাখা, বদলানো ও খোঁজা যায়। প্রতিটি SQL তুমি এখানেই একটি আলাদা ডেটাবেজে চালাতে পারবে।",
  objectives: [
    "ডেটা, তথ্য, ডেটাবেজ ও DBMS-এর পার্থক্য করতে পারবে",
    "ফিল্ড, রেকর্ড, টেবিল ও ডেটা টাইপ ব্যাখ্যা করতে পারবে",
    "প্রাইমারি, কম্পোজিট, ফরেন ও ক্যান্ডিডেট কী চিনতে পারবে",
    "এক-এক, এক-বহু ও বহু-বহু সম্পর্ক ব্যাখ্যা করতে পারবে",
    "SQL দিয়ে টেবিল তৈরি, ডেটা সংযোজন, হালনাগাদ, মুছে ফেলা ও খোঁজা করতে পারবে",
    "সর্টিং, ইনডেক্সিং ও ডেটা এনক্রিপশনের ধারণা দিতে পারবে",
  ],
  labs: ["sql", "dbdesign", "cipher"],
  lessons: [databaseBasics, dbmsRdbms, dataTypes6, keys, relations, sqlCreate, sqlChange, sqlSelect, sqlWhere, sqlGroup, sqlJoin, queryTypes, sortIndex, orgDatabases, dbSecurity, encryption, sqlPractice, databasePractical],
  cq: [...boardCq6, ...cq6],
  short: short6,
};
