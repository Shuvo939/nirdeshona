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
};

export type RenderedEmail = { to: string; subject: string; html: string; text: string; idempotencyKey: string };

export interface EmailProvider {
  name: string;
  configured(): boolean;
  send(mail: RenderedEmail): Promise<void>;
}
