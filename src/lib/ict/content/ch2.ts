import type { Chapter } from "../types";
import { bandwidth, commSystem, dataCommunication, transmissionMethod, transmissionMode } from "./ch2/a-comm";
import { coaxial, media, opticalFiber, radioMicrowave, twistedPair } from "./ch2/b-media";
import { bluetooth, wifi, wimax, wireless } from "./ch2/c-wireless";
import { cloudConcept, cloudServices, networkArea, networkConcept, networkDevices, routerGateway, topology } from "./ch2/d-network";
import { boardCq2 } from "./bank/board-cq/ch2";
import { short2 } from "./bank/ch2";
import { cq2 } from "./bank/cq/ch2";
import { mobileGenerations, networkProblems } from "./ch2/e-exam";
import { mobileSystem, networkKinds } from "./ch2-lessons";

export const ch2: Chapter = {
  n: 2,
  slug: "communication-networking",
  title: "কমিউনিকেশন সিস্টেমস ও নেটওয়ার্কিং",
  en: "Communication Systems & Networking",
  blurb: "ডেটা কমিউনিকেশন, ব্যান্ডউইথ, ট্রান্সমিশন মোড, তার ও তারবিহীন মাধ্যম, মোবাইল প্রজন্ম, নেটওয়ার্ক ডিভাইস, টপোলজি আর ক্লাউড কম্পিউটিং।",
  intro:
    "একটি বার্তা এক যন্ত্র থেকে আরেক যন্ত্রে কীভাবে যায়? কোন তারে কত দ্রুত, কোন নেটওয়ার্কে কতদূর? এই অধ্যায়ে যোগাযোগ ব্যবস্থার গঠন থেকে শুরু করে নেটওয়ার্কের ধরন, ডিভাইস আর টপোলজি — সবকিছু ল্যাবে নিজে নেটওয়ার্ক সাজিয়ে দেখব।",
  objectives: [
    "ডেটা কমিউনিকেশনের উপাদান ও ব্যান্ডউইথ ব্যাখ্যা করতে পারবে",
    "ট্রান্সমিশন পদ্ধতি ও মোডের পার্থক্য করতে পারবে",
    "তার ও তারবিহীন মাধ্যমের তুলনা করতে পারবে",
    "মোবাইল যোগাযোগের প্রজন্মগুলোর বৈশিষ্ট্য বলতে পারবে",
    "নেটওয়ার্কের ধরন, ডিভাইস ও টপোলজি ব্যাখ্যা করতে পারবে",
    "ক্লাউড কম্পিউটিংয়ের ধারণা ও সেবার মডেল বলতে পারবে",
  ],
  labs: ["transfer", "network", "subnet"],
  lessons: [
    commSystem,
    dataCommunication,
    bandwidth,
    transmissionMethod,
    transmissionMode,
    media,
    twistedPair,
    coaxial,
    opticalFiber,
    radioMicrowave,
    wireless,
    bluetooth,
    wifi,
    wimax,
    mobileSystem,
    mobileGenerations,
    networkConcept,
    networkArea,
    networkKinds,
    networkDevices,
    routerGateway,
    topology,
    cloudConcept,
    cloudServices,
    networkProblems,
    {
      slug: "ip-addressing",
      title: "বাড়তি: IP ঠিকানা ও সাবনেট",
      en: "IPv4 address, subnet mask (beyond the syllabus)",
      minutes: 14,
      level: 3,
      extra: true,
      objectives: ["IPv4 ঠিকানার গঠন বলতে পারবে", "সাবনেট মাস্ক দেখে নেটওয়ার্ক ও হোস্ট অংশ আলাদা করতে পারবে"],
      blocks: [
        { t: "note", md: "এই অংশ HSC সিলেবাসের বাইরে — নেটওয়ার্ক আরও ভালো বোঝার জন্য।" },
        {
          t: "md",
          md: "নেটওয়ার্কে প্রতিটি যন্ত্রের একটি ঠিকানা থাকে — **IP ঠিকানা**। IPv4 ঠিকানা ৩২ বিটের, চারটি ৮ বিটের অংশে লেখা হয়, যেমন 192.168.1.10। প্রতিটি অংশ 0 থেকে 255।\n\n**সাবনেট মাস্ক** বলে দেয় ঠিকানার কোন অংশ নেটওয়ার্কের আর কোন অংশ যন্ত্রের (হোস্ট)। /24 মানে প্রথম ২৪ বিট নেটওয়ার্ক — মাস্ক 255.255.255.0। একই নেটওয়ার্কে থাকলে দুটি যন্ত্র সরাসরি কথা বলে; ভিন্ন হলে রাউটার লাগে।\n\n10.x.x.x, 172.16–31.x.x আর 192.168.x.x **প্রাইভেট** ঠিকানা — বাসা-অফিসের ভেতরের নেটওয়ার্কে ব্যবহৃত, ইন্টারনেটে সরাসরি দেখা যায় না।",
        },
        { t: "lab", lab: "subnet", caption: "ঠিকানা আর মাস্ক বদলে দেখো — নেটওয়ার্ক, ব্রডকাস্ট আর ব্যবহারযোগ্য ঠিকানার পরিসর" },
      ],
      checks: [
        { q: "IPv4 ঠিকানা কত বিটের?", options: ["১৬", "৩২", "৬৪", "১২৮"], a: 1, why: "চারটি ৮ বিটের অংশ = ৩২ বিট।" },
        { q: "/24 সাবনেট মাস্ক কোনটি?", options: ["255.0.0.0", "255.255.0.0", "255.255.255.0", "255.255.255.255"], a: 2, why: "প্রথম ২৪ বিট ১।" },
        { q: "নিচের কোনটি প্রাইভেট IP?", options: ["8.8.8.8", "192.168.0.5", "103.1.2.3", "1.1.1.1"], a: 1, why: "192.168.x.x প্রাইভেট পরিসর।" },
      ],
    },
  ],
  cq: [...boardCq2, ...cq2],
  short: short2,
};
