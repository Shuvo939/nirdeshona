import { z } from "zod";

import type { Picture } from "./index";
import { PAGES_MAX } from "./rules";

/** The page picture in a request: a JPEG of up to about 1.5 MB, and which pages are on it. */
export const PictureBody = z
  .object({ jpeg: z.string().max(2_100_000).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/), pages: z.array(z.number().int().min(1).max(PAGES_MAX * 5)).min(1).max(2) })
  .transform(({ jpeg, pages }): Picture => ({ data: Uint8Array.from(atob(jpeg), (c) => c.charCodeAt(0)).buffer, pages }))
  .optional();
