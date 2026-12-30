import type { Locale } from "./config";

/** Words of the calculators. Plain strings only: they go from the server to the browser. */
const bn = {
  copy: "কপি", copied: "কপি হয়েছে", failed: "হলো না। আবার চেষ্টা করুন।", clear: "মুছুন", reset: "নতুন করে", close: "বন্ধ করুন", undo: "ফেরান", redo: "আবার করুন", today: "আজ", print: "PDF", csv: "Excel-এর জন্য (CSV)", empty: "তথ্য দিলেই ফলাফল এখানে আসবে।", steps: "ধাপে ধাপে", taka: "টাকা", percent: "%", remove: "{name} বাদ দিন", add: "যোগ করুন", saved: "এই ডিভাইসেই থাকে।",
  c: {
    ask: "যা জানতে চান লিখুন", ph: "যেমন: ৫০০-এর ১৫% কত?", equals: "হিসাব করুন", notRead: "এটা বুঝতে পারিনি। নিচের মতো করে লিখে দেখুন।", zero: "০ দিয়ে ভাগ করা যায় না।", domain: "এই মানে হিসাবটা হয় না।", big: "সংখ্যাটা অনেক বড়।", examples: "এভাবে লিখতে পারেন", history: "আগের হিসাব", noHistory: "এখনো কিছু নেই। হিসাব করে = চাপলে এখানে থাকবে।", clearAll: "সব মুছুন", cleared: "সব মুছে গেছে", more: "বৈজ্ঞানিক", deg: "ডিগ্রি", rad: "রেডিয়ান", angle: "কোণের একক", back: "এক ঘর মুছুন", keys: "কী", more2: "আরও খুঁটিনাটি", use: "আবার ব্যবহার করুন", del: "এটা মুছুন", copyAll: "কপি করুন",
    ex: ["৫০০-এর ১৫% কত?", "৫০-এর মধ্যে ৪০ কত শতাংশ", "১২০০ টাকায় ২০% ছাড়", "৫ লাখ টাকা ৯% সুদে ৫ বছরের কিস্তি", "১ বিঘা কত শতক", "জন্ম ১৫/০৩/২০০০, বয়স কত", "১২০০ টাকা ৪ জনে ভাগ", "১৪৪ এর বর্গমূল"],
  },
  p: {
    mode: "কী জানতে চান", of: "শতকরা কত", what: "কত শতাংশ", change: "বাড়া-কমা", off: "ছাড়", vat: "ভ্যাট",
    ofA: "শতকরা", ofB: "যে সংখ্যার", ofR: "{b}-এর {a}%", withR: "যোগ করলে", lessR: "বাদ দিলে",
    whatA: "অংশ", whatB: "পুরোটা", whatR: "{b}-এর মধ্যে {a}",
    chA: "আগে ছিল", chB: "এখন", up: "বেড়েছে", down: "কমেছে", same: "একই আছে", diff: "পার্থক্য",
    offA: "আসল দাম", offB: "ছাড়", offC: "এর ওপর আরও ছাড় (থাকলে)", pay: "দিতে হবে", save: "কম লাগবে", real: "মোট ছাড়",
    vatA: "দাম", vatB: "ভ্যাটের হার", vatIn: "দামের মধ্যে ভ্যাট আছে", vatOut: "ভ্যাট আলাদা", net: "ভ্যাট ছাড়া", vatIs: "ভ্যাট", gross: "ভ্যাটসহ", vatNote: "ভ্যাটের হার পণ্য ও সেবাভেদে আলাদা। রসিদে যেটা লেখা সেটা দিন।",
  },
  t: {
    mode: "কোনটা বের করবেন", result: "লাভ না ক্ষতি", price: "কত দামে বেচব", cost: "কেনা দাম কত ছিল", buy: "একটার কেনা দাম", sell: "একটার বিক্রির দাম", qty: "কয়টা", other: "অন্য খরচ (গাড়ি ভাড়া, প্যাকেট)", want: "কত শতাংশ লাভ চান", made: "লাভ হয়েছিল",
    profit: "লাভ", loss: "ক্ষতি", even: "লাভ-ক্ষতি নেই", total: "মোট খরচ", income: "মোট বিক্রি", onCost: "খরচের ওপর", margin: "বিক্রির ওপর", each: "একটায় খরচ", sellAt: "একটা বেচুন", boughtAt: "একটা কেনা ছিল", inAll: "মোট লাভ",
  },
  l: {
    mode: "কোন হিসাব", loan: "ঋণের কিস্তি (EMI)", save: "মাসে মাসে জমা (DPS)", fixed: "একবারে জমা (FDR)",
    amount: "কত টাকা", rate: "বছরে সুদ বা মুনাফা", time: "কত দিনের", years: "বছর", months: "মাস", extra: "প্রতি মাসে বাড়তি দেবেন (থাকলে)", way: "সুদ কীভাবে ধরে", reducing: "বাকি টাকার ওপর", flat: "পুরো টাকার ওপর (ফ্ল্যাট)", flatReal: "ব্যাংকের সাধারণ নিয়মে এই হার আসলে", emi: "মাসে কিস্তি", interest: "মোট সুদ", total: "মোট দেবেন", early: "{n} মাস আগে শেষ, সুদ বাঁচবে {t}",
    monthly: "মাসে জমা", put: "মোট জমা দেবেন", gain: "মুনাফা", tax: "মুনাফার ওপর কর", taxIs: "কর কাটবে", get: "হাতে পাবেন", add: "মুনাফা যোগ হয়", add0: "শেষে একবার (সরল)", add1: "বছরে", add2: "৬ মাসে", add4: "৩ মাসে", add12: "মাসে",
    plan: "কিস্তির তালিকা", byYear: "বছরে", byMonth: "মাসে", no: "নম্বর", pay: "কিস্তি", principal: "আসল", left: "বাকি", shareP: "আসল", shareI: "সুদ", note: "ব্যাংকের ফি, বিমা, দিন গোনার নিয়ম আর কর আলাদা হতে পারে। সই করার আগে ব্যাংকের কাগজ দেখে নিন।", yearN: "{n} বছর", monthN: "{n} মাস",
  },
  a: {
    mode: "কোন হিসাব", age: "বয়স", between: "দুই তারিখের মাঝে", add: "তারিখ যোগ-বিয়োগ", dob: "জন্ম তারিখ", on: "যে তারিখে বয়স চান", onHint: "সার্কুলারে লেখা তারিখ দিন", from: "শুরুর তারিখ", to: "শেষ তারিখ", day: "দিন", month: "মাস", year: "বছর", years: "বছর", months: "মাস", days: "দিন", bad: "তারিখটা ঠিক নেই।", future: "জন্ম তারিখ পরের হতে পারে না।", full: "{y} বছর {m} মাস {d} দিন", date: "{d} {m} {y}",
    limit: "চাকরির বয়সসীমা", govt: "সরকারি ১৮–৩২", bcs: "বিসিএস ২১–৩২", own: "নিজে দিন", min: "কমপক্ষে", max: "সর্বোচ্চ", ok: "বয়স ঠিক আছে", young: "বয়স এখনো কম। {date} থেকে পারবেন।", old: "বয়স পেরিয়ে গেছে। শেষ দিন ছিল {date}।", last: "আবেদনের শেষ দিন {date} পর্যন্ত, আরও {n}", limitNote: "সীমা সব পদে এক নয়। সার্কুলারে যা লেখা, সেটাই ঠিক।",
    born: "জন্মবার {day}", next: "পরের জন্মদিন {date}, আরও {n} দিন", bday: "আজ জন্মদিন। শুভেচ্ছা!", total: "মোট দিন", weeks: "সপ্তাহ", hours: "ঘণ্টা", sentence: "{date} তারিখে আমার বয়স {age}।", copySentence: "আবেদনে লেখার মতো", incl: "শেষ দিনটাও ধরুন", later: "পরে", before: "আগে", result: "তারিখ", weekday: "বার",
  },
  w: { amount: "টাকার অঙ্ক", ph: "যেমন: ১২৫০০০.৫০", bad: "শুধু সংখ্যা লিখুন।", big: "অঙ্কটা অনেক বড়।", bn: "বাংলায়", en: "ইংরেজিতে", digitsBn: "অঙ্কে, বাংলায়", digitsEn: "অঙ্কে, ইংরেজিতে", system: "ইংরেজিতে কোন নিয়মে", indian: "Lakh, crore", intl: "Million", tip: "চেকে কথায় লেখার শেষে “মাত্র” দিন, আর লেখার দুই পাশে ফাঁকা রাখবেন না।", bill: "এই টাকার রসিদ বানান" },
  g: {
    value: "কত", unit: "একক", convert: "মাপ বদল", measure: "মেপে বের করুন", share: "অংশ ভাগ", mode: "কোন হিসাব", area: "কোন এলাকার মাপ", areaNote: "একই জেলায়ও মাপ আলাদা হতে পারে। দলিল বা ভূমি অফিসের সঙ্গে মিলিয়ে নিন, দরকারে নিচে বদলান।", sizes: "স্থানীয় মাপ (শতাংশে)", sizeOf: "১ {unit} = কত শতাংশ", addUnit: "আরেকটা একক যোগ করুন", all: "সব এককে", biggest: "ভেঙে বললে",
    shape: "জমির আকার", rect: "চার কোনা", tri: "তিন কোনা", four: "চার বাহু আলাদা", len: "লম্বা", wid: "চওড়া", side: "{n} নম্বর বাহু", diag: "এক কোনা থেকে উল্টো কোনা", diagHint: "১ নম্বর বাহুর শুরু থেকে ২ নম্বর বাহুর শেষ পর্যন্ত", in: "কী দিয়ে মাপা", ft: "ফুট", haat: "হাত", m: "মিটার", link: "লিংক", yd: "গজ", noShape: "এই মাপে জমির আকার হয় না। বাহুগুলো আবার দেখুন।", useIt: "এই মাপ ব্যবহার করুন",
    total: "মোট জমি", by: "কীভাবে ভাগ", parts: "ভাগ", anna: "আনা", percent: "শতাংশ (%)", person: "শরিক {n}", name: "নাম", addOne: "শরিক যোগ করুন", left: "{n} এখনো ভাগ হয়নি", over: "{n} বেশি দেওয়া হয়েছে", done: "পুরোটা ভাগ হয়েছে", shareNote: "এটা শুধু অঙ্কের ভাগ। কে কত পাবেন সেটা উত্তরাধিকার আইন ও দলিল ঠিক করে, জানতে আইনজীবীর সঙ্গে কথা বলুন।", source: "এলাকার মাপ: বাংলাপিডিয়া",
  },
  b: {
    kind: "কাগজের ধরন", receipt: "মানি রিসিট", invoice: "ইনভয়েস", challan: "ডেলিভারি চালান", shop: "আপনার প্রতিষ্ঠান", shopName: "প্রতিষ্ঠানের নাম", address: "ঠিকানা", phone: "ফোন", logo: "লোগো দিন", logoChange: "লোগো বদলান", logoRemove: "লোগো সরান", logoBad: "ছবিটা খোলা গেল না।", no: "নম্বর", date: "তারিখ", to: "ক্রেতা বা যার নামে", toName: "নাম", items: "পণ্য বা সেবা", item: "নাম", qty: "পরিমাণ", unit: "একক", price: "দর", sum: "মোট", addItem: "আরেকটা যোগ করুন",
    discount: "ছাড়", vat: "ভ্যাট %", extra: "অন্য খরচ (ডেলিভারি)", paid: "পরিশোধ", amount: "কত টাকা পেলেন", purpose: "কী বাবদ", method: "কীভাবে দিল", methodPh: "নগদ, বিকাশ, চেক নম্বর", note: "নিচে লেখা (ইচ্ছা হলে)", lang: "কাগজের ভাষা", save: "PDF নামান", kept: "আগের কাগজ", fresh: "নতুন কাগজ", copyOf: "নকল করে নতুন", del: "মুছুন", delAsk: "কাগজটা মুছবেন?", delText: "এই ডিভাইস থেকে মুছে যাবে।", full: "৫০টার বেশি রাখা যায় না। পুরোনো কিছু মুছুন।", noName: "নামহীন", total: "সর্বমোট", due: "বাকি", more: "ছাড়, ভ্যাট, পরিশোধ", preview: "কাগজটা দেখতে এমন", rowsHint: "নাম ও দর দিলেই মোট হিসাব হয়ে যাবে।",
  },
};
export type CalcText = typeof bn;

const en: CalcText = {
  copy: "Copy", copied: "Copied", failed: "That didn't work. Try again.", clear: "Clear", reset: "Start over", close: "Close", undo: "Undo", redo: "Redo", today: "Today", print: "PDF", csv: "For Excel (CSV)", empty: "Fill in the numbers and the answer shows here.", steps: "Step by step", taka: "Taka", percent: "%", remove: "Remove {name}", add: "Add", saved: "Kept on this device only.",
  c: {
    ask: "Type what you want to know", ph: "e.g. 15% of 500", equals: "Work it out", notRead: "I couldn't read that. Try writing it like one of these.", zero: "Nothing can be divided by 0.", domain: "There is no answer for that value.", big: "That number is too big.", examples: "You can write it like this", history: "Earlier sums", noHistory: "Nothing yet. Press = and the sum is kept here.", clearAll: "Clear all", cleared: "All cleared", more: "Scientific", deg: "Degrees", rad: "Radians", angle: "Unit of angles", back: "Delete one", keys: "Keys", more2: "More", use: "Use again", del: "Delete this", copyAll: "Copy",
    ex: ["15% of 500", "40 out of 50 what percent", "20% off 1200", "500000 loan 9% 5 years emi", "1 bigha in decimal", "born 15/03/2000 age", "1200 split among 4 people", "square root of 144"],
  },
  p: {
    mode: "What do you want to know?", of: "Percent of", what: "What percent", change: "Rise or fall", off: "Discount", vat: "VAT",
    ofA: "Percent", ofB: "Of", ofR: "{a}% of {b}", withR: "Added", lessR: "Taken off",
    whatA: "The part", whatB: "The whole", whatR: "{a} out of {b}",
    chA: "Before", chB: "Now", up: "Up", down: "Down", same: "No change", diff: "Difference",
    offA: "Full price", offB: "Discount", offC: "Then another discount (if any)", pay: "You pay", save: "You save", real: "Discount in all",
    vatA: "Price", vatB: "VAT rate", vatIn: "VAT is in the price", vatOut: "VAT comes on top", net: "Without VAT", vatIs: "VAT", gross: "With VAT", vatNote: "VAT differs by goods and service. Use the rate on the receipt.",
  },
  t: {
    mode: "What do you want to find?", result: "Profit or loss", price: "What to sell for", cost: "What it cost", buy: "Bought at, each", sell: "Sold at, each", qty: "How many", other: "Other costs (transport, packing)", want: "Profit you want", made: "Profit made",
    profit: "Profit", loss: "Loss", even: "No profit, no loss", total: "Cost in all", income: "Sales in all", onCost: "On the cost", margin: "On the sales", each: "Cost of one", sellAt: "Sell each at", boughtAt: "Each was bought at", inAll: "Profit in all",
  },
  l: {
    mode: "Which sum?", loan: "Loan (EMI)", save: "Monthly savings (DPS)", fixed: "One deposit (FDR)",
    amount: "Amount", rate: "Interest a year", time: "For how long", years: "years", months: "months", extra: "Extra every month (if any)", way: "How interest is counted", reducing: "On what is left", flat: "On the whole loan (flat)", flatReal: "Counted the usual way this rate is really", emi: "Each month", interest: "Interest in all", total: "You pay in all", early: "Done {n} months sooner, {t} less interest",
    monthly: "Put in each month", put: "You put in", gain: "Profit", tax: "Tax on the profit", taxIs: "Tax taken", get: "You get", add: "Profit is added", add0: "Once at the end (simple)", add1: "Yearly", add2: "Every 6 months", add4: "Every 3 months", add12: "Monthly",
    plan: "Payment plan", byYear: "By year", byMonth: "By month", no: "No.", pay: "Payment", principal: "Loan", left: "Left", shareP: "Loan", shareI: "Interest", note: "A bank's fees, insurance, way of counting days and taxes can differ. Read its papers before you sign.", yearN: "Year {n}", monthN: "{n} months",
  },
  a: {
    mode: "Which sum?", age: "Age", between: "Between two dates", add: "Add to a date", dob: "Date of birth", on: "Age on this date", onHint: "The date given in the circular", from: "From", to: "To", day: "Day", month: "Month", year: "Year", years: "years", months: "months", days: "days", bad: "That date doesn't exist.", future: "The date of birth can't be later.", full: "{y} years {m} months {d} days", date: "{d} {m} {y}",
    limit: "Age limit for a job", govt: "Government 18–32", bcs: "BCS 21–32", own: "My own", min: "At least", max: "At most", ok: "Within the limit", young: "Too young yet. Possible from {date}.", old: "Over the limit. The last day was {date}.", last: "You can apply up to {date}, {n} more", limitNote: "Limits differ from post to post. What the circular says is right.",
    born: "Born on a {day}", next: "Next birthday {date}, in {n} days", bday: "It's the birthday today!", total: "Days in all", weeks: "Weeks", hours: "Hours", sentence: "On {date} my age is {age}.", copySentence: "Ready for a form", incl: "Count the last day too", later: "Later", before: "Before", result: "Date", weekday: "Weekday",
  },
  w: { amount: "Amount of taka", ph: "e.g. 125000.50", bad: "Numbers only, please.", big: "That amount is too big.", bn: "In Bangla", en: "In English", digitsBn: "In figures, Bangla", digitsEn: "In figures, English", system: "English counting", indian: "Lakh, crore", intl: "Million", tip: "On a cheque end the words with “only” and leave no gap at either side.", bill: "Make a receipt for this amount" },
  g: {
    value: "How much", unit: "Unit", convert: "Change units", measure: "Measure a plot", share: "Split into shares", mode: "Which sum?", area: "Whose measures?", areaNote: "Measures can differ even inside a district. Check with the deed or the land office, and change them below if needed.", sizes: "Local measures (in decimals)", sizeOf: "1 {unit} = how many decimals", addUnit: "Add another unit", all: "In every unit", biggest: "Broken down",
    shape: "Shape of the plot", rect: "Four square corners", tri: "Three sides", four: "Four different sides", len: "Length", wid: "Width", side: "Side {n}", diag: "Corner to opposite corner", diagHint: "From the start of side 1 to the end of side 2", in: "Measured in", ft: "feet", haat: "haat", m: "metres", link: "links", yd: "yards", noShape: "No plot has these sides. Check them again.", useIt: "Use this size",
    total: "Whole plot", by: "Split by", parts: "Parts", anna: "Anna", percent: "Percent (%)", person: "Partner {n}", name: "Name", addOne: "Add a partner", left: "{n} not given yet", over: "{n} too much given", done: "All of it is given", shareNote: "This only divides the number. Who gets how much is decided by inheritance law and the deed; ask a lawyer.", source: "Local measures: Banglapedia",
  },
  b: {
    kind: "Kind of paper", receipt: "Money receipt", invoice: "Invoice", challan: "Delivery challan", shop: "Your business", shopName: "Business name", address: "Address", phone: "Phone", logo: "Add a logo", logoChange: "Change the logo", logoRemove: "Remove the logo", logoBad: "That picture couldn't be opened.", no: "Number", date: "Date", to: "Customer", toName: "Name", items: "Goods or services", item: "Name", qty: "Quantity", unit: "Unit", price: "Rate", sum: "Total", addItem: "Add another",
    discount: "Discount", vat: "VAT %", extra: "Other charges (delivery)", paid: "Paid", amount: "Amount received", purpose: "For", method: "Paid by", methodPh: "Cash, bKash, cheque no.", note: "A line at the bottom (optional)", lang: "Language of the paper", save: "Save as PDF", kept: "Earlier papers", fresh: "New paper", copyOf: "Copy to a new one", del: "Delete", delAsk: "Delete this paper?", delText: "It will be gone from this device.", full: "No more than 50 can be kept. Delete an old one.", noName: "No name", total: "Grand total", due: "Due", more: "Discount, VAT, payment", preview: "The paper looks like this", rowsHint: "Give a name and a rate; the totals follow.",
  },
};

export const calcText = (l: Locale): CalcText => (l === "bn" ? bn : en);

/** Words printed on a bill, in the paper's own language. */
export const BILL_WORDS = {
  bn: { receipt: "মানি রিসিট", invoice: "ইনভয়েস", challan: "ডেলিভারি চালান", no: "নং", date: "তারিখ", to: "প্রাপক", from: "যার কাছ থেকে", sl: "ক্রম", item: "বিবরণ", qty: "পরিমাণ", price: "দর", sum: "টাকা", sub: "মোট", off: "ছাড়", vat: "ভ্যাট", extra: "অন্য খরচ", total: "সর্বমোট", paid: "পরিশোধ", due: "বাকি", back: "ফেরত", words: "কথায়", purpose: "বাবদ", method: "মাধ্যম", amount: "টাকার পরিমাণ", sign: "কর্তৃপক্ষের স্বাক্ষর", got: "গ্রহীতার স্বাক্ষর", phone: "ফোন" },
  en: { receipt: "Money Receipt", invoice: "Invoice", challan: "Delivery Challan", no: "No.", date: "Date", to: "To", from: "Received from", sl: "SL", item: "Description", qty: "Quantity", price: "Rate", sum: "Amount", sub: "Subtotal", off: "Discount", vat: "VAT", extra: "Other charges", total: "Grand total", paid: "Paid", due: "Due", back: "Change", words: "In words", purpose: "For", method: "Paid by", amount: "Amount", sign: "Authorised signature", got: "Received by", phone: "Phone" },
} as const;
