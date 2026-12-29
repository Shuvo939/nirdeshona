import ArticlePage, { generateMetadata as articleMetadata } from "@/app/[lang]/(site)/[section]/[category]/[slug]/page";

/** A blog post: the shared article page, inside the community shell. */
export const revalidate = 86400;

// Made on the first visit, then kept (see the article page).
export function generateStaticParams() {
  return [];
}

type Props = PageProps<"/[lang]/blog/[category]/[slug]">;
const asArticle = (p: Props) => ({ ...p, params: p.params.then((v) => ({ ...v, section: "blog" })) });

export function generateMetadata(p: Props) {
  return articleMetadata(asArticle(p));
}

export default function BlogPostPage(p: Props) {
  return ArticlePage(asArticle(p));
}
