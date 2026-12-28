/** A quote's address without the language: its topic and its 16-digit number (`quotes.no`). */
export const quotePath = (topic: string | null | undefined, no: number | string) => `/quotes/${topic ?? "general"}/${no}`;

/** What the last part of a quote's address can be: its number, or the id older links have. */
export const isQuoteNo = (s: string) => /^[1-9][0-9]{15}$/.test(s);
export const isQuoteId = (s: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s);
