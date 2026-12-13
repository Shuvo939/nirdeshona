"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { logActivity } from "@/lib/audit";
import { actionUser } from "@/lib/auth/action";
import { db } from "@/lib/db";
import { emailSuppressions } from "@/lib/db/schema";
import { normalEmail } from "@/lib/admin/email-core";

/** Let mail go to an address again (after the member fixed their inbox). Admin only. */
export async function unsuppressEmail(address: string): Promise<{ ok: boolean }> {
  const me = await actionUser("super_admin");
  const email = normalEmail(address);
  if (!email) return { ok: false };
  const gone = await db.delete(emailSuppressions).where(eq(emailSuppressions.email, email)).returning({ email: emailSuppressions.email });
  if (gone.length) await logActivity(me.id, "email.unsuppress", { type: "email", id: email });
  revalidatePath("/[lang]/admin/email", "page");
  return { ok: gone.length > 0 };
}
