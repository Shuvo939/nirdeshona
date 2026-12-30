import { KitPlayer } from "@/components/course-kit/pages/player";
import { kitContent } from "@/lib/course-kit/all";

export default async function EnglishFirstLayout({ children, params }: LayoutProps<"/[lang]/english-1st">) {
  const { lang } = await params;
  return <KitPlayer course={await kitContent("eng1")} lang={lang} topics={["sub:english", "lvl:hsc"]}>{children}</KitPlayer>;
}
