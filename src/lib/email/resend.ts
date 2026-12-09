import { env } from "@/lib/env";

import type { EmailProvider } from "./types";

// Plain fetch (works on Workers without the SDK).
export const resendProvider: EmailProvider = {
  name: "resend",
  configured: () => !!env("RESEND_API_KEY"),
  async send(mail) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env("RESEND_API_KEY")}`,
        "content-type": "application/json",
        "idempotency-key": mail.idempotencyKey,
      },
      body: JSON.stringify({
        from: env("EMAIL_FROM") ?? "Nirdeshona <noreply@nirdeshona.com>",
        to: [mail.to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        reply_to: env("EMAIL_REPLY_TO"),
        headers: mail.headers,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = (await res.json().catch(() => null)) as { id?: string } | null;
    return data?.id;
  },
};
