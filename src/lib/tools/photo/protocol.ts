import type { Box } from "./face";

/** What the page asks of the photo worker (scripts/photo/worker.ts) and what comes back. */
export type PhotoAsk = { id: number } & ({ op: "cut" | "face"; image: ImageBitmap } | { op: "heic"; file: ArrayBuffer });
type Done = { op: "cut"; /** The person, on nothing. */ bitmap: ImageBitmap; /** How much of the photo the person fills. */ part: number } | { op: "face"; face: Box | null } | { op: "heic"; bitmap: ImageBitmap };
export type PhotoReply = { id: number; ok: false; error: string } | ({ id: number; ok: true } & Done);
export type PhotoDone<Op extends Done["op"]> = Extract<Done, { op: Op }>;
