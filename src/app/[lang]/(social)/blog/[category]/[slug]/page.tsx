import ArticlePage, { generateMetadata as articleMetadata } from "@/app/[lang]/(site)/[section]/[category]/[slug]/page";
import { publishedArticlePaths } from "@/lib/content/queries";

/** A blog post: the shared article page, inside the community shell. */
export const revalidate = 86400;

export async function generateStaticParams({ params }: { params: { lang: string } }) {
  return (await publishedArticlePaths()).filter((p) => p.lang === params.lang && p.section === "blog").map(({ category, slug }) => ({ category, slug }));
}

type Props = PageProps<"/[lang]/blog/[category]/[slug]">;
const asArticle = (p: Props) => ({ ...p, params: p.params.then((v) => ({ ...v, section: "blog" })) });

export function generateMetadata(p: Props) {
  return articleMetadata(asArticle(p));
}

export default function BlogPostPage(p: Props) {
  return ArticlePage(asArticle(p));
}
