import type { ShelfMsg } from "@/lib/browser/pdf-shelf";
import type { Locale } from "@/lib/i18n/config";

/* A short PDF of ours (public/samples, made by scripts/dev/sample-pdf.mts) with a finished conversation, so anyone can try the pages, the search and the way from an answer to its place. */

const bn: ShelfMsg[] = [
  { role: "user", text: "আলোক পর্যায় আর অন্ধকার পর্যায়ের মধ্যে পার্থক্য কী?" },
  {
    role: "assistant",
    text: "- **আলোক পর্যায়** ঘটে থাইলাকয়েডে, আর আলো লাগেই। এখানে পানি ভেঙে অক্সিজেন বের হয় এবং ATP ও NADPH তৈরি হয় (পৃষ্ঠা ২)।\n- **অন্ধকার পর্যায়** ঘটে স্ট্রোমায়, আলো সরাসরি লাগে না। আগের পর্যায়ের ATP ও NADPH দিয়ে কার্বন ডাই-অক্সাইড থেকে শর্করা তৈরি হয় (পৃষ্ঠা ২)।",
    pages: [2],
  },
  { role: "user", text: "মূল সংজ্ঞা, পৃষ্ঠা ১–২" },
  {
    role: "assistant",
    job: "terms",
    text: "সালোকসংশ্লেষণ বোঝার জন্য দরকারি শব্দগুলো।",
    items: [
      { front: "সালোকসংশ্লেষণ", back: "যে প্রক্রিয়ায় সবুজ উদ্ভিদ সূর্যের আলো, পানি ও কার্বন ডাই-অক্সাইড ব্যবহার করে শর্করাজাতীয় খাদ্য তৈরি করে।", page: 1 },
      { front: "ক্লোরোফিল", back: "পাতার সবুজ রঞ্জক, যা সূর্যের আলো শোষণ করে।", page: 1 },
      { front: "ফটোলাইসিস", back: "আলোর শক্তিতে পানির অণু ভেঙে যাওয়া। এতে অক্সিজেন বের হয়।", page: 2 },
    ],
  },
];

const en: ShelfMsg[] = [
  { role: "user", text: "What is the difference between the light and the dark stage?" },
  {
    role: "assistant",
    text: "- The **light stage** happens in the thylakoids and needs light. Water is split, oxygen is given off, and ATP and NADPH are made (page 2).\n- The **dark stage** happens in the stroma and doesn't need light directly. It uses that ATP and NADPH to make sugar from carbon dioxide (page 2).",
    pages: [2],
  },
  { role: "user", text: "Key definitions, page 1–2" },
  {
    role: "assistant",
    job: "terms",
    text: "The words you need to understand photosynthesis.",
    items: [
      { front: "Photosynthesis", back: "The process by which green plants make sugar from water and carbon dioxide using sunlight.", page: 1 },
      { front: "Chlorophyll", back: "The green pigment of leaves, which takes in sunlight.", page: 1 },
      { front: "Photolysis", back: "The splitting of water by the energy of light. It gives off oxygen.", page: 2 },
    ],
  },
];

export const pdfExample = (lang: Locale): { file: string; name: string; msgs: ShelfMsg[] } => (lang === "bn" ? { file: "/samples/photosynthesis-bn.pdf", name: "সালোকসংশ্লেষণ.pdf", msgs: bn } : { file: "/samples/photosynthesis-en.pdf", name: "Photosynthesis.pdf", msgs: en });
