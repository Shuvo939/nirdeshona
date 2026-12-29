/*
 * The heavy work of the Photo Studio, in a Web Worker on the person's own device: cutting a person out
 * (MODNet), finding where the face is (Ultra-Light face detector) and opening HEIC photos (libheif).
 * Built into public/vendor/photo by scripts/photo/build.mjs. Nothing is sent anywhere.
 */
import * as ort from "onnxruntime-web/wasm";

import { bestFace, matteSize } from "../../src/lib/tools/photo/face";
import { cutOut, onlyPeople } from "../../src/lib/tools/photo/matte";
import type { PhotoAsk, PhotoReply } from "../../src/lib/tools/photo/protocol";

const BASE = "/vendor/photo/";
ort.env.wasm.wasmPaths = { wasm: `${self.location.origin}${BASE}ort.wasm` };
ort.env.wasm.numThreads = 1;
ort.env.logLevel = "error";

const say = (m: PhotoReply, move: Transferable[] = []) => (self as unknown as Worker).postMessage(m, move);

const sessions = new Map<string, Promise<ort.InferenceSession>>();
function session(file: string): Promise<ort.InferenceSession> {
  let s = sessions.get(file);
  if (!s) {
    s = fetch(`${BASE}${file}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${file} ${r.status}`))))
      .then((b) => ort.InferenceSession.create(b, { executionProviders: ["wasm"], graphOptimizationLevel: "all", logSeverityLevel: 3 }));
    s.catch(() => sessions.delete(file));
    sessions.set(file, s);
  }
  return s;
}

function pixels(img: ImageBitmap, w: number, h: number): Uint8ClampedArray {
  const g = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, w, h);
  return g.getImageData(0, 0, w, h).data;
}
/** Three planes, red first. */
function planes(px: Uint8ClampedArray, less: number, by: number): Float32Array {
  const n = px.length / 4;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) out[c * n + i] = (px[i * 4 + c] - less) / by;
  return out;
}

async function cut(id: number, img: ImageBitmap) {
  const { width: W, height: H } = img;
  const { w, h } = matteSize(W, H);
  const s = await session("modnet.onnx");
  const small = pixels(img, w, h);
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", planes(small, 127.5, 127.5), [1, 3, h, w]) });
  const a = out[s.outputNames[0]].data as Float32Array;
  onlyPeople(a, w, h);
  const alpha = new Uint8ClampedArray(a.length);
  for (let i = 0; i < a.length; i++) alpha[i] = a[i] * 255;
  const big = new ImageData(new Uint8ClampedArray(pixels(img, W, H)), W, H);
  cutOut(big.data, W, H, small, alpha, w, h);
  const bitmap = await createImageBitmap(big);
  // Nobody there, or everything: the photo is better left as it was.
  const part = alpha.reduce((n, v) => n + v, 0) / (255 * alpha.length);
  say({ id, ok: true, op: "cut", bitmap, part }, [bitmap]);
}

async function face(id: number, img: ImageBitmap) {
  // Stretched, the way the detector was trained; the boxes come back as parts of the whole picture.
  const s = await session("face.onnx");
  const out = await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", planes(pixels(img, 320, 240), 127, 128), [1, 3, 240, 320]) });
  const [scores, boxes] = [out.scores, out.boxes].map((t) => t.data as Float32Array);
  say({ id, ok: true, op: "face", face: bestFace(scores, boxes) });
}

type Heif = { HeifDecoder: new () => { decode(b: Uint8Array): { get_width(): number; get_height(): number; display(d: ImageData, cb: (d: ImageData | null) => void): void }[] } };
async function heic(id: number, file: ArrayBuffer) {
  const path = `${BASE}libheif.mjs`;
  const lib = ((await import(/* @vite-ignore */ path)) as { default: () => Heif }).default();
  const [first] = new lib.HeifDecoder().decode(new Uint8Array(file));
  if (!first) throw new Error("no picture");
  const image = new ImageData(first.get_width(), first.get_height());
  await new Promise<void>((ok, no) => first.display(image, (d) => (d ? ok() : no(new Error("decode")))));
  const bitmap = await createImageBitmap(image);
  say({ id, ok: true, op: "heic", bitmap }, [bitmap]);
}

self.onmessage = async ({ data }: MessageEvent<PhotoAsk>) => {
  try {
    if (data.op === "heic") await heic(data.id, data.file);
    else if (data.op === "cut") await cut(data.id, data.image);
    else await face(data.id, data.image);
  } catch (e) {
    say({ id: data.id, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
  if ("image" in data) data.image.close();
};
