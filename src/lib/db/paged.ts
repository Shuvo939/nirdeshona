import { sql } from "drizzle-orm";

/*
 * A numbered list in one query: select `total: totalRows` beside the columns, then hand the page's rows to `paged`.
 * The count is a window over the whole filtered (and grouped) list, so the pager can show the last pages too.
 */
export const totalRows = sql<number>`(count(*) over ())::int`;

export function paged<T extends { total: number }>(rows: T[], page: number, per: number): { rows: T[]; pages: number } {
  // Past the end there is no row to read the total from: the page itself is all we know.
  return { rows, pages: rows.length ? Math.max(1, Math.ceil(rows[0].total / per)) : Math.max(1, page) };
}
