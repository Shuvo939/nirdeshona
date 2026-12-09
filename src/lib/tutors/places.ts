/** Bangladesh's 64 districts, grouped by division (slug, Bangla, English). */
export const DISTRICTS = [
  // Dhaka
  ["dhaka", "ঢাকা", "Dhaka"],
  ["gazipur", "গাজীপুর", "Gazipur"],
  ["narayanganj", "নারায়ণগঞ্জ", "Narayanganj"],
  ["narsingdi", "নরসিংদী", "Narsingdi"],
  ["manikganj", "মানিকগঞ্জ", "Manikganj"],
  ["munshiganj", "মুন্সীগঞ্জ", "Munshiganj"],
  ["tangail", "টাঙ্গাইল", "Tangail"],
  ["kishoreganj", "কিশোরগঞ্জ", "Kishoreganj"],
  ["faridpur", "ফরিদপুর", "Faridpur"],
  ["gopalganj", "গোপালগঞ্জ", "Gopalganj"],
  ["madaripur", "মাদারীপুর", "Madaripur"],
  ["rajbari", "রাজবাড়ী", "Rajbari"],
  ["shariatpur", "শরীয়তপুর", "Shariatpur"],
  // Chattogram
  ["chattogram", "চট্টগ্রাম", "Chattogram"],
  ["coxs-bazar", "কক্সবাজার", "Cox's Bazar"],
  ["cumilla", "কুমিল্লা", "Cumilla"],
  ["feni", "ফেনী", "Feni"],
  ["noakhali", "নোয়াখালী", "Noakhali"],
  ["lakshmipur", "লক্ষ্মীপুর", "Lakshmipur"],
  ["chandpur", "চাঁদপুর", "Chandpur"],
  ["brahmanbaria", "ব্রাহ্মণবাড়িয়া", "Brahmanbaria"],
  ["rangamati", "রাঙ্গামাটি", "Rangamati"],
  ["khagrachhari", "খাগড়াছড়ি", "Khagrachhari"],
  ["bandarban", "বান্দরবান", "Bandarban"],
  // Rajshahi
  ["rajshahi", "রাজশাহী", "Rajshahi"],
  ["bogura", "বগুড়া", "Bogura"],
  ["pabna", "পাবনা", "Pabna"],
  ["sirajganj", "সিরাজগঞ্জ", "Sirajganj"],
  ["natore", "নাটোর", "Natore"],
  ["naogaon", "নওগাঁ", "Naogaon"],
  ["chapainawabganj", "চাঁপাইনবাবগঞ্জ", "Chapainawabganj"],
  ["joypurhat", "জয়পুরহাট", "Joypurhat"],
  // Khulna
  ["khulna", "খুলনা", "Khulna"],
  ["jashore", "যশোর", "Jashore"],
  ["satkhira", "সাতক্ষীরা", "Satkhira"],
  ["bagerhat", "বাগেরহাট", "Bagerhat"],
  ["kushtia", "কুষ্টিয়া", "Kushtia"],
  ["jhenaidah", "ঝিনাইদহ", "Jhenaidah"],
  ["magura", "মাগুরা", "Magura"],
  ["narail", "নড়াইল", "Narail"],
  ["chuadanga", "চুয়াডাঙ্গা", "Chuadanga"],
  ["meherpur", "মেহেরপুর", "Meherpur"],
  // Barishal
  ["barishal", "বরিশাল", "Barishal"],
  ["patuakhali", "পটুয়াখালী", "Patuakhali"],
  ["bhola", "ভোলা", "Bhola"],
  ["pirojpur", "পিরোজপুর", "Pirojpur"],
  ["barguna", "বরগুনা", "Barguna"],
  ["jhalokati", "ঝালকাঠি", "Jhalokati"],
  // Sylhet
  ["sylhet", "সিলেট", "Sylhet"],
  ["moulvibazar", "মৌলভীবাজার", "Moulvibazar"],
  ["habiganj", "হবিগঞ্জ", "Habiganj"],
  ["sunamganj", "সুনামগঞ্জ", "Sunamganj"],
  // Rangpur
  ["rangpur", "রংপুর", "Rangpur"],
  ["dinajpur", "দিনাজপুর", "Dinajpur"],
  ["kurigram", "কুড়িগ্রাম", "Kurigram"],
  ["gaibandha", "গাইবান্ধা", "Gaibandha"],
  ["nilphamari", "নীলফামারী", "Nilphamari"],
  ["lalmonirhat", "লালমনিরহাট", "Lalmonirhat"],
  ["thakurgaon", "ঠাকুরগাঁও", "Thakurgaon"],
  ["panchagarh", "পঞ্চগড়", "Panchagarh"],
  // Mymensingh
  ["mymensingh", "ময়মনসিংহ", "Mymensingh"],
  ["jamalpur", "জামালপুর", "Jamalpur"],
  ["netrokona", "নেত্রকোণা", "Netrokona"],
  ["sherpur", "শেরপুর", "Sherpur"],
] as const;

export type District = (typeof DISTRICTS)[number][0];
export const DISTRICT_SLUGS = DISTRICTS.map((d) => d[0]) as unknown as readonly [District, ...District[]];

export function districtName(slug: string | null | undefined, locale: "bn" | "en"): string {
  const d = DISTRICTS.find((x) => x[0] === slug);
  return d ? (locale === "bn" ? d[1] : d[2]) : (slug ?? "");
}
