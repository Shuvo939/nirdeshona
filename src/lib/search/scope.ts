/** Parts of the site a search can be kept to (`/search?in=…`): the community's own lists. */
export const SEARCH_SCOPES = ["posts", "groups"] as const;
export type SearchScope = (typeof SEARCH_SCOPES)[number];
export const scopeOf = (v: unknown): SearchScope | null => SEARCH_SCOPES.find((s) => s === v) ?? null;
