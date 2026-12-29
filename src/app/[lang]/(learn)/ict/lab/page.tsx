import { CourseColumns } from "@/components/course-kit/course-right";
import type { Metadata } from "next";
import {
  Binary,
  Calculator,
  CircuitBoard,
  Code2,
  Database,
  FileCode2,
  FlaskConical,
  Gauge,
  GitBranch,
  Globe,
  KeyRound,
  Network,
  Rows3,
  Sigma,
  SquareTerminal,
  Table2,
  Type,
  Workflow,
  type LucideIcon,
} from "@/components/icons";
import { notFound } from "next/navigation";

import { IconArt } from "@/components/illustrations/art";
import { AppList, AppRow, GroupTitle, RowIcon } from "@/components/course-kit/app-list";
import { PageHero } from "@/components/ui/page-hero";
import { CHAPTERS } from "@/lib/ict/content";
import { LAB_LIST } from "@/lib/ict/labs";
import { formatNumber, isLocale, LOCALES } from "@/lib/i18n/config";
import { getDict } from "@/lib/i18n/dict";
import { href } from "@/lib/utils";
import { ICT } from "@/lib/ict/kit";

export const dynamicParams = false;
export const generateStaticParams = () => LOCALES.map((lang) => ({ lang }));

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/ict/lab">): Promise<Metadata> {
  const { lang } = await params;
  const L = getDict(isLocale(lang) ? lang : "bn").ict;
  return {
    title: `${L.labs} — HSC ICT`,
    description: L.labsText,
    alternates: { canonical: `/${lang}/ict/lab` },
  };
}

/** Each lab's icon follows its topic. */
const LAB_ICON: Record<string, LucideIcon> = {
  number: Binary,
  arith: Calculator,
  encoding: Type,
  boolean: Sigma,
  gates: GitBranch,
  circuit: CircuitBoard,
  network: Network,
  transfer: Gauge,
  subnet: Rows3,
  web: Globe,
  c: SquareTerminal,
  trace: FileCode2,
  flowchart: Workflow,
  python: Code2,
  sql: Database,
  dbdesign: Table2,
  cipher: KeyRound,
};

/** Every virtual lab, grouped by chapter. */
export default async function LabsPage({
  params,
}: PageProps<"/[lang]/ict/lab">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getDict(lang);
  const L = t.ict;
  const base = href(lang, "/ict");
  return (
    <CourseColumns course={ICT} locale={lang}>
      <PageHero
        compact
        className="max-sm:mt-0"
        title={L.labs}
        text={L.labsText}
        crumbs={[
          { label: t.nav.home, href: href(lang, "/") },
          { label: L.title, href: base },
          { label: L.labs },
        ]}
        aside={
          <IconArt>
            <FlaskConical className="size-[38%]" />
          </IconArt>
        }
      />
      <div className="mx-auto w-full flex max-w-6xl flex-col gap-8 px-4 pb-12 pt-2">
        {CHAPTERS.filter((c) => LAB_LIST.some((l) => l.chapter === c.n)).map(
          (c) => (
            <section key={c.n}>
              <GroupTitle>
                {L.chapter} {formatNumber(c.n, lang)}: {c.title}
              </GroupTitle>
              <AppList cols>
                {LAB_LIST.filter((l) => l.chapter === c.n).map((l) => {
                  const Icon = LAB_ICON[l.id] ?? FlaskConical;
                  return <AppRow key={l.id} href={`${base}/lab/${l.id}`} lead={<RowIcon><Icon /></RowIcon>} title={L.labNames[l.id]} sub={L.labText[l.id]} wrap />;
                })}
              </AppList>
            </section>
          ),
        )}
      </div>
    </CourseColumns>
  );
}
