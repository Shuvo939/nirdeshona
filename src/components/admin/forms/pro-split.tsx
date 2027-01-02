"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { splitCourse } from "@/app/actions/course-admin";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost, input } from "@/components/admin/ui";
import { toast } from "@/components/community/toast";
import { proSplit } from "@/lib/courses/access-rules";

/** Free and Pro lessons of a course in one go, instead of opening every lesson. Single lessons can still be changed afterwards. */
export function ProSplit({ courseId, chapters, access }: { courseId: string; chapters: string[][]; access: string }) {
  const [free, setFree] = useState(2);
  const [first, setFirst] = useState(true);
  const router = useRouter();
  const all = chapters.flat().length;
  const pro = proSplit(chapters, free, first).length;
  const run = async (off: boolean) => {
    const r = await splitCourse(courseId, off ? null : { free, first });
    toast(r?.error ?? "Saved");
    router.refresh();
  };
  const now = access === "mixed" ? "The course is mixed, so this counts at once for learners without Pro." : "Nothing closes yet: it starts to count when the course's access is set to mixed.";
  return (
    <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-border p-3 text-sm">
      <legend className="px-1 font-semibold">Free and Pro lessons in one go</legend>
      <label className="flex items-center gap-2">
        Free at the start of each chapter
        <select value={free} onChange={(e) => setFree(+e.target.value)} className={`${input} w-20`}>
          {[0, 1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={first} onChange={(e) => setFirst(e.target.checked)} /> First chapter wholly free
      </label>
      <span className="text-muted-foreground">{all - pro} free, {pro} Pro</span>
      <span className="flex flex-wrap gap-2">
        <ConfirmButton className={btnGhost} title={`Make ${pro} lessons Pro?`} text={`The other ${all - pro} become free; earlier marks are replaced. ${now}`} onConfirm={() => run(false)}>
          Apply
        </ConfirmButton>
        <ConfirmButton className={btnGhost} title="Take every Pro mark away?" text="All lessons become free again." onConfirm={() => run(true)}>
          No Pro lessons
        </ConfirmButton>
      </span>
    </fieldset>
  );
}
