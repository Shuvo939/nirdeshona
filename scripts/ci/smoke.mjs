/*
 * Post-deploy smoke test against the live site (run by .github/workflows/deploy.yml).
 * Checks that what the database says is published is actually visible to a logged-out visitor:
 *   - every published course page opens and is listed in the catalog
 *   - the newest published articles open and show their title
 *   - the sitemap lists the newest article; /api/me answers; scanner paths get 404
 *
 *   SITE_URL=https://nirdeshona.com DATABASE_URL=… node scripts/ci/smoke.mjs
 */
import postgres from "postgres";

const SITE = (process.env.SITE_URL ?? "https://nirdeshona.com").replace(/\/$/, "");
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
const failures = [];
const UA = "Mozilla/5.0 (compatible; NirdeshonaSmoke/1.0; +https://nirdeshona.com)";

async function get(path) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(SITE + path, { headers: { "user-agent": UA }, redirect: "follow" });
      return { status: res.status, text: await res.text() };
    } catch (err) {
      if (attempt === 3) return { status: 0, text: String(err) };
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

function check(ok, message) {
  console.log(`${ok ? "✓" : "✗"} ${message}`);
  if (!ok) failures.push(message);
}

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');

try {
  const courses = await sql`select slug, locale, title from courses where status = 'published'`;
  const catalog = decode((await get("/bn/courses")).text);
  for (const c of courses) {
    const page = await get(`/${c.locale}/courses/${c.slug}`);
    check(page.status === 200, `course ${c.slug} opens (${page.status})`);
    check(catalog.includes(`/bn/courses/${c.slug}`), `course ${c.slug} is listed on /bn/courses`);
  }

  const latest = await sql`
    select a.slug, a.locale, a.title, s.slug as section, coalesce(c.slug, 'general') as category
    from articles a join sections s on s.id = a.section_id left join categories c on c.id = a.category_id
    where a.status = 'published' order by a.published_at desc nulls last limit 5`;
  for (const a of latest) {
    const path = `/${a.locale}/${a.section}/${a.category}/${a.slug}`;
    const page = await get(path);
    check(page.status === 200 && decode(page.text).includes(a.title), `article ${path} opens and shows its title (${page.status})`);
  }

  if (latest[0]) {
    const map = await get("/sitemap.xml");
    check(map.status === 200 && map.text.includes(latest[0].slug), "sitemap lists the newest article");
  }
  const me = await get("/api/me");
  check(me.status === 200 && me.text.includes('"user"'), `/api/me answers (${me.status})`);
  const scan = await get("/wp-login.php");
  check(scan.status === 404, `scanner path gets 404 (${scan.status})`);
} finally {
  await sql.end();
}

if (failures.length) {
  console.log(`\n${failures.length} smoke check(s) failed.`);
  process.exit(1);
}
console.log("\nAll smoke checks passed.");
