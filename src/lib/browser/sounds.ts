/*
 * Small sounds made in the browser, so nothing is downloaded. A browser lets a page play only after a press:
 * `wake()` is called from the button that starts a clock, and the same context rings when it ends.
 */
let ctx: AudioContext | null = null;
export function wake(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running") void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

export type Bell = "bell" | "beep" | "none";
export function ring(kind: Bell, times = 3) {
  const c = kind === "none" ? null : wake();
  if (!c) return;
  for (let i = 0; i < times; i++) {
    const at = c.currentTime + 0.05 + i * (kind === "bell" ? 0.9 : 0.4);
    for (const [hz, loud] of kind === "bell" ? [[660, 0.35], [1320, 0.12], [1980, 0.05]] : [[880, 0.2]]) {
      const o = c.createOscillator();
      const g = c.createGain();
      o.frequency.value = hz;
      g.gain.setValueAtTime(loud, at);
      if (kind === "bell") g.gain.exponentialRampToValueAtTime(0.0001, at + 1.6);
      else g.gain.setValueAtTime(0, at + 0.2);
      o.connect(g).connect(c.destination);
      o.start(at);
      o.stop(at + (kind === "bell" ? 1.7 : 0.25));
    }
  }
}

export type Hush = "none" | "soft" | "deep";
/** An even sound that covers the noise around. Returns how to stop it. */
export function hush(kind: Hush): () => void {
  const c = kind === "none" ? null : wake();
  if (!c) return () => {};
  const size = c.sampleRate * 4;
  const buffer = c.createBuffer(1, size, c.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < size; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02;
    data[i] = kind === "deep" ? last * 3.5 : w * 0.25;
  }
  // The end meets the beginning, or a click is heard at every turn.
  const join = Math.min(4000, size / 4);
  for (let i = 0; i < join; i++) data[size - join + i] = data[size - join + i] * (1 - i / join) + data[0] * (i / join);
  const src = c.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const low = c.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = kind === "deep" ? 500 : 2400;
  const g = c.createGain();
  g.gain.setValueAtTime(0, c.currentTime);
  g.gain.linearRampToValueAtTime(0.25, c.currentTime + 1);
  src.connect(low).connect(g).connect(c.destination);
  src.start();
  return () => {
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setTargetAtTime(0, c.currentTime, 0.15);
    src.stop(c.currentTime + 0.8);
  };
}

/** A note on the screen, also while another tab or app is open. Only when they allowed it. */
export async function tell(title: string, body: string) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted" || document.visibilityState === "visible") return;
    const reg = await navigator.serviceWorker?.getRegistration();
    const o = { body, tag: "nd-clock", icon: "/icon.png", data: { url: location.pathname } };
    if (reg) await reg.showNotification(title, o);
    else new Notification(title, o);
  } catch {}
}
