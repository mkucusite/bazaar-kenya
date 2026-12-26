// Live sitemaps. Only addresses that exist, have content, and are the main copy
// are listed; anything else teaches Google to distrust the whole file.
import { COUNTIES, DIRECTORY_PATHS, LIVE_ADS, SITE, allRows, businessReady, findCounty, jobClosed, looseKey, mainCopies, politicians, slugify } from "./_seo-data.js";
import { eventStale } from "../src/lib/item-seo.js";
import { SERVICE_TOPICS } from "../src/lib/services.js";
import { ASPIRANTS } from "../src/data/elections2027.js";

const PAGE = 5000;
type U = { loc: string; lastmod?: string; images?: string[] };

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/'/g, "&apos;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const day = (v?: string | null) => { const d = new Date(v || ""); return isNaN(+d) ? undefined : d.toISOString().slice(0, 10); };
const entry = (tag: string, u: U) => `  <${tag}><loc>${esc(SITE + u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}${(u.images || []).map((i) => `<image:image><image:loc>${esc(i)}</image:loc></image:image>`).join("")}</${tag}>`;
const urlset = (urls: U[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map((u) => entry("url", u)).join("\n")}\n</urlset>`;
const index = (names: string[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${names.map((n) => entry("sitemap", { loc: `/sitemap-${n}.xml` })).join("\n")}\n</sitemapindex>`;

const mainAds = async () => {
  const ads = await allRows(`${LIVE_ADS}&select=slug,title,description,images,created_at,updated_at,county,category_id&order=created_at.desc,slug.asc`, 50000);
  const copies = mainCopies(ads);
  return { ads, main: ads.filter((a) => a.slug && copies.get(a.slug) === a) };
};
const published = (table: string, columns: string, extra = "") => allRows(`${table}?is_published=eq.true${extra}&select=slug,updated_at,created_at,${columns}`);
const photosOf = (r: any): string[] => [...new Set([...(r.images || []), ...(r.gallery_images || []), r.image, r.cover_image, r.banner_image, r.logo_url].filter((i) => typeof i === "string" && /^https?:/.test(i)))].slice(0, 10) as string[];
const dated = (prefix: string, list: any[]): U[] => list.filter((r) => r.slug).map((r) => ({ loc: `${prefix}/${r.slug}`, lastmod: day(r.updated_at || r.created_at), images: photosOf(r) }));

export async function build(type: string): Promise<string | null> {
  if (type === "index") return index(["pages", "categories", "listings-p1", "directory", "content", "politicians", "places"]);

  const listing = /^listings(?:-p(\d+))?$/.exec(type);
  if (listing) {
    const page = Math.max(1, Number(listing[1] || 1));
    const { main } = await mainAds();
    return urlset(dated("/ads", main.slice((page - 1) * PAGE, page * PAGE)));
  }
  if (type === "marketplace") return index(["categories", "listings-p1"]);
  if (type === "categories") {
    const [cats, { main }] = await Promise.all([allRows("categories?select=id,name"), mainAds()]);
    const urls: U[] = [];
    for (const c of cats) {
      const inCategory = main.filter((a) => a.category_id === c.id);
      if (!inCategory.length) continue;
      const base = `/search?category=${encodeURIComponent(c.name)}`;
      urls.push({ loc: base });
      // A county page needs a few ads of its own to be worth showing in search.
      for (const county of COUNTIES) if (inCategory.filter((a) => a.county === county).length >= 3) urls.push({ loc: `${base}&county=${encodeURIComponent(county)}` });
    }
    return urlset(urls);
  }
  if (type === "directory") {
    const [profiles, shops] = await Promise.all([
      allRows("directory_profiles?is_published=eq.true&select=slug,kind,details,images,updated_at,created_at"),
      allRows("business_profiles?select=id,description,logo_url,updated_at,created_at"),
    ]);
    const all = profiles.filter((p) => !jobClosed(p));
    return urlset([...Object.entries(DIRECTORY_PATHS).flatMap(([kind, path]) => {
      const list = all.filter((p) => p.kind === kind);
      return list.length ? [{ loc: `/${path}` }, ...dated(`/${path}`, list)] : [];
    }), ...shops.filter(businessReady).map((p) => ({ loc: `/business-profile?id=${p.id}`, lastmod: day(p.updated_at || p.created_at), images: photosOf(p) }))]);
  }
  if (type === "content") {
    const [blog, events, digital, banners] = await Promise.all([
      published("blog_posts", "image"),
      published("events", "start_at,end_at,cover_image,gallery_images", "&is_listed=eq.true&is_hidden_by_report=eq.false"),
      published("digital_products", "images"),
      allRows("banner_campaigns?status=eq.active&is_listed=eq.true&is_hidden_by_report=eq.false&select=id,slug,category,banner_image,gallery_images,updated_at,created_at"),
    ]);
    return urlset([
      ...dated("/blog", blog), ...dated("/events", events.filter((e) => !eventStale(e))), ...dated("/digital-store", digital),
      ...banners.map((b) => ({ loc: `/${b.category === "politician" ? "politics" : "banners"}/${b.slug || b.id}`, lastmod: day(b.updated_at || b.created_at), images: photosOf(b) })),
    ]);
  }
  if (type === "politicians") return urlset(politicians().map((p) => ({ loc: `/politicians/${p.slug}` })));
  if (type === "places") {
    const profiled = new Set(politicians().map((p) => looseKey(p.county || "")));
    const seats = Object.entries(ASPIRANTS).flatMap(([name, positions]) => {
      const county = findCounty(name);
      if (!county) return [];
      return Object.entries(positions).filter(([, people]) => people?.length).flatMap(([pos, people]) => [
        { loc: `/seats/${slugify(county)}/${pos}` },
        ...people!.map((a) => ({ loc: `/candidates/${slugify(county)}/${pos}/${slugify(a.name)}` })),
      ]);
    });
    return urlset([...COUNTIES.filter((c) => profiled.has(looseKey(c))).map((c) => ({ loc: `/counties/${slugify(c)}` })), ...seats]);
  }
  if (type === "pages") return urlset(["/", "/search", "/events", "/blog", "/digital-store", "/politics", "/politicians", "/services", "/advertise", "/about", "/faqs", "/terms", "/privacy", "/safety-tips", ...SERVICE_TOPICS.map((s) => `/services/${s.slug}`)].map((loc) => ({ loc })));
  return null;
}

export default async function handler(req: any, res: any) {
  const type = String(req.query?.type || "index").toLowerCase().replace(/[^a-z0-9-]/g, "");
  try {
    const body = await build(type);
    if (!body) return res.status(404).send("Unknown sitemap");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=604800");
    return res.status(200).send(body);
  } catch (e: any) {
    // Never answer an outage with a short list: Google would read it as "everything else was removed".
    console.error("sitemap failed:", type, e?.message);
    res.setHeader("Retry-After", "600");
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).send("Sitemap temporarily unavailable");
  }
}
