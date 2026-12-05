import { getDict } from "@/lib/i18n/dict";

import { NotFoundView } from "@/components/layout/not-found-view";

/** 404 (web.nirdeshona.com style). The language comes from the URL in the browser. */
export default function NotFound() {
  const pick = (l: "bn" | "en") => {
    const t = getDict(l);
    return {
      ...t.shell,
      exams: t.nav.exams,
      courses: t.nav.courses,
      brand: t.brand,
      examsDesc: t.shell.examsDesc,
      coursesDesc: t.shell.coursesDesc,
    };
  };
  return <NotFoundView labels={{ bn: pick("bn"), en: pick("en") }} />;
}
