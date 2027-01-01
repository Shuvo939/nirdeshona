import { openOrder, type OrderSource } from "@/lib/course-kit/order-set";
import type { SetItem, SetPaper } from "@/lib/course-kit/sets";
import type { Chapter } from "@/lib/ict/types";

import { UNITS } from "./content";
import { ORDER_STORIES } from "./content/order-stories";
import { ORDER_TOPICS } from "./content/order-topics";

/*
 * The texts of HSC English 1st Paper: what its files are made from (scripts/courses/build.ts). Never imported by the site itself:
 * a page or an API reads the files (lib/course-kit/file-course.ts), and lib/course-kit/files.test.ts fails otherwise.
 */
export const ENG1_UNITS: Chapter[] = UNITS;

type Item = SetItem & { sets: OrderSource[] };
export const ENG1_ITEMS: Item[] = [{ id: "rearrange", module: 6, name: "Rearranging", ask: "Put the sentences in the right order. Write only the letters, not the sentences.", each: 1, order: true, sets: [...ORDER_STORIES, ...ORDER_TOPICS] }];

/** A set as it is printed: its sentences out of order. */
export const orderPaper = (item: SetItem, s: OrderSource): SetPaper => ({ open: openOrder(s, item.each), box: null });
