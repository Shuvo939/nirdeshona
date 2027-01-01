import { accountLabels } from "@/components/layout/account-labels";
import { headerKit } from "@/components/layout/header";
import { HeaderAccount } from "@/components/layout/header-account";
import { SearchButton, SearchDialog } from "@/components/search/search-dialog";
import { GO_BACK } from "@/components/layout/header-btn";
import type { Locale } from "@/lib/i18n/config";
import { href } from "@/lib/utils";

import { CourseView } from "@/components/course-kit/course-view";
import { CourseTopBar } from "./course-top-bar";

/** The header of a course's own page and its progress page: back, share, search, messages, bell and account, on phones too (there is no tab bar here). */
export async function CourseHead({ title, back, locale }: { title: string; back: string; locale: Locale }) {
  const { t, searchLabels, quickLinks } = await headerKit(locale);
  return (
    <>
      <CourseTopBar
        title={title}
        fallback={back}
        home={href(locale, "/")}
        labels={{ back: t.courses.back, goBack: GO_BACK[locale], brand: t.brand, share: t.courses.share, copied: t.courses.copied }}
        account={
          <>
            <CourseView locale={locale} />
            <SearchButton label={t.ui.search} />
            <HeaderAccount locale={locale} labels={accountLabels(locale)} messages />
          </>
        }
      />
      <SearchDialog locale={locale} labels={searchLabels} quick={quickLinks} />
    </>
  );
}
