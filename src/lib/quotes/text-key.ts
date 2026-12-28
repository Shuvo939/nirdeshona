/** A quote reduced to its letters and digits, to see that two are the same whatever the spacing and punctuation. */
export const textKey = (text: string) => text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\u0980-\u09ff]+/gu, "");
