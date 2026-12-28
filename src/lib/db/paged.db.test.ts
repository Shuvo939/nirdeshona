import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

/* Every numbered list says how many pages it has. ITEST=1 with a scratch database; reads only. */
describe.runIf(process.env.ITEST)("numbered lists", () => {
  it("each query runs, and its pages match its rows", { timeout: 120_000 }, async () => {
    const [q, m, u, b, d, l, r, p, rep, mod, rq, st] = await Promise.all([import("@/lib/admin/queries"), import("@/lib/admin/media"), import("@/lib/admin/users"), import("@/lib/blog/queries"), import("@/lib/help/disha-admin"), import("@/lib/help/learned"), import("@/lib/help/reports"), import("@/lib/purchases"), import("@/lib/reports"), import("@/lib/admin/moderation"), import("@/lib/exam/review-queue"), import("@/lib/studio")]);
    const lists: Record<string, (page: number) => Promise<{ rows: unknown[]; pages: number }>> = {
      documents: (x) => q.listDocumentsAdmin(undefined, x),
      questions: (x) => q.listQuestionsAdmin({ page: x }),
      exams: (x) => q.listExamsAdmin(x),
      review: (x) => q.reviewQueue(x),
      activity: (x) => q.listActivity(x),
      messages: (x) => q.listMessages("all", x),
      courses: (x) => q.listCoursesAdmin(undefined, x),
      comments: (x) => q.listCommentsAdmin("all", undefined, x),
      threads: (x) => q.listThreadsAdmin("all", undefined, x),
      exercises: (x) => q.listExercisesAdmin({ page: x }),
      media: (x) => m.listMedia({ sort: "newest", page: x } as Parameters<typeof m.listMedia>[0]),
      users: (x) => u.listUsers({ page: x } as Parameters<typeof u.listUsers>[0]),
      blog: (x) => b.blogPostsAdmin("published", { page: x }),
      disha: (x) => d.dishaQuestions({ days: 90, page: x }),
      learned: (x) => l.listLearned({ status: "live", page: x }),
      dishaReports: (x) => r.reportGroups({ page: x }),
      purchases: (x) => p.purchaseList("decided", x),
      reports: (x) => rep.listReportGroups({ status: "open", page: x }),
      moderation: (x) => mod.moderationEventList("all", x),
      questionReview: (x) => rq.reviewQueue({ page: x } as Parameters<typeof rq.reviewQueue>[0]),
      studio: (x) => st.myQuestions("nobody", { page: x }),
    };
    for (const [name, list] of Object.entries(lists)) {
      const one = await list(1);
      expect(one.pages, name).toBeGreaterThanOrEqual(1);
      if (one.pages === 1) continue;
      const last = await list(one.pages);
      expect(last.rows.length, `${name}, last page`).toBeGreaterThan(0);
      expect(last.pages, name).toBe(one.pages);
      expect((await list(one.pages + 1)).rows, `${name}, past the end`).toHaveLength(0);
    }
  });
});
