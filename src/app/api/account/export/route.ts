import { exportAccount } from "@/lib/account/security";
import { getSessionUser } from "@/lib/auth/session";
import { json } from "@/lib/http";

/** "Download my data": everything kept about the signed-in person, as a JSON file. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ error: "unauthorized" }, 401);
  const data = await exportAccount(user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="nirdeshona-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "private, no-store",
    },
  });
}
