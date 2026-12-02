/** Turns a YouTube / Vimeo link into a privacy-friendly embed URL; anything else is treated as a file URL. */
export function videoEmbed(url: string | null | undefined): { kind: "iframe" | "file"; src: string } | null {
  if (!url) return null;
  const u = url.trim();
  const yt = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (yt) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0` };
  const vm = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: "iframe", src: `https://player.vimeo.com/video/${vm[1]}` };
  if (/^https?:\/\//.test(u) || u.startsWith("/")) return { kind: "file", src: u };
  return null;
}
