import { AppList, AppRow } from "@/components/course-kit/app-list";
import { StartTest } from "@/components/course-kit/start-test";
import { kitTests } from "@/lib/course-kit/tests-file";
import { formatNumber, type Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import { href } from "@/lib/utils";

/** A chapter's timed tests from the question bank; they start and finish inside the course. */
export async function ChapterTests({ chapter, locale, L }: { chapter: number; locale: Locale; L: IctLabels }) {
  const T = L.testsPage;
  const board = (await kitTests("ict")).chapters[chapter]?.board ?? 0;
  return (
    <AppList>
      <AppRow title={T.chapterTest} sub={T.chapterTestMeta} trail={<StartTest kind="chapter" chapter={chapter} locale={locale} L={T} />} />
      <AppRow title={T.quick} sub={T.quickMeta} trail={<StartTest kind="chapter-quick" chapter={chapter} locale={locale} L={T} className="bg-muted text-foreground" />} />
      {/* Only once checked board questions exist; the quiz needs at least three. */}
      {board >= 3 && <AppRow title={T.chapterBoard} sub={T.chapterBoardMeta.replace("{n}", formatNumber(board, locale))} trail={<StartTest kind="chapter-board" chapter={chapter} locale={locale} L={T} className="bg-success-soft text-success" />} />}
      <AppRow href={href(locale, "/ict/tests")} title={L.modelTests} />
    </AppList>
  );
}
