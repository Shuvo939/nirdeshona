import { KitPlayer } from "@/components/course-kit/pages/player";
import { kitContent } from "@/lib/course-kit/all";

export default async function IctLayout({ children, params }: LayoutProps<"/[lang]/ict">) {
  const { lang } = await params;
  return <KitPlayer course={await kitContent("ict")} lang={lang} topics={["sub:ict", "lvl:hsc"]}>{children}</KitPlayer>;
}
