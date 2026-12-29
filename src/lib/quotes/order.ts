/* Two last touches on a ranked list of quotes. Pure. */

/** The page's own language first; of the other one, a quote now and then once six of their own have passed. */
export function ownLanguageFirst<T extends { locale: string }>(list: T[], locale: string): T[] {
  const own = list.filter((x) => x.locale === locale);
  const other = list.filter((x) => x.locale !== locale);
  const out: T[] = [];
  own.forEach((x, i) => {
    out.push(x);
    if (i % 6 === 5 && other.length) out.push(other.shift()!);
  });
  return [...out, ...other];
}

/**
 * Never the same author twice in a row while anybody else is left, nor the same topic when another one is near;
 * otherwise the order stays.
 */
const NEAR = 8;
export function apart<T>(list: T[], by: (x: T) => string, about?: (x: T) => string | undefined): T[] {
  const left = [...list];
  const out: T[] = [];
  while (left.length) {
    const last = out.length ? by(out[out.length - 1]) : null;
    const topic = out.length ? about?.(out[out.length - 1]) : undefined;
    let i = topic ? left.slice(0, NEAR).findIndex((x) => by(x) !== last && about!(x) !== topic) : -1;
    if (i < 0) i = left.findIndex((x) => by(x) !== last);
    out.push(...left.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}
