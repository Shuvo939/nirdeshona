"use client";

import { uploadFile } from "@/lib/upload-client";

/*
 * Pictures put into an editor stay on the device until the form is submitted: the editor shows a
 * local preview (a blob: address) and keeps the file here. On submit, uploadPending() sends every
 * picture still in the text and swaps each preview address for the stored key. A picture removed
 * before submitting is never uploaded at all.
 */

const files = new Map<string, File>();

/** Keep a picture on the device for now; returns the preview address to put in the editor. */
export function stagePicture(file: File): string {
  const url = URL.createObjectURL(file);
  files.set(url, file);
  return url;
}

const BLOB = /blob:[^\s)"'\]]+/g;

/** Preview addresses in this text that are still waiting to be uploaded. */
export function pendingIn(text: string): string[] {
  return [...new Set(text.match(BLOB) ?? [])].filter((u) => files.has(u));
}

/** The text without pictures that haven't been uploaded (for autosave and copies kept on the device). */
export function withoutPending(text: string): string {
  return text.replace(/!\[[^\]]*\]\((blob:[^)\s]+)[^)]*\)\n?/g, "").replace(/\n{3,}/g, "\n\n");
}

/**
 * Upload every picture still waiting in `text` and return the text with stored keys in their place,
 * plus a map from preview address to key (so an editor can update its own document).
 * Throws the first upload error (with the server's code) and keeps the rest waiting.
 */
export async function uploadPending(text: string, folder: string): Promise<{ text: string; keys: Map<string, string> }> {
  const keys = new Map<string, string>();
  for (const url of pendingIn(text)) {
    const up = await uploadFile(files.get(url)!, folder);
    keys.set(url, up.key);
    files.delete(url);
    URL.revokeObjectURL(url);
  }
  let out = text;
  for (const [url, key] of keys) out = out.split(url).join(key);
  return { text: out, keys };
}

/* Forms ask their editors to upload before they send (rich-editor, live-field register here). */
const flushers = new WeakMap<HTMLFormElement, Set<() => Promise<void>>>();

export function onFlush(form: HTMLFormElement, fn: () => Promise<void>): () => void {
  let set = flushers.get(form);
  if (!set) flushers.set(form, (set = new Set()));
  set.add(fn);
  return () => set!.delete(fn);
}

/** Upload the pictures of every editor in this form (for forms that send with fetch, not submit). */
export async function flushPictures(form: HTMLFormElement | null | undefined): Promise<void> {
  if (!form) return;
  for (const fn of flushers.get(form) ?? []) await fn();
}

/**
 * Hold a real submit until the pictures are uploaded, then submit again. Listens in the capture
 * phase on the form itself, so React's onSubmit and form actions only ever see the final text.
 */
export function holdSubmit(form: HTMLFormElement, hasPending: () => boolean, flush: () => Promise<void>, onError: (code: string) => void): () => void {
  const onSubmit = (e: SubmitEvent) => {
    if (!hasPending()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const submitter = e.submitter as HTMLElement | null;
    void flush()
      .then(() => form.requestSubmit(submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement ? submitter : undefined))
      .catch((err) => onError(err instanceof Error ? err.message : ""));
  };
  form.addEventListener("submit", onSubmit, { capture: true });
  return () => form.removeEventListener("submit", onSubmit, { capture: true });
}
