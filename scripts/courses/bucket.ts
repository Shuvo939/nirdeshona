/*
 * The private bucket, asked by ./publish.ts and ./what.ts from GitHub.
 *
 * With COURSES_R2_KEY and COURSES_R2_SECRET (an R2 token that may only write objects of this one bucket: "Object Read & Write",
 * docs/COURSE_FILES.md) it speaks R2's S3 API, the only one such a token opens. Without them it uses the deploy's own Cloudflare
 * token over the ordinary API.
 */
import { AwsClient } from "aws4fetch";

const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, COURSE_ROOT: root = "courses", COURSES_R2_KEY: key, COURSES_R2_SECRET: secret } = process.env;
const BUCKET = "nirdeshona-private";
const s3 = key && secret ? new AwsClient({ accessKeyId: key, secretAccessKey: secret, service: "s3", region: "auto", retries: 0 }) : null;
const rest = `https://api.cloudflare.com/client/v4/accounts/${account}/r2/buckets/${BUCKET}/objects`;
const base = s3 ? `https://${account}.r2.cloudflarestorage.com/${BUCKET}` : rest;

/** Why it can't be used, or null. */
export const noBucket = () => (!account ? "CLOUDFLARE_ACCOUNT_ID is needed" : !s3 && !token ? "COURSES_R2_KEY and COURSES_R2_SECRET, or CLOUDFLARE_API_TOKEN, are needed" : null);

async function ask(url: string, init: RequestInit = {}, none = false): Promise<Response | null> {
  for (let i = 1; ; i++) {
    const res = await (s3 ? s3.fetch(url, init) : fetch(url, { ...init, headers: { authorization: `Bearer ${token}`, ...init.headers } })).catch((e: Error) => e);
    if (res instanceof Response) {
      if (res.ok) return res;
      if (none && res.status === 404) return null;
      if (res.status < 500 && res.status !== 429) throw new Error(`${init.method ?? "GET"} ${new URL(url).pathname.split(BUCKET)[1]}: ${res.status} ${(await res.text()).slice(0, 300)}${res.status === 403 ? `\n${s3 ? `The R2 key must be "Object Read & Write" for the bucket ${BUCKET}.` : 'The Cloudflare API token needs "Workers R2 Storage: Edit".'}` : ""}`);
    }
    if (i === 5) throw res instanceof Response ? new Error(`${new URL(url).pathname}: ${res.status}`) : res;
    await new Promise((r) => setTimeout(r, 1000 * 2 ** i));
  }
}

const url = (name: string) => `${base}/${`${root}/${name}`.split("/").map(encodeURIComponent).join("/")}`;
export const put = (name: string, text: string) => ask(url(name), { method: "PUT", body: text, headers: { "content-type": "application/json" } });
export const remove = (name: string) => ask(url(name), { method: "DELETE" }, true);
export const get = async (name: string) => (await ask(url(name), {}, true))?.text() ?? null;

/** Names (without the root) of everything below a folder. */
export async function there(folder: string): Promise<Set<string>> {
  const out = new Set<string>();
  const prefix = encodeURIComponent(`${root}/${folder}/`);
  for (let cursor = ""; ; ) {
    const from = cursor && encodeURIComponent(cursor);
    const res = (await ask(s3 ? `${base}?list-type=2&max-keys=1000&prefix=${prefix}${from && `&continuation-token=${from}`}` : `${base}?prefix=${prefix}&per_page=1000${from && `&cursor=${from}`}`))!;
    const page = s3 ? listed(await res.text()) : rested((await res.json()) as Rest);
    for (const k of page.keys) out.add(k.slice(root.length + 1));
    if (!page.next) return out;
    cursor = page.next;
  }
}

type Rest = { result: { key: string }[]; result_info?: { cursor?: string; is_truncated?: boolean } };
const rested = (r: Rest) => ({ keys: r.result.map((o) => o.key), next: r.result_info?.is_truncated ? r.result_info.cursor : undefined });
const plain = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, "&");
/** The S3 API lists in XML. */
export const listed = (xml: string) => ({ keys: [...xml.matchAll(/<Key>([^<]*)<\/Key>/g)].map((m) => plain(m[1])), next: /<IsTruncated>true/.test(xml) ? plain(/<NextContinuationToken>([^<]*)</.exec(xml)?.[1] ?? "") || undefined : undefined });
