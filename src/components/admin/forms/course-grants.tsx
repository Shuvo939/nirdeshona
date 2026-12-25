"use client";

import { useRouter } from "next/navigation";

import { grantCourse, revokeCourse } from "@/app/actions/course-admin";
import { ActionForm } from "@/components/admin/action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { btnGhost, Card, input, Label } from "@/components/admin/ui";

type Grant = { userId: string; name: string; email: string; username: string | null; endsAt: Date | null; note: string | null };

/** Give one learner Pro access to this course (until payments arrive, this is how a course is sold). */
export function CourseGrants({ courseId, grants }: { courseId: string; grants: Grant[] }) {
  const router = useRouter();
  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-bold text-brand-deep">Pro access for one learner</h2>
        <p className="text-sm text-muted-foreground">They are enrolled too. Leave days empty for no end date.</p>
      </div>
      <ActionForm action={grantCourse} submitLabel="Give Pro" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)_auto] sm:items-end">
        {(s) => (
          <>
            <input type="hidden" name="courseId" value={courseId} />
            <Label text="E-mail or @username" error={s?.fieldErrors?.who}>
              <input name="who" required className={input} />
            </Label>
            <Label text="Days" error={s?.fieldErrors?.days}>
              <input name="days" type="number" min={1} max={3650} className={input} />
            </Label>
            <Label text="Note">
              <input name="note" placeholder="e.g. paid by bKash, scholarship" className={input} />
            </Label>
          </>
        )}
      </ActionForm>
      {grants.length > 0 && (
        <ul className="divide-y divide-border text-sm">
          {grants.map((g) => (
            <li key={g.userId} className="flex flex-wrap items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {g.name} <span className="text-xs text-muted-foreground">{g.username ? `@${g.username}` : g.email}</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {g.endsAt ? `until ${new Date(g.endsAt).toLocaleDateString("en-GB")}` : "no end date"}
                  {g.note ? ` · ${g.note}` : ""}
                </p>
              </div>
              <ConfirmButton className={btnGhost} confirmLabel="Remove Pro" onConfirm={async () => { await revokeCourse(courseId, g.userId); router.refresh(); }}>
                Remove
              </ConfirmButton>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
