import { env } from "@/lib/env";

import type { EmailProvider } from "./types";

function parseFrom(from: string): { name?: string; email: string } {
  const m = from.match(/^\s*(.*?)\s*<(.+)>\s*$/);
  return m ? { name: m[1] || undefined, email: m[2] } : { email: from.trim() };
}

// Brevo free plan: 300 emails/day. Used as the fallback provider.
export const brevoProvider: EmailProvider = {
  name: "brevo",
  configured: () => !!env("BREVO_API_KEY"),
  async send(mail) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": env("BREVO_API_KEY")!, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: parseFrom(env("EMAIL_FROM") ?? "Nirdeshona <noreply@nirdeshona.com>"),
        to: [{ email: mail.to }],
        subject: mail.subject,
        htmlContent: mail.html,
        textContent: mail.text,
        headers: { "X-Idempotency-Key": mail.idempotencyKey },
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  },
};
