/*
 * A kept page that has grown old is made again by a request the Worker sends to itself (OpenNext's memory queue, through the
 * WORKER_SELF_REFERENCE binding). That request has no browser name, so the guard against scripts answered it with 403 and old
 * pages stayed old (24 December 2026 to 1 January 2027). It is known by two things: the header Next.js checks the value of, and
 * no visitor's address, which Cloudflare puts on every request from outside and nobody outside can leave away.
 */
export const isOwnVisit = (headers) => headers.has("x-prerender-revalidate") && !headers.has("cf-connecting-ip");
