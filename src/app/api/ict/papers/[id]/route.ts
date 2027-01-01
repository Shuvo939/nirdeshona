import { kitContent } from "@/lib/course-kit/all";
import { courseApi } from "@/lib/course-kit/api";
import { paperDelete, paperGet, paperPatch, paperPost } from "@/lib/course-kit/papers-api";

type Ctx = RouteContext<"/api/ict/papers/[id]">;
const at = async (ctx: Ctx) => ({ c: kitContent("ict", true), id: (await ctx.params).id });

export const GET = courseApi<Ctx>("papers/[id] GET", async (req, ctx) => paperGet(req, await at(ctx)));
/** What was written so far; after handing in, the learner's own marks for their writing. */
export const PATCH = courseApi<Ctx>("papers/[id] PATCH", async (req, ctx) => paperPatch(req, await at(ctx)));
/** Calls it off. */
export const DELETE = courseApi<Ctx>("papers/[id] DELETE", async (req, ctx) => paperDelete(req, await at(ctx)));
/** Hands the paper in, or one question of it. */
export const POST = courseApi<Ctx>("papers/[id] POST", async (req, ctx) => paperPost(req, await at(ctx)));
