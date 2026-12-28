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

/** Never the same author twice in a row while anybody else is left; otherwise the order stays. */
export function apart<T>(list: T[], by: (x: T) => string): T[] {
  const left = [...list];
  const out: T[] = [];
  while (left.length) {
    const last = out.length ? by(out[out.length - 1]) : null;
    const i = left.findIndex((x) => by(x) !== last);
    out.push(...left.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}
