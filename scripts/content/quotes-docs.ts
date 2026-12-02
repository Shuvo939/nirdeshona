/* Quotes (public-domain or widely cited lines with known authors) and official document links. */

export type SeedQuote = { category: string; locale: "bn" | "en"; text: string; author: string; source?: string };

export const QUOTES: SeedQuote[] = [
  { category: "literature", locale: "bn", text: "আমার সোনার বাংলা, আমি তোমায় ভালোবাসি।", author: "রবীন্দ্রনাথ ঠাকুর", source: "আমার সোনার বাংলা" },
  { category: "literature", locale: "bn", text: "আমরা সবাই রাজা আমাদের এই রাজার রাজত্বে।", author: "রবীন্দ্রনাথ ঠাকুর" },
  { category: "literature", locale: "bn", text: "গাহি সাম্যের গান — মানুষের চেয়ে বড় কিছু নাই, নহে কিছু মহীয়ান।", author: "কাজী নজরুল ইসলাম", source: "মানুষ" },
  { category: "inspiration", locale: "bn", text: "বল বীর — বল উন্নত মম শির!", author: "কাজী নজরুল ইসলাম", source: "বিদ্রোহী" },
  { category: "literature", locale: "bn", text: "আবার আসিব ফিরে ধানসিড়িটির তীরে — এই বাংলায়।", author: "জীবনানন্দ দাশ", source: "রূপসী বাংলা" },
  { category: "inspiration", locale: "bn", text: "এ বিশ্বকে এ শিশুর বাসযোগ্য করে যাব আমি — নবজাতকের কাছে এ আমার দৃঢ় অঙ্গীকার।", author: "সুকান্ত ভট্টাচার্য", source: "ছাড়পত্র" },
  { category: "literature", locale: "bn", text: "হে বঙ্গ, ভাণ্ডারে তব বিবিধ রতন।", author: "মাইকেল মধুসূদন দত্ত", source: "বঙ্গভাষা" },
  { category: "literature", locale: "bn", text: "মোদের গরব, মোদের আশা, আ মরি বাংলা ভাষা!", author: "অতুলপ্রসাদ সেন" },
  { category: "philosophy", locale: "bn", text: "সব লোকে কয় লালন কী জাত সংসারে।", author: "লালন ফকির" },
  { category: "philosophy", locale: "bn", text: "অপরীক্ষিত জীবন যাপনের যোগ্য নয়।", author: "সক্রেটিস", source: "প্লেটোর ‘অ্যাপোলজি’ থেকে" },
  { category: "philosophy", locale: "bn", text: "আমি চিন্তা করি, তাই আমি আছি।", author: "রেনে দেকার্ত" },
  { category: "philosophy", locale: "bn", text: "হাজার মাইলের যাত্রা শুরু হয় একটি পদক্ষেপ দিয়ে।", author: "লাও জু", source: "তাও তে চিং" },
  { category: "inspiration", locale: "bn", text: "শিক্ষা হলো সবচেয়ে শক্তিশালী অস্ত্র, যা দিয়ে তুমি পৃথিবী বদলে দিতে পারো।", author: "নেলসন ম্যান্ডেলা" },
  { category: "inspiration", locale: "bn", text: "কল্পনাশক্তি জ্ঞানের চেয়েও গুরুত্বপূর্ণ।", author: "আলবার্ট আইনস্টাইন" },
  { category: "inspiration", locale: "en", text: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
  { category: "inspiration", locale: "en", text: "Imagination is more important than knowledge.", author: "Albert Einstein" },
  { category: "philosophy", locale: "en", text: "The unexamined life is not worth living.", author: "Socrates", source: "Plato, Apology" },
  { category: "philosophy", locale: "en", text: "I think, therefore I am.", author: "René Descartes" },
  { category: "philosophy", locale: "en", text: "A journey of a thousand miles begins with a single step.", author: "Lao Tzu", source: "Tao Te Ching" },
  { category: "literature", locale: "en", text: "Where the mind is without fear and the head is held high.", author: "Rabindranath Tagore", source: "Gitanjali" },
];

export type SeedDocument = { slug: string; category: string; titleBn: string; titleEn: string; descriptionBn: string; descriptionEn: string; sourceUrl: string };

export const DOCUMENTS: SeedDocument[] = [
  {
    slug: "e-passport-application",
    category: "government",
    titleBn: "ই-পাসপোর্টের অনলাইন আবেদন",
    titleEn: "E-passport online application",
    descriptionBn: "নতুন পাসপোর্ট বা নবায়নের আবেদন, ফি ও প্রয়োজনীয় কাগজপত্রের তথ্য — ইমিগ্রেশন ও পাসপোর্ট অধিদপ্তরের অফিসিয়াল পোর্টাল।",
    descriptionEn: "Apply for or renew a passport, with fees and required documents — the official Department of Immigration and Passports portal.",
    sourceUrl: "https://www.epassport.gov.bd",
  },
  {
    slug: "nid-services",
    category: "government",
    titleBn: "জাতীয় পরিচয়পত্র (NID) সেবা",
    titleEn: "National ID (NID) services",
    descriptionBn: "এনআইডি তথ্য সংশোধন, হারানো কার্ডের পুনর্মুদ্রণ ও অনলাইন কপি — নির্বাচন কমিশনের সেবা পোর্টাল।",
    descriptionEn: "Correct NID details, reprint a lost card and download a copy — the Election Commission's service portal.",
    sourceUrl: "https://services.nidw.gov.bd",
  },
  {
    slug: "land-e-mutation",
    category: "government",
    titleBn: "ভূমি সেবা: ই-নামজারি ও খতিয়ান",
    titleEn: "Land services: e-mutation and records",
    descriptionBn: "অনলাইনে নামজারি আবেদন, খতিয়ান ও ভূমি উন্নয়ন কর সংক্রান্ত সেবা — ভূমি মন্ত্রণালয়ের পোর্টাল।",
    descriptionEn: "Apply for mutation, view records and pay land development tax — the Ministry of Land portal.",
    sourceUrl: "https://land.gov.bd",
  },
  {
    slug: "driving-licence-brta",
    category: "government",
    titleBn: "ড্রাইভিং লাইসেন্স ও যানবাহন সেবা (বিআরটিএ)",
    titleEn: "Driving licence and vehicle services (BRTA)",
    descriptionBn: "লার্নার ও স্মার্ট ড্রাইভিং লাইসেন্সের আবেদন এবং যানবাহন নিবন্ধন — বিআরটিএ সেবা পোর্টাল।",
    descriptionEn: "Learner and smart driving licence applications and vehicle registration — the BRTA service portal.",
    sourceUrl: "https://bsp.brta.gov.bd",
  },
  {
    slug: "income-tax-e-return",
    category: "government",
    titleBn: "আয়কর রিটার্ন অনলাইনে জমা (ই-রিটার্ন)",
    titleEn: "Online income tax return (e-return)",
    descriptionBn: "টিআইএনধারীদের অনলাইনে আয়কর রিটার্ন জমা ও প্রাপ্তিস্বীকারপত্র — জাতীয় রাজস্ব বোর্ডের পোর্টাল।",
    descriptionEn: "File your income tax return online and get the acknowledgement — the National Board of Revenue portal.",
    sourceUrl: "https://etaxnbr.gov.bd",
  },
  {
    slug: "bpsc-job-circulars",
    category: "career",
    titleBn: "বিসিএস ও সরকারি নিয়োগের বিজ্ঞপ্তি (পিএসসি)",
    titleEn: "BCS and government job circulars (PSC)",
    descriptionBn: "বিসিএস ও নন-ক্যাডার নিয়োগের বিজ্ঞপ্তি, সিলেবাস, ফল ও অনলাইন আবেদন — বাংলাদেশ সরকারি কর্ম কমিশন।",
    descriptionEn: "BCS and non-cadre circulars, syllabus, results and online applications — Bangladesh Public Service Commission.",
    sourceUrl: "https://bpsc.gov.bd",
  },
  {
    slug: "education-board-results",
    category: "education",
    titleBn: "এসএসসি ও এইচএসসি ফলাফল (শিক্ষা বোর্ড)",
    titleEn: "SSC and HSC results (education boards)",
    descriptionBn: "রোল ও রেজিস্ট্রেশন নম্বর দিয়ে পাবলিক পরীক্ষার ফলাফল দেখার অফিসিয়াল ওয়েবসাইট।",
    descriptionEn: "The official site for public exam results using roll and registration numbers.",
    sourceUrl: "http://www.educationboardresults.gov.bd",
  },
];
