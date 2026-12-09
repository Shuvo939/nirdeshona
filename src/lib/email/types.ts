export type EmailMessage = {
  to: string;
  subject: string;
  heading: string;
  body: string; // plain text; blank lines become paragraphs
  cta?: { label: string; url: string };
  code?: string; // one-time code shown large
  footnote?: string;
  template?: string; // for the log: "verify", "reset", "result" ...
  priority?: "critical" | "high" | "normal" | "low";
  idempotencyKey?: string;
  /** One-click unsubscribe link (lib/notifications); shown in the footer and sent as List-Unsubscribe. */
  unsubscribeUrl?: string;
};

export type RenderedEmail = { to: string; subject: string; html: string; text: string; idempotencyKey: string; headers?: Record<string, string> };

export interface EmailProvider {
  name: string;
  configured(): boolean;
  /** Resolves with the provider's message id when it gives one (delivery webhooks match on it). */
  send(mail: RenderedEmail): Promise<string | void>;
}
