import { KitPlayer } from "@/components/course-kit/pages/player";
import { kitContent } from "@/lib/course-kit/all";

export default async function EnglishLayout({ children, params }: LayoutProps<"/[lang]/english-2nd">) {
  const { lang } = await params;
  return <KitPlayer course={await kitContent("eng2")} lang={lang} topics={["sub:english", "lvl:hsc"]}>{children}</KitPlayer>;
}
