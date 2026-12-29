import type { Chapter } from "@/lib/ict/types";

import { haveTo, letAlone, pickFromTheBox, rather, wasBorn } from "./special-a";
import { asIf, soonAndWhatIf, thereAndIt, whatLike } from "./special-b";

/** Module 3, special uses of words and phrases. */
export const specialUses: Pick<Chapter, "lessons" | "labs"> = {
  labs: [],
  lessons: [pickFromTheBox, wasBorn, haveTo, rather, letAlone, soonAndWhatIf, asIf, whatLike, thereAndIt],
};
