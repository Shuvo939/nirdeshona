/*
 * Fact tables Disha turns into answers (knowledge.ts): every district of Bangladesh and its
 * division, countries and capitals, the first 36 chemical elements, inventions and discoveries,
 * common abbreviations and Bangla opposite words. Each row becomes one or more questions it can
 * answer, so these few tables cover several hundred questions.
 */

/** [Bangla name, English name(s), division] — all 64 districts. */
export const DISTRICTS: readonly (readonly [string, string, string])[] = [
  ["ঢাকা", "dhaka", "ঢাকা"], ["গাজীপুর", "gazipur", "ঢাকা"], ["নারায়ণগঞ্জ", "narayanganj", "ঢাকা"], ["নরসিংদী", "narsingdi", "ঢাকা"], ["মানিকগঞ্জ", "manikganj", "ঢাকা"], ["মুন্সীগঞ্জ", "munshiganj", "ঢাকা"], ["টাঙ্গাইল", "tangail", "ঢাকা"], ["কিশোরগঞ্জ", "kishoreganj", "ঢাকা"], ["ফরিদপুর", "faridpur", "ঢাকা"], ["গোপালগঞ্জ", "gopalganj", "ঢাকা"], ["মাদারীপুর", "madaripur", "ঢাকা"], ["শরীয়তপুর", "shariatpur", "ঢাকা"], ["রাজবাড়ী", "rajbari", "ঢাকা"],
  ["চট্টগ্রাম", "chattogram|chittagong", "চট্টগ্রাম"], ["কক্সবাজার", "cox'?s bazar", "চট্টগ্রাম"], ["কুমিল্লা", "cumilla|comilla", "চট্টগ্রাম"], ["ফেনী", "feni", "চট্টগ্রাম"], ["নোয়াখালী", "noakhali", "চট্টগ্রাম"], ["লক্ষ্মীপুর", "lakshmipur|laxmipur", "চট্টগ্রাম"], ["চাঁদপুর", "chandpur", "চট্টগ্রাম"], ["ব্রাহ্মণবাড়িয়া", "brahmanbaria", "চট্টগ্রাম"], ["রাঙামাটি", "rangamati", "চট্টগ্রাম"], ["খাগড়াছড়ি", "khagrachhari|khagrachari", "চট্টগ্রাম"], ["বান্দরবান", "bandarban", "চট্টগ্রাম"],
  ["রাজশাহী", "rajshahi", "রাজশাহী"], ["নাটোর", "natore", "রাজশাহী"], ["নওগাঁ", "naogaon", "রাজশাহী"], ["চাঁপাইনবাবগঞ্জ", "chapainawabganj|chapai", "রাজশাহী"], ["পাবনা", "pabna", "রাজশাহী"], ["সিরাজগঞ্জ", "sirajganj", "রাজশাহী"], ["বগুড়া", "bogura|bogra", "রাজশাহী"], ["জয়পুরহাট", "joypurhat", "রাজশাহী"],
  ["খুলনা", "khulna", "খুলনা"], ["যশোর", "jashore|jessore", "খুলনা"], ["সাতক্ষীরা", "satkhira", "খুলনা"], ["বাগেরহাট", "bagerhat", "খুলনা"], ["নড়াইল", "narail", "খুলনা"], ["মাগুরা", "magura", "খুলনা"], ["ঝিনাইদহ", "jhenaidah", "খুলনা"], ["কুষ্টিয়া", "kushtia", "খুলনা"], ["চুয়াডাঙ্গা", "chuadanga", "খুলনা"], ["মেহেরপুর", "meherpur", "খুলনা"],
  ["বরিশাল", "barishal|barisal", "বরিশাল"], ["পটুয়াখালী", "patuakhali", "বরিশাল"], ["ভোলা", "bhola", "বরিশাল"], ["পিরোজপুর", "pirojpur", "বরিশাল"], ["বরগুনা", "barguna", "বরিশাল"], ["ঝালকাঠি", "jhalokati|jhalakati", "বরিশাল"],
  ["সিলেট", "sylhet", "সিলেট"], ["মৌলভীবাজার", "moulvibazar", "সিলেট"], ["হবিগঞ্জ", "habiganj", "সিলেট"], ["সুনামগঞ্জ", "sunamganj", "সিলেট"],
  ["রংপুর", "rangpur", "রংপুর"], ["দিনাজপুর", "dinajpur", "রংপুর"], ["ঠাকুরগাঁও", "thakurgaon", "রংপুর"], ["পঞ্চগড়", "panchagarh", "রংপুর"], ["নীলফামারী", "nilphamari", "রংপুর"], ["লালমনিরহাট", "lalmonirhat", "রংপুর"], ["কুড়িগ্রাম", "kurigram", "রংপুর"], ["গাইবান্ধা", "gaibandha", "রংপুর"],
  ["ময়মনসিংহ", "mymensingh", "ময়মনসিংহ"], ["জামালপুর", "jamalpur", "ময়মনসিংহ"], ["শেরপুর", "sherpur", "ময়মনসিংহ"], ["নেত্রকোনা", "netrokona|netrakona", "ময়মনসিংহ"],
];

/** [Bangla name, English name(s), capital (Bangla), capital (English)]. */
export const CAPITALS: readonly (readonly [string, string, string, string])[] = [
  ["ভারত", "india", "নয়াদিল্লি", "New Delhi"], ["পাকিস্তান", "pakistan", "ইসলামাবাদ", "Islamabad"], ["নেপাল", "nepal", "কাঠমান্ডু", "Kathmandu"], ["ভুটান", "bhutan", "থিম্পু", "Thimphu"], ["শ্রীলঙ্কা", "sri lanka", "শ্রী জয়বর্ধনেপুরা কোট্টে (বাণিজ্যিক রাজধানী কলম্বো)", "Sri Jayawardenepura Kotte (commercial capital Colombo)"], ["মালদ্বীপ", "maldives", "মালে", "Malé"], ["আফগানিস্তান", "afghanistan", "কাবুল", "Kabul"], ["মিয়ানমার", "myanmar|burma", "নেপিদো", "Naypyidaw"],
  ["চীন", "china", "বেইজিং", "Beijing"], ["জাপান", "japan", "টোকিও", "Tokyo"], ["দক্ষিণ কোরিয়া", "south korea", "সিউল", "Seoul"], ["উত্তর কোরিয়া", "north korea", "পিয়ংইয়াং", "Pyongyang"], ["থাইল্যান্ড", "thailand", "ব্যাংকক", "Bangkok"], ["মালয়েশিয়া", "malaysia", "কুয়ালালামপুর", "Kuala Lumpur"], ["সিঙ্গাপুর", "singapore", "সিঙ্গাপুর", "Singapore"], ["ইন্দোনেশিয়া", "indonesia", "জাকার্তা", "Jakarta"], ["ফিলিপাইন", "philippines", "ম্যানিলা", "Manila"], ["ভিয়েতনাম", "vietnam", "হ্যানয়", "Hanoi"], ["কম্বোডিয়া", "cambodia", "নমপেন", "Phnom Penh"], ["মঙ্গোলিয়া", "mongolia", "উলানবাটর", "Ulaanbaatar"],
  ["সৌদি আরব", "saudi", "রিয়াদ", "Riyadh"], ["সংযুক্ত আরব আমিরাত", "uae|emirates", "আবুধাবি", "Abu Dhabi"], ["কাতার", "qatar", "দোহা", "Doha"], ["কুয়েত", "kuwait", "কুয়েত সিটি", "Kuwait City"], ["ওমান", "oman", "মাসকাট", "Muscat"], ["বাহরাইন", "bahrain", "মানামা", "Manama"], ["ইরান", "iran", "তেহরান", "Tehran"], ["ইরাক", "iraq", "বাগদাদ", "Baghdad"], ["তুরস্ক", "turkey|türkiye", "আঙ্কারা", "Ankara"], ["মিশর", "egypt", "কায়রো", "Cairo"], ["জর্ডান", "jordan", "আম্মান", "Amman"], ["সিরিয়া", "syria", "দামেস্ক", "Damascus"], ["লেবানন", "lebanon", "বৈরুত", "Beirut"],
  ["যুক্তরাষ্ট্র", "united states|usa|america", "ওয়াশিংটন ডিসি", "Washington, D.C."], ["কানাডা", "canada", "অটোয়া", "Ottawa"], ["মেক্সিকো", "mexico", "মেক্সিকো সিটি", "Mexico City"], ["ব্রাজিল", "brazil", "ব্রাসিলিয়া", "Brasília"], ["আর্জেন্টিনা", "argentina", "বুয়েনস আইরেস", "Buenos Aires"], ["চিলি", "chile", "সান্তিয়াগো", "Santiago"], ["কিউবা", "cuba", "হাভানা", "Havana"],
  ["যুক্তরাজ্য", "united kingdom|\\buk\\b|britain|england", "লন্ডন", "London"], ["ফ্রান্স", "france", "প্যারিস", "Paris"], ["জার্মানি", "germany", "বার্লিন", "Berlin"], ["ইতালি", "italy", "রোম", "Rome"], ["স্পেন", "spain", "মাদ্রিদ", "Madrid"], ["পর্তুগাল", "portugal", "লিসবন", "Lisbon"], ["নেদারল্যান্ডস", "netherlands|holland", "আমস্টারডাম", "Amsterdam"], ["বেলজিয়াম", "belgium", "ব্রাসেলস", "Brussels"], ["সুইজারল্যান্ড", "switzerland", "বার্ন", "Bern"], ["সুইডেন", "sweden", "স্টকহোম", "Stockholm"], ["নরওয়ে", "norway", "অসলো", "Oslo"], ["ডেনমার্ক", "denmark", "কোপেনহেগেন", "Copenhagen"], ["ফিনল্যান্ড", "finland", "হেলসিংকি", "Helsinki"], ["রাশিয়া", "russia", "মস্কো", "Moscow"], ["ইউক্রেন", "ukraine", "কিয়েভ", "Kyiv"], ["পোল্যান্ড", "poland", "ওয়ারশ", "Warsaw"], ["গ্রিস", "greece", "এথেন্স", "Athens"], ["আয়ারল্যান্ড", "ireland", "ডাবলিন", "Dublin"], ["অস্ট্রিয়া", "austria", "ভিয়েনা", "Vienna"],
  ["অস্ট্রেলিয়া", "australia", "ক্যানবেরা", "Canberra"], ["নিউজিল্যান্ড", "new zealand", "ওয়েলিংটন", "Wellington"], ["দক্ষিণ আফ্রিকা", "south africa", "প্রিটোরিয়া (প্রশাসনিক)", "Pretoria (administrative)"], ["নাইজেরিয়া", "nigeria", "আবুজা", "Abuja"], ["কেনিয়া", "kenya", "নাইরোবি", "Nairobi"], ["ইথিওপিয়া", "ethiopia", "আদ্দিস আবাবা", "Addis Ababa"], ["মরক্কো", "morocco", "রাবাত", "Rabat"], ["আলজেরিয়া", "algeria", "আলজিয়ার্স", "Algiers"],
];

/** [atomic number, symbol, Bangla name, English name]. */
export const ELEMENTS: readonly (readonly [number, string, string, string])[] = [
  [1, "H", "হাইড্রোজেন", "hydrogen"], [2, "He", "হিলিয়াম", "helium"], [3, "Li", "লিথিয়াম", "lithium"], [4, "Be", "বেরিলিয়াম", "beryllium"], [5, "B", "বোরন", "boron"], [6, "C", "কার্বন", "carbon"], [7, "N", "নাইট্রোজেন", "nitrogen"], [8, "O", "অক্সিজেন", "oxygen"], [9, "F", "ফ্লোরিন", "fluorine"], [10, "Ne", "নিয়ন", "neon"],
  [11, "Na", "সোডিয়াম", "sodium"], [12, "Mg", "ম্যাগনেসিয়াম", "magnesium"], [13, "Al", "অ্যালুমিনিয়াম", "aluminium"], [14, "Si", "সিলিকন", "silicon"], [15, "P", "ফসফরাস", "phosphorus"], [16, "S", "সালফার", "sulfur|sulphur"], [17, "Cl", "ক্লোরিন", "chlorine"], [18, "Ar", "আর্গন", "argon"], [19, "K", "পটাশিয়াম", "potassium"], [20, "Ca", "ক্যালসিয়াম", "calcium"],
  [21, "Sc", "স্ক্যান্ডিয়াম", "scandium"], [22, "Ti", "টাইটানিয়াম", "titanium"], [23, "V", "ভ্যানাডিয়াম", "vanadium"], [24, "Cr", "ক্রোমিয়াম", "chromium"], [25, "Mn", "ম্যাঙ্গানিজ", "manganese"], [26, "Fe", "লোহা (আয়রন)", "iron"], [27, "Co", "কোবাল্ট", "cobalt"], [28, "Ni", "নিকেল", "nickel"], [29, "Cu", "তামা (কপার)", "copper"], [30, "Zn", "দস্তা (জিংক)", "zinc"],
  [35, "Br", "ব্রোমিন", "bromine"], [47, "Ag", "রুপা (সিলভার)", "silver"], [50, "Sn", "টিন", "tin"], [53, "I", "আয়োডিন", "iodine"], [78, "Pt", "প্লাটিনাম", "platinum"], [79, "Au", "সোনা (গোল্ড)", "gold"], [80, "Hg", "পারদ (মার্কারি)", "mercury"], [82, "Pb", "সিসা (লেড)", "lead"], [92, "U", "ইউরেনিয়াম", "uranium"],
];

/** [what, Bangla keys, English keys, Bangla answer, English answer]. */
export const INVENTIONS: readonly (readonly [string, string, string, string, string])[] = [
  ["telephone", "টেলিফোন", "telephone", "টেলিফোন আবিষ্কার করেন আলেকজান্ডার গ্রাহাম বেল, ১৮৭৬ সালে।", "Alexander Graham Bell invented the telephone in 1876."],
  ["bulb", "বৈদ্যুতিক বাতি|বাল্ব", "light ?bulb", "ব্যবহারযোগ্য বৈদ্যুতিক বাল্ব তৈরি করেন টমাস আলভা এডিসন, ১৮৭৯ সালে।", "Thomas Edison made the first practical light bulb in 1879."],
  ["radio", "রেডিও|বেতার", "radio", "রেডিও আবিষ্কারের কৃতিত্ব সাধারণত গুগলিয়েলমো মার্কনিকে দেওয়া হয় (১৮৯৫); বেতার তরঙ্গ নিয়ে জগদীশচন্দ্র বসুরও অগ্রণী কাজ আছে।", "Guglielmo Marconi is usually credited with the radio (1895); Jagadish Chandra Bose did pioneering radio-wave work too."],
  ["airplane", "উড়োজাহাজ|বিমান|এরোপ্লেন", "aeroplane|airplane", "প্রথম সফল উড়োজাহাজ ওড়ান রাইট ভ্রাতৃদ্বয় (উইলবার ও অরভিল রাইট), ১৯০৩ সালে।", "The Wright brothers flew the first successful aeroplane in 1903."],
  ["penicillin", "পেনিসিলিন", "penicillin", "পেনিসিলিন আবিষ্কার করেন আলেকজান্ডার ফ্লেমিং, ১৯২৮ সালে — প্রথম অ্যান্টিবায়োটিক।", "Alexander Fleming discovered penicillin, the first antibiotic, in 1928."],
  ["television", "টেলিভিশন", "television", "টেলিভিশনের অন্যতম উদ্ভাবক জন লগি বেয়ার্ড (১৯২৬)।", "John Logie Baird demonstrated television in 1926."],
  ["computer", "কম্পিউটারের জনক|কম্পিউটার আবিষ্কার", "father of (the )?computer|invented the computer", "কম্পিউটারের জনক চার্লস ব্যাবেজ; তিনি ১৮৩০-এর দশকে অ্যানালিটিক্যাল ইঞ্জিনের নকশা করেন।", "Charles Babbage, who designed the Analytical Engine in the 1830s, is the father of the computer."],
  ["www", "ওয়ার্ল্ড ওয়াইড ওয়েব|www", "world wide web|\\bwww\\b", "ওয়ার্ল্ড ওয়াইড ওয়েব উদ্ভাবন করেন টিম বার্নার্স-লি, ১৯৮৯ সালে।", "Tim Berners-Lee invented the World Wide Web in 1989."],
  ["steam_engine", "বাষ্পীয় ইঞ্জিন|স্টিম ইঞ্জিন", "steam engine", "বাষ্পীয় ইঞ্জিনকে কার্যকর ও জনপ্রিয় করেন জেমস ওয়াট (১৭৬৯)।", "James Watt made the steam engine efficient (1769)."],
  ["printing", "ছাপাখানা|মুদ্রণযন্ত্র", "printing press", "চলমান অক্ষরের ছাপাখানা আবিষ্কার করেন ইয়োহানেস গুটেনবার্গ, ১৪৪০ সালের দিকে।", "Johannes Gutenberg invented the movable-type printing press around 1440."],
  ["dynamite", "ডিনামাইট", "dynamite", "ডিনামাইট আবিষ্কার করেন আলফ্রেড নোবেল (১৮৬৭); তাঁর উইল অনুযায়ীই নোবেল পুরস্কার চালু হয়।", "Alfred Nobel invented dynamite (1867); the Nobel Prizes come from his will."],
  ["vaccine", "টিকা আবিষ্কার|ভ্যাকসিন আবিষ্কার|গুটিবসন্ত", "smallpox vaccine|first vaccine", "প্রথম টিকা (গুটিবসন্তের) আবিষ্কার করেন এডওয়ার্ড জেনার, ১৭৯৬ সালে।", "Edward Jenner created the first vaccine (smallpox) in 1796."],
  ["xray", "এক্স রে|এক্স-রে|এক্সরে", "x-?ray", "এক্স-রে আবিষ্কার করেন উইলহেলম রন্টজেন, ১৮৯৫ সালে।", "Wilhelm Röntgen discovered X-rays in 1895."],
  ["electron", "ইলেকট্রন আবিষ্কার", "discovered the electron", "ইলেকট্রন আবিষ্কার করেন জে. জে. থমসন, ১৮৯৭ সালে।", "J. J. Thomson discovered the electron in 1897."],
  ["proton", "প্রোটন আবিষ্কার", "discovered the proton", "প্রোটন আবিষ্কার করেন আর্নেস্ট রাদারফোর্ড (১৯১৭–১৯)।", "Ernest Rutherford discovered the proton (1917–19)."],
  ["neutron", "নিউট্রন আবিষ্কার", "discovered the neutron", "নিউট্রন আবিষ্কার করেন জেমস চ্যাডউইক, ১৯৩২ সালে।", "James Chadwick discovered the neutron in 1932."],
  ["radium", "রেডিয়াম|তেজস্ক্রিয়তা", "radium|radioactivity", "তেজস্ক্রিয়তা আবিষ্কার করেন অঁরি বেকরেল (১৮৯৬); রেডিয়াম ও পোলোনিয়াম আবিষ্কার করেন মেরি ও পিয়েরে কুরি। মেরি কুরি দুবার নোবেল পান।", "Henri Becquerel discovered radioactivity (1896); Marie and Pierre Curie discovered radium and polonium, and Marie Curie won two Nobel Prizes."],
  ["blood_circulation", "রক্ত সঞ্চালন", "blood circulation", "রক্ত সঞ্চালন পদ্ধতি আবিষ্কার করেন উইলিয়াম হার্ভে (১৬২৮)।", "William Harvey described blood circulation in 1628."],
  ["telescope", "দূরবীক্ষণ|টেলিস্কোপ", "telescope", "দূরবীক্ষণ যন্ত্র দিয়ে আকাশ পর্যবেক্ষণ প্রথম জনপ্রিয় করেন গ্যালিলিও গ্যালিলি (১৬০৯); তিনি বৃহস্পতির চারটি বড় উপগ্রহ আবিষ্কার করেন।", "Galileo Galilei first turned the telescope on the sky (1609) and found Jupiter's four big moons."],
  ["microscope", "অণুবীক্ষণ|মাইক্রোস্কোপ", "microscope", "অণুবীক্ষণ যন্ত্রে প্রথম জীবাণু দেখেন অ্যান্টনি ভ্যান লিউয়েনহুক (১৬৭০-এর দশক), তাঁকে \"অণুজীববিজ্ঞানের জনক\" বলা হয়।", "Antonie van Leeuwenhoek first saw microbes with his microscopes in the 1670s — the father of microbiology."],
  ["gravity_law", "মহাকর্ষ সূত্র কে|অভিকর্ষ কে আবিষ্কার", "who discovered gravity", "মহাকর্ষ সূত্র দেন স্যার আইজ্যাক নিউটন, ১৬৮৭ সালে।", "Sir Isaac Newton gave the law of gravitation in 1687."],
  ["relativity", "আপেক্ষিকতা", "relativity", "আপেক্ষিকতা তত্ত্ব দেন আলবার্ট আইনস্টাইন: বিশেষ আপেক্ষিকতা ১৯০৫, সাধারণ আপেক্ষিকতা ১৯১৫।", "Albert Einstein: special relativity in 1905, general relativity in 1915."],
];

/** [Bangla keys, English keys, Bangla meaning, English meaning]. */
export const ABBREVIATIONS: readonly (readonly [string, string, string, string])[] = [
  ["ইউনেস্কো", "unesco", "UNESCO: United Nations Educational, Scientific and Cultural Organization (জাতিসংঘের শিক্ষা, বিজ্ঞান ও সংস্কৃতি সংস্থা), সদর দপ্তর প্যারিস।", "United Nations Educational, Scientific and Cultural Organization (Paris)."],
  ["ইউনিসেফ", "unicef", "UNICEF: United Nations Children's Fund (জাতিসংঘ শিশু তহবিল), সদর দপ্তর নিউইয়র্ক।", "United Nations Children's Fund (New York)."],
  ["ডব্লিউএইচও|বিশ্ব স্বাস্থ্য সংস্থা", "\\bwho\\b stand|world health organi", "WHO: World Health Organization (বিশ্ব স্বাস্থ্য সংস্থা), সদর দপ্তর জেনেভা।", "World Health Organization (Geneva)."],
  ["আইএলও", "\\bilo\\b", "ILO: International Labour Organization (আন্তর্জাতিক শ্রম সংস্থা), সদর দপ্তর জেনেভা।", "International Labour Organization (Geneva)."],
  ["ফাও|এফএও", "\\bfao\\b", "FAO: Food and Agriculture Organization (খাদ্য ও কৃষি সংস্থা), সদর দপ্তর রোম।", "Food and Agriculture Organization (Rome)."],
  ["আইএমএফ", "\\bimf\\b", "IMF: International Monetary Fund (আন্তর্জাতিক মুদ্রা তহবিল), সদর দপ্তর ওয়াশিংটন ডিসি।", "International Monetary Fund (Washington, D.C.)."],
  ["বিশ্বব্যাংক", "world bank", "বিশ্বব্যাংক (World Bank), সদর দপ্তর ওয়াশিংটন ডিসি; উন্নয়নশীল দেশকে ঋণ ও সহায়তা দেয়।", "The World Bank (Washington, D.C.) lends to developing countries."],
  ["এডিবি", "\\badb\\b|asian development bank", "ADB: Asian Development Bank (এশীয় উন্নয়ন ব্যাংক), সদর দপ্তর ম্যানিলা।", "Asian Development Bank (Manila)."],
  ["ন্যাটো", "nato", "NATO: North Atlantic Treaty Organization (উত্তর আটলান্টিক চুক্তি সংস্থা), সদর দপ্তর ব্রাসেলস।", "North Atlantic Treaty Organization (Brussels)."],
  ["আসিয়ান", "asean", "ASEAN: Association of Southeast Asian Nations, সদর দপ্তর জাকার্তা।", "Association of Southeast Asian Nations (Jakarta)."],
  ["ওআইসি", "\\boic\\b", "OIC: Organisation of Islamic Cooperation (ইসলামি সহযোগিতা সংস্থা), সদর দপ্তর জেদ্দা।", "Organisation of Islamic Cooperation (Jeddah)."],
  ["বিমসটেক", "bimstec", "BIMSTEC: Bay of Bengal Initiative for Multi-Sectoral Technical and Economic Cooperation; সচিবালয় ঢাকায়।", "Bay of Bengal Initiative for Multi-Sectoral Technical and Economic Cooperation; secretariat in Dhaka."],
  ["ইউরোপীয় ইউনিয়ন|ইইউ", "european union|\\beu\\b", "EU: European Union (ইউরোপীয় ইউনিয়ন), প্রধান কার্যালয় ব্রাসেলস।", "European Union (Brussels)."],
  ["নাসা", "nasa", "NASA: National Aeronautics and Space Administration — যুক্তরাষ্ট্রের মহাকাশ সংস্থা।", "National Aeronautics and Space Administration — the US space agency."],
  ["জিডিপি", "\\bgdp\\b", "GDP: Gross Domestic Product (মোট দেশজ উৎপাদন) — এক বছরে দেশের ভেতরে উৎপাদিত সব পণ্য ও সেবার মোট বাজারমূল্য।", "Gross Domestic Product — the total market value of goods and services produced in a country in a year."],
  ["এসডিজি|টেকসই উন্নয়ন", "\\bsdg|sustainable development goals", "SDG: Sustainable Development Goals (টেকসই উন্নয়ন লক্ষ্যমাত্রা) — জাতিসংঘের ১৭টি লক্ষ্য, ২০৩০ সালের মধ্যে অর্জনের কথা।", "Sustainable Development Goals — the UN's 17 goals for 2030."],
  ["ব্র্যাক", "\\bbrac\\b", "BRAC বাংলাদেশভিত্তিক পৃথিবীর অন্যতম বড় উন্নয়ন সংস্থা, প্রতিষ্ঠাতা স্যার ফজলে হাসান আবেদ (১৯৭২)।", "BRAC, one of the world's largest development organisations, founded in Bangladesh by Sir Fazle Hasan Abed (1972)."],
  ["বিসিএস", "\\bbcs\\b", "BCS: Bangladesh Civil Service (বাংলাদেশ সিভিল সার্ভিস) — সরকারি প্রথম শ্রেণির চাকরির পরীক্ষা নেয় বাংলাদেশ সরকারি কর্ম কমিশন (পিএসসি)। ধাপ: প্রিলিমিনারি, লিখিত ও মৌখিক পরীক্ষা।", "Bangladesh Civil Service — the Public Service Commission runs its exam: preliminary, written and viva."],
  ["পিএসসি", "\\bpsc\\b stand|public service commission", "PSC: Public Service Commission (সরকারি কর্ম কমিশন) — বিসিএসসহ সরকারি নিয়োগ পরীক্ষা নেয়।", "Public Service Commission — runs BCS and other government recruitment."],
  ["এনজিও", "\\bngo\\b", "NGO: Non-Governmental Organization (বেসরকারি সংস্থা)।", "Non-Governmental Organization."],
  ["ইমেইল|ই-মেইল", "e-?mail stand", "E-mail: Electronic Mail (ইলেকট্রনিক ডাক)।", "Electronic mail."],
  ["সিপিইউ", "\\bcpu\\b", "CPU: Central Processing Unit (কেন্দ্রীয় প্রক্রিয়াকরণ অংশ) — কম্পিউটারের মস্তিষ্ক।", "Central Processing Unit — the computer's brain."],
  ["ইউএসবি", "\\busb\\b", "USB: Universal Serial Bus।", "Universal Serial Bus."],
  ["জিপিএস", "\\bgps\\b", "GPS: Global Positioning System — উপগ্রহের সাহায্যে অবস্থান নির্ণয়।", "Global Positioning System — finding a location by satellite."],
  ["এটিএম", "\\batm\\b", "ATM: Automated Teller Machine (স্বয়ংক্রিয় টাকা তোলার যন্ত্র)।", "Automated Teller Machine."],
  ["ওটিপি", "\\botp\\b", "OTP: One-Time Password (এককালীন পাসওয়ার্ড)। OTP কখনো কাউকে বলবেন না।", "One-Time Password — never share it with anyone."],
  ["পিডিএফ", "\\bpdf\\b stand", "PDF: Portable Document Format।", "Portable Document Format."],
  ["জিপিএ", "\\bgpa\\b", "GPA: Grade Point Average (গ্রেড পয়েন্ট গড়)। এসএসসি-এইচএসসিতে সর্বোচ্চ ৫.০০; নির্দেশনার টুলসে জিপিএ ক্যালকুলেটর আছে।", "Grade Point Average — 5.00 is the top in SSC and HSC; Nirdeshona's tools include a GPA calculator."],
];

/** Bangla opposite words: [word, opposite]. */
export const OPPOSITES: readonly (readonly [string, string])[] = [
  ["আলো", "অন্ধকার"], ["দিন", "রাত"], ["সুখ", "দুঃখ"], ["ধনী", "দরিদ্র"], ["উন্নতি", "অবনতি"], ["আদি", "অন্ত"], ["আয়", "ব্যয়"], ["আস্তিক", "নাস্তিক"], ["উদয়", "অস্ত"], ["উত্তম", "অধম"],
  ["উপকার", "অপকার"], ["কঠিন", "সহজ"], ["কৃতজ্ঞ", "কৃতঘ্ন"], ["গরম", "ঠান্ডা"], ["গ্রহণ", "বর্জন"], ["জয়", "পরাজয়"], ["জীবন", "মৃত্যু"], ["জ্ঞানী", "মূর্খ"], ["তিক্ত", "মধুর"], ["দীর্ঘ", "হ্রস্ব"],
  ["নবীন", "প্রবীণ"], ["নিন্দা", "প্রশংসা"], ["পাপ", "পুণ্য"], ["পূর্ণ", "শূন্য"], ["প্রকাশ্য", "গোপন"], ["প্রাচীন", "আধুনিক"], ["বন্ধু", "শত্রু"], ["বিজয়", "পরাজয়"], ["ভালো", "মন্দ"], ["মিলন", "বিরহ"],
  ["মুক্ত", "বদ্ধ"], ["রাজা", "প্রজা"], ["লাভ", "ক্ষতি"], ["শিক্ষিত", "অশিক্ষিত"], ["সত্য", "মিথ্যা"], ["সৎ", "অসৎ"], ["সবল", "দুর্বল"], ["সরল", "জটিল"], ["সুন্দর", "কুৎসিত"], ["স্বাধীন", "পরাধীন"],
  ["হ্যাঁ", "না"], ["আকাশ", "পাতাল"], ["অগ্রজ", "অনুজ"], ["অনুরাগ", "বিরাগ"], ["আবির্ভাব", "তিরোভাব"], ["আমদানি", "রপ্তানি"], ["ইহলোক", "পরলোক"], ["উত্থান", "পতন"], ["একতা", "বিভেদ"], ["কোমল", "কঠোর"],
  ["ক্ষুদ্র", "বৃহৎ"], ["খাঁটি", "ভেজাল"], ["ঘাত", "প্রতিঘাত"], ["দাতা", "গ্রহীতা"], ["দুর্লভ", "সুলভ"], ["নিরক্ষর", "সাক্ষর"], ["প্রত্যক্ষ", "পরোক্ষ"], ["বাদী", "বিবাদী"], ["স্থাবর", "অস্থাবর"], ["স্বদেশ", "বিদেশ"],
];
