/** One blog post in both languages: the Bangla original and its English version (human translation). */
export type BlogPair = {
  category: string;
  slug: string;
  bn: { title: string; excerpt: string; body: string };
  en: { title: string; excerpt: string; body: string };
};
