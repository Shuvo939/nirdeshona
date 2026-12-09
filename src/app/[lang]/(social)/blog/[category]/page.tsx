import CategoryPage, { generateMetadata as categoryMetadata } from "@/app/[lang]/(site)/[section]/[category]/page";

/** A blog topic: the shared category page, inside the community shell. */
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

type Props = PageProps<"/[lang]/blog/[category]">;
const asCategory = (p: Props) => ({ ...p, params: p.params.then((v) => ({ ...v, section: "blog" })) });

export function generateMetadata(p: Props) {
  return categoryMetadata(asCategory(p));
}

export default function BlogTopicPage(p: Props) {
  return CategoryPage(asCategory(p));
}
