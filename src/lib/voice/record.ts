import { isSilent, MAX_SECONDS, RATE, toWav } from "./wav";

/* One short recording in the browser. It stays in memory, is turned into text and is gone. */

/** After speaking, this long a silence ends the recording, like the browser's own. */
const QUIET_MS = 2000;

export type Recording = { stop: () => void; cancel: () => void; /** The file; null = nobody spoke or it was cancelled. */ done: Promise<ArrayBuffer | null> };

/** Throws what getUserMedia throws ("NotAllowedError" when the microphone is blocked). */
export async function record(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  const recorder = new MediaRecorder(stream);
  const parts: Blob[] = [];
  let cancelled = false;
  const stop = () => recorder.state !== "inactive" && recorder.stop();

  const ctx = new AudioContext();
  const ear = ctx.createAnalyser();
  ctx.createMediaStreamSource(stream).connect(ear);
  const level = new Float32Array(ear.fftSize);
  let quiet = 0;
  let spoke = false;
  const watch = window.setInterval(() => {
    ear.getFloatTimeDomainData(level);
    const loud = Math.sqrt(level.reduce((s, x) => s + x * x, 0) / level.length) > 0.015;
    if (loud) [spoke, quiet] = [true, 0];
    else if (spoke && (quiet += 100) >= QUIET_MS) stop();
  }, 100);
  const end = window.setTimeout(stop, MAX_SECONDS * 1000);

  const done = new Promise<ArrayBuffer | null>((resolve, reject) => {
    recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
    recorder.onerror = () => stop();
    recorder.onstop = async () => {
      window.clearInterval(watch);
      window.clearTimeout(end);
      // The microphone's light goes out at once.
      for (const t of stream.getTracks()) t.stop();
      try {
        if (cancelled || !parts.length) return resolve(null);
        const heard = await ctx.decodeAudioData(await new Blob(parts, { type: recorder.mimeType }).arrayBuffer());
        const flat = new OfflineAudioContext(1, Math.max(1, Math.min(RATE * MAX_SECONDS, Math.ceil(heard.duration * RATE))), RATE);
        const from = flat.createBufferSource();
        from.buffer = heard;
        from.connect(flat.destination);
        from.start();
        const sound = (await flat.startRendering()).getChannelData(0);
        resolve(isSilent(sound) ? null : toWav(sound));
      } catch (err) {
        reject(err);
      } finally {
        void ctx.close().catch(() => {});
      }
    };
  });
  recorder.start();
  return { stop, cancel: () => ((cancelled = true), stop()), done };
}
