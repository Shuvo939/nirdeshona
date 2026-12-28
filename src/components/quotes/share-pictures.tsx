import { missingPictures } from "@/lib/quotes/share-picture";

import { DrawSharePictures } from "./draw-share-pictures";

/**
 * On the pages where staff look after quotes: draws the pictures that links to a quote show, for quotes
 * that have none yet or whose words changed. Nothing is drawn on the server (it can't shape Bengali).
 */
export async function SharePictures({ show }: { show?: boolean }) {
  const items = await missingPictures().catch(() => []);
  return items.length ? <DrawSharePictures items={items} show={show} /> : null;
}
