import type { Chapter } from "../types";
import { boardCq1 } from "./bank/board-cq/ch1";
import { short1 } from "./bank/ch1";
import { cq1 } from "./bank/cq/ch1";
import { globalVillage, ictConcept } from "./ch1/a-world";
import { gvBusiness, gvCommunication, gvCulture, gvEducation, gvEmployment, gvEntertainment, gvNews, gvOffice, gvResearch, gvResidence, gvTreatment, iot } from "./ch1/b-gv";
import { artificialIntelligence, cryosurgery, defence, ictProduction, robotics, spaceExploration, virtualReality } from "./ch1/c-tech";
import { bioinformatics, biometrics, geneticEngineering, nanotechnology } from "./ch1/d-bio";
import { cyberCrime, ictEconomy, ictEthics, ictSociety } from "./ch1/e-society";
import { eGovernance, identifyTechnology } from "./ch1/f-exam";

export const ch1: Chapter = {
  n: 1,
  slug: "ict-world-bangladesh",
  title: "তথ্য ও যোগাযোগ প্রযুক্তি: বিশ্ব ও বাংলাদেশ প্রেক্ষিত",
  en: "ICT: World & Bangladesh Perspective",
  blurb: "বিশ্বগ্রাম, ভার্চুয়াল রিয়েলিটি, কৃত্রিম বুদ্ধিমত্তা, রোবটিক্স, বায়োমেট্রিক্স, জেনেটিক ইঞ্জিনিয়ারিং, ন্যানোটেকনোলজি আর ICT-এর নৈতিকতা।",
  intro:
    "ICT (Information and Communication Technology) হলো তথ্য সংগ্রহ, সংরক্ষণ, প্রক্রিয়াকরণ ও আদান-প্রদানের প্রযুক্তি। এই অধ্যায়ে দেখব কীভাবে এই প্রযুক্তি পুরো পৃথিবীকে একটি গ্রামের মতো কাছে এনেছে, কোন কোন নতুন প্রযুক্তি আমাদের জীবন বদলে দিচ্ছে, আর এগুলো ব্যবহারে কী কী নৈতিক দায়িত্ব আছে।",
  objectives: [
    "বিশ্বগ্রামের ধারণা ও এর উপাদান ব্যাখ্যা করতে পারবে",
    "শিক্ষা, চিকিৎসা, কর্মসংস্থান, ব্যবসায় ICT-এর প্রভাব বিশ্লেষণ করতে পারবে",
    "ভার্চুয়াল রিয়েলিটি, কৃত্রিম বুদ্ধিমত্তা ও রোবটিক্সের ব্যবহার বর্ণনা করতে পারবে",
    "ক্রায়োসার্জারি, বায়োমেট্রিক্স, বায়োইনফরমেটিক্স, জেনেটিক ইঞ্জিনিয়ারিং ও ন্যানোটেকনোলজি ব্যাখ্যা করতে পারবে",
    "সাইবার অপরাধ চিনতে ও ICT ব্যবহারের নৈতিকতা মেনে চলতে পারবে",
  ],
  labs: ["cipher"],
  lessons: [
    ictConcept,
    globalVillage,
    gvCommunication,
    gvEmployment,
    gvEducation,
    gvTreatment,
    gvResearch,
    gvOffice,
    gvResidence,
    gvBusiness,
    gvNews,
    gvEntertainment,
    gvCulture,
    iot,
    virtualReality,
    artificialIntelligence,
    robotics,
    cryosurgery,
    spaceExploration,
    ictProduction,
    defence,
    biometrics,
    bioinformatics,
    geneticEngineering,
    nanotechnology,
    ictEthics,
    cyberCrime,
    ictSociety,
    eGovernance,
    ictEconomy,
    identifyTechnology,
  ],
  cq: [...boardCq1, ...cq1],
  short: short1,
};
