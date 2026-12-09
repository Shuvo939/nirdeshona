import SectionPage, { generateMetadata as sectionMetadata } from "@/app/[lang]/(site)/[section]/page";

/** The blog feed: the shared section page (it renders BlogHome for "blog"), inside the community shell. */
export const revalidate = 86400;

type Props = PageProps<"/[lang]/blog">;
const asSection = (p: Props) => ({ ...p, params: p.params.then((v) => ({ ...v, section: "blog" })) });

export function generateMetadata(p: Props) {
  return sectionMetadata(asSection(p));
}

export default function BlogPage(p: Props) {
  return SectionPage(asSection(p));
}
