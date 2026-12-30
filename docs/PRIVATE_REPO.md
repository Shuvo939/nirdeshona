# Making the repository private

Shuvo does this, before the first course is made Pro. The admin reminds of it: on a built-in course's form as soon as "Mixed" or
"Pro" is chosen, and in the launch checklist (`lib/admin/repo.ts` looks at the repository as a stranger would).

## ধাপ (শুভর জন্য)
1. আগে টাকা দেওয়ার ব্যবস্থা দেখুন: GitHub → ডান পাশে ছবি → **Settings → Billing and licensing**। কার্ড যোগ করুন, আর **Budgets and alerts**-এ Actions-এর জন্য মাসিক সীমা দিন (যেমন $২৫)। কার্ড না থাকলে মাসের ফ্রি মিনিট শেষ হলে টেস্ট ও ডিপ্লয় থেমে যাবে।
2. repo খুলুন → **Settings → General** → একদম নিচে **Danger Zone → Change visibility → Make private** → repo-র নাম লিখে নিশ্চিত করুন।
3. **Actions** ট্যাবে গিয়ে "Deploy to Cloudflare" একবার হাতে চালান। সবুজ হলে সব ঠিক।
4. অ্যাডমিনে **Launch checklist** খুলুন: "The GitHub repository is private" সবুজ হবে (সর্বোচ্চ ১৫ মিনিট পর)।
5. এরপর কোর্সের Access বদলে Mixed বা Pro করুন।

## কী বদলাবে
| বিষয় | এখন (public) | private হলে |
|---|---|---|
| পাঠ, উত্তর ও কোড | সবাই পড়তে পারে | শুধু আপনি ও যাদের যোগ করবেন |
| GitHub-এর মিনিট | ফ্রি, সীমাহীন | Free প্ল্যানে মাসে ২,০০০, Pro-তে ৩,০০০; তারপর প্রতি মিনিট $0.006 |
| মেশিন | ৪ CPU, ১৬ GB | ২ CPU, ৮ GB: টেস্ট ও build ধীর হবে |
| শাখা রক্ষার নিয়ম (branch protection) | ফ্রি | শুধু GitHub Pro বা তার উপরে |
| সাইট, ডাটাবেজ, গোপন চাবি, ডিপ্লয় | যেমন আছে | একই, কিছু বদলাতে হবে না |

## যা মনে রাখবেন
- এতদিন public ছিল, তাই কেউ আগে কপি বা fork করে থাকলে সেটা তার কাছে থাকবে। public repo private করলে তার public fork-গুলো আলাদা হয়ে public-ই থাকে। প্রো করার আগে fork আছে কি না দেখুন: repo-র **Insights → Forks**।
- git ইতিহাসে পুরোনো পাঠ থেকে যায়। private করলে সেটাও আর দেখা যায় না, ইতিহাস মুছতে হবে না।
- গোপন চাবির খোঁজের ফল: `docs/FOR_SHUVO.md`।

