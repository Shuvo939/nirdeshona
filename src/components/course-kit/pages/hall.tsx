import { Suspense } from "react";

import { Hall } from "@/components/course-kit/hall";
import type { KitContent } from "@/lib/course-kit/content";
import type { Locale } from "@/lib/i18n/config";

/** The exam hall: one page for every paper; which one it is stands in the address (?id=…), and the learner's own comes from the API. No right-hand column here: nothing beside the paper. */
export function KitHall({ course, lang }: { course: KitContent; lang: Locale }) {
  return (
    <div className="course-ui mx-auto w-full max-w-4xl px-4 pb-28 pt-6 sm:pb-16">
      <Suspense>
        <Hall name={course.labels(lang).name} locale={lang} />
      </Suspense>
    </div>
  );
}
