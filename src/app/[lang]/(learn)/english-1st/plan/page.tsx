import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KitPlan } from "@/components/course-kit/pages/plan";
import { kitContent } from "@/lib/course-kit/all";
import { kitMeta } from "@/lib/course-kit/meta";
import { isLocale } from "@/lib/i18n/config";
import { PLAN } from "@/lib/i18n/course-plan";

// The English address is made when it is first opened, like the lessons.
export const generateStaticParams = () => [{ lang: "bn" }];

export async function generateMetadata({ params }: PageProps<"/[lang]/english-1st/plan">): Promise<Metadata> {
  const { lang } = await params;
  const course = await kitContent("eng1");
  const t = PLAN[isLocale(lang) ? lang : "bn"];
  return kitMeta(course, lang, "/plan", `${t.title} — ${course.labels(isLocale(lang) ? lang : "bn").name}`, t.text);
}

export default async function English1stPlan({ params }: PageProps<"/[lang]/english-1st/plan">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <KitPlan course={await kitContent("eng1")} lang={lang} />;
}
