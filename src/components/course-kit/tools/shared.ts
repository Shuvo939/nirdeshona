"use client";

import { useEffect, useState } from "react";

import type { Locale } from "@/lib/i18n/config";
import type { IctLabels } from "@/lib/i18n/ict";
import type { StudySheet, Term } from "@/lib/ict/study-sheet";
import type { KitId } from "@/lib/course-kit/kit";
import { useKit } from "../kit-context";

export type ToolProps = { locale: Locale; T: IctLabels["tools"]; close: string; onClose: () => void };

const once: Partial<Record<KitId, Promise<StudySheet | null>>> = {};
/** Every term, formula and summary of the course: one static file, fetched the first time a popup needs it. */
export function useStudySheet(): StudySheet | null {
  return useStudySheetState().sheet;
}
/** The same, and whether it could not be fetched. */
export function useStudySheetState(): { sheet: StudySheet | null; failed: boolean } {
  const kit = useKit();
  const [v, setV] = useState<{ sheet: StudySheet | null; failed: boolean }>({ sheet: null, failed: false });
  useEffect(() => {
    const got = (once[kit.id] ??= fetch(`${kit.api}/terms`)
      .then((r) => (r.ok ? (r.json() as Promise<StudySheet>) : null))
      .catch(() => null));
    void got.then((x) => {
      if (!x) delete once[kit.id];
      setV({ sheet: x, failed: !x });
    });
  }, [kit]);
  return v;
}

const flat = (s: string) => s.normalize("NFC").toLowerCase().replace(/[‌‍\s-]+/g, "");
/** Terms named by the query (Bangla or English), those that start with it first. */
export function termMatches(terms: Term[], query: string): Term[] {
  const q = flat(query);
  if (!q) return terms;
  const at = (t: Term) => {
    const [a, b] = [flat(t.t), flat(t.e)];
    return a.startsWith(q) || b.startsWith(q) ? 0 : a.includes(q) || b.includes(q) ? 1 : 2;
  };
  return terms.filter((t) => at(t) < 2).sort((x, y) => at(x) - at(y));
}
