/*
 * Kept for older imports: the content filter now lives in lib/moderation. In the data layer
 * `hasBadWords` is the backstop for extreme content only; actions call `screen()` from
 * lib/moderation first, which also warns on milder problems and explains why.
 */
export { isExtreme as hasBadWords, normalize, redactPersonal } from "@/lib/moderation/analyze";
