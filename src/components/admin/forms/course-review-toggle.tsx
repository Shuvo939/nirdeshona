"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { setReviewHidden } from "@/app/actions/course-admin";
import { btnGhost } from "@/components/admin/ui";

export function CourseReviewToggle({ courseId, userId, hidden }: { courseId: string; userId: string; hidden: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={btnGhost}
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setReviewHidden(courseId, userId, !hidden);
          router.refresh();
        })
      }
    >
      {hidden ? "Show" : "Hide"}
    </button>
  );
}
