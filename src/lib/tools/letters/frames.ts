/*
 * What stands round the words of a letter: whom it goes to, how it greets and how it ends. The words themselves
 * are in public/_letters/letters.json (./server.ts), out of the code: there are many, and each page needs one.
 */
export type LetterLang = "bn" | "en";
export type FrameId = "student" | "students" | "office" | "citizen" | "police" | "chairman" | "locals" | "editor" | "bank" | "elder" | "younger" | "friend" | "teacher" | "landlord" | "notice";
type Frame = { to: string; hello: string; bye: string };

const to = { school: "{head}\n{school}\n{place}", office: "{head}\n{org}\n{place}" };
const sir = { bn: "জনাব,", en: "Dear Sir or Madam," };

export const FRAMES: Record<FrameId, Record<LetterLang, Frame>> = {
  student: {
    bn: { to: `বরাবর\n${to.school}`, hello: sir.bn, bye: "বিনীত নিবেদক\n{name}\nশ্রেণি: {class}, শাখা: {section}\nরোল: {roll}" },
    en: { to: `To\n${to.school}`, hello: sir.en, bye: "Yours obediently,\n{name}\nClass: {class}, Section: {section}\nRoll: {roll}" },
  },
  students: {
    bn: { to: `বরাবর\n${to.school}`, hello: sir.bn, bye: "বিনীত নিবেদক\n{class} শ্রেণির শিক্ষার্থীদের পক্ষে\n{name}\nরোল: {roll}" },
    en: { to: `To\n${to.school}`, hello: sir.en, bye: "Yours obediently,\n{name}\nOn behalf of the students of class {class}\nRoll: {roll}" },
  },
  office: {
    bn: { to: `বরাবর\n${to.office}`, hello: sir.bn, bye: "বিনীত\n{name}\n{designation}\nমোবাইল: {phone}" },
    en: { to: `To\n${to.office}`, hello: sir.en, bye: "Yours faithfully,\n{name}\n{designation}\nMobile: {phone}" },
  },
  citizen: {
    bn: { to: `বরাবর\n${to.office}`, hello: sir.bn, bye: "বিনীত\n{name}\n{address}\nমোবাইল: {phone}" },
    en: { to: `To\n${to.office}`, hello: sir.en, bye: "Yours faithfully,\n{name}\n{address}\nMobile: {phone}" },
  },
  police: {
    bn: { to: "বরাবর\nভারপ্রাপ্ত কর্মকর্তা\n{thana} থানা\n{district}", hello: sir.bn, bye: "বিনীত\n{name}\nমোবাইল: {phone}" },
    en: { to: "To\nThe Officer in Charge\n{thana} Police Station\n{district}", hello: sir.en, bye: "Yours faithfully,\n{name}\nMobile: {phone}" },
  },
  chairman: {
    bn: { to: "বরাবর\n{chair}\n{council}\n{district}", hello: sir.bn, bye: "বিনীত\n{name}\n{address}\nমোবাইল: {phone}" },
    en: { to: "To\n{chair}\n{council}\n{district}", hello: sir.en, bye: "Yours faithfully,\n{name}\n{address}\nMobile: {phone}" },
  },
  locals: {
    bn: { to: "বরাবর\n{chair}\n{council}\n{district}", hello: sir.bn, bye: "বিনীত নিবেদক\n{area}-এর বাসিন্দাদের পক্ষে\n{name}\nমোবাইল: {phone}" },
    en: { to: "To\n{chair}\n{council}\n{district}", hello: sir.en, bye: "Yours faithfully,\n{name}\nOn behalf of the people of {area}\nMobile: {phone}" },
  },
  editor: {
    bn: { to: "বরাবর\nসম্পাদক\n{org}\n{place}", hello: sir.bn, bye: "বিনীত\n{name}\n{address}\nমোবাইল: {phone}" },
    en: { to: "To\nThe Editor\n{org}\n{place}", hello: sir.en, bye: "Yours faithfully,\n{name}\n{address}\nMobile: {phone}" },
  },
  bank: {
    bn: { to: "বরাবর\nশাখা ব্যবস্থাপক\n{bank}\n{branch} শাখা", hello: sir.bn, bye: "বিনীত\n{name}\nহিসাব নম্বর: {account}\nমোবাইল: {phone}" },
    en: { to: "To\nThe Branch Manager\n{bank}\n{branch} Branch", hello: sir.en, bye: "Yours faithfully,\n{name}\nAccount number: {account}\nMobile: {phone}" },
  },
  elder: {
    bn: { to: "{city}", hello: "শ্রদ্ধেয় বাবা,", bye: "ইতি\nআপনার স্নেহের\n{name}" },
    en: { to: "{city}", hello: "Dear Father,", bye: "Your loving child,\n{name}" },
  },
  younger: {
    bn: { to: "{city}", hello: "স্নেহের {friend},", bye: "ইতি\nতোমার শুভাকাঙ্ক্ষী\n{name}" },
    en: { to: "{city}", hello: "Dear {friend},", bye: "With love,\n{name}" },
  },
  friend: {
    bn: { to: "{city}", hello: "প্রিয় {friend},", bye: "ইতি\nতোমার বন্ধু\n{name}" },
    en: { to: "{city}", hello: "Dear {friend},", bye: "Your friend,\n{name}" },
  },
  teacher: {
    bn: { to: "{city}", hello: "শ্রদ্ধেয় {friend},", bye: "ইতি\nআপনার স্নেহধন্য\n{name}" },
    en: { to: "{city}", hello: "Dear {friend},", bye: "Yours respectfully,\n{name}" },
  },
  landlord: {
    bn: { to: "{friend}\n{address2}", hello: sir.bn, bye: "বিনীত\n{name}\nমোবাইল: {phone}" },
    en: { to: "{friend}\n{address2}", hello: sir.en, bye: "Yours faithfully,\n{name}\nMobile: {phone}" },
  },
  notice: {
    bn: { to: "{org}\n{place}", hello: "", bye: "আদেশক্রমে\n{name}\n{designation}" },
    en: { to: "{org}\n{place}", hello: "", bye: "By order,\n{name}\n{designation}" },
  },
};

export type FieldDef = { bn: string; en: string; long?: boolean; /** About the person: asked once, first. */ me?: boolean; ph?: Record<LetterLang, string> };

/** Every blank, shared by all letters: what is typed once fills each of them. In the order they are asked. */
export const FIELDS: Record<string, FieldDef> = {
  name: { bn: "আপনার নাম", en: "Your name", me: true },
  father: { bn: "পিতার নাম", en: "Father's name", me: true },
  class: { bn: "শ্রেণি", en: "Class", me: true },
  section: { bn: "শাখা", en: "Section", me: true },
  roll: { bn: "রোল", en: "Roll", me: true },
  designation: { bn: "আপনার পদবি", en: "Your designation", me: true },
  address: { bn: "আপনার ঠিকানা", en: "Your address", me: true },
  phone: { bn: "মোবাইল", en: "Mobile", me: true },
  account: { bn: "হিসাব নম্বর", en: "Account number", me: true },
  city: { bn: "যেখান থেকে লিখছেন", en: "Where you write from", me: true, ph: { bn: "যেমন: মিরপুর, ঢাকা", en: "e.g. Mirpur, Dhaka" } },
  friend: { bn: "যাঁকে লিখছেন", en: "Whom you write to", ph: { bn: "নাম", en: "Name" } },
  address2: { bn: "তাঁর ঠিকানা", en: "Their address" },
  head: { bn: "যাঁর কাছে (পদবি)", en: "Addressed to (title)", ph: { bn: "যেমন: প্রধান শিক্ষক, ব্যবস্থাপক", en: "e.g. The Headmaster, The Manager" } },
  school: { bn: "শিক্ষাপ্রতিষ্ঠানের নাম", en: "School or college" },
  chair: { bn: "যাঁর কাছে (পদবি)", en: "Addressed to (title)", ph: { bn: "যেমন: চেয়ারম্যান, মেয়র", en: "e.g. The Chairman, The Mayor" } },
  council: { bn: "ইউনিয়ন পরিষদ বা পৌরসভা", en: "Union council or municipality", ph: { bn: "যেমন: ৫ নং শ্যামপুর ইউনিয়ন পরিষদ", en: "e.g. Shyampur Union Parishad" } },
  bank: { bn: "ব্যাংকের নাম", en: "Name of the bank" },
  branch: { bn: "শাখার নাম", en: "Branch" },
  thana: { bn: "থানা", en: "Police station" },
  district: { bn: "উপজেলা ও জেলা", en: "Upazila and district" },
  org: { bn: "প্রতিষ্ঠান বা অফিসের নাম", en: "Organisation or office" },
  place: { bn: "প্রতিষ্ঠানের ঠিকানা", en: "Its address" },
  department: { bn: "বিভাগ", en: "Department" },
  post: { bn: "পদের নাম", en: "Post" },
  source: { bn: "বিজ্ঞপ্তি কোথায় দেখেছেন", en: "Where you saw the vacancy", ph: { bn: "যেমন: ১০ ডিসেম্বরের দৈনিক পত্রিকায়", en: "e.g. the newspaper of 10 December" } },
  house: { bn: "বাসার ঠিকানা", en: "Address of the house" },
  area: { bn: "এলাকা বা গ্রাম", en: "Area or village" },
  subject: { bn: "বিষয়", en: "Subject" },
  thing: { bn: "কী নিয়ে", en: "What it is about" },
  event: { bn: "ঘটনা বা অনুষ্ঠান", en: "Event" },
  person: { bn: "যাঁর কথা লিখছেন, তাঁর নাম", en: "Name of the person concerned" },
  relation: { bn: "আপনার সঙ্গে সম্পর্ক", en: "Relation to you" },
  exam: { bn: "কোন পরীক্ষা", en: "Examination", ph: { bn: "যেমন: এসএসসি, বার্ষিক", en: "e.g. SSC, annual" } },
  year: { bn: "সাল", en: "Year" },
  result: { bn: "ফলাফল", en: "Result", ph: { bn: "যেমন: জিপিএ ৫", en: "e.g. GPA 5" } },
  course: { bn: "বিষয়ের নাম", en: "Subject of study", ph: { bn: "যেমন: গণিত", en: "e.g. Mathematics" } },
  old: { bn: "এখন যা আছে", en: "What it is now" },
  new: { bn: "যা চান", en: "What it should be" },
  when: { bn: "তারিখ", en: "Date" },
  time: { bn: "সময়", en: "Time", ph: { bn: "যেমন: বিকেল ৪টায়", en: "e.g. 4 pm" } },
  where: { bn: "কোথায়", en: "Place" },
  from: { bn: "শুরুর তারিখ", en: "From (date)" },
  till: { bn: "শেষ তারিখ", en: "Until (date)" },
  days: { bn: "কত দিন", en: "Number of days" },
  period: { bn: "কত নম্বর ঘণ্টার পর", en: "After which period" },
  part: { bn: "পূর্বাহ্ণে না অপরাহ্ণে", en: "Forenoon or afternoon" },
  months: { bn: "কোন বা কত মাস", en: "Months", ph: { bn: "যেমন: ৩", en: "e.g. 3" } },
  number: { bn: "সংখ্যা বা নম্বর", en: "Number" },
  amount: { bn: "কত টাকা", en: "Amount (Tk)" },
  purpose: { bn: "কী কাজে লাগবে", en: "What it is for", long: true, ph: { bn: "যেমন: কলেজে ভর্তির জন্য", en: "e.g. for admission to a college" } },
  reason: { bn: "কারণ", en: "Reason", long: true, ph: { bn: "পুরো বাক্যে, যেমন: গত রোববার থেকে আমি জ্বরে ভুগছি।", en: "A full sentence, e.g. I have had a fever since last Sunday." } },
  qualification: { bn: "আপনার যোগ্যতা ও অভিজ্ঞতা", en: "Your qualifications and experience", long: true, ph: { bn: "যেমন: আমি ব্যবসায় প্রশাসনে স্নাতক এবং হিসাবরক্ষণে দুই বছর কাজ করেছি।", en: "e.g. I have a degree in business and two years of work in accounts." } },
  details: { bn: "বিস্তারিত", en: "Details", long: true },
  body: { bn: "নিজের কথা", en: "In your own words", long: true },
};
