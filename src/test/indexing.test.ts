// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mainCopies } from "../../api/_seo-data";
import handler, { fill, resolve } from "../../api/render";
import { build } from "../../api/sitemap";

const ad = (slug: string, more = {}) => ({ id: slug, slug, title: "Sofa", description: `about ${slug}`, images: ["https://x/sofa.jpg"], county: "Nairobi", price: 100, created_at: "2026-01-01", category_id: "c1", ...more });
const database = (reply: (path: string) => unknown[] | number) =>
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const r = url.includes("/rest/v1/") ? reply(decodeURIComponent(url.split("/rest/v1/")[1])) : 500;
    return typeof r === "number" ? new Response("", { status: r }) : Response.json(r);
  }));
const visit = async (path: string) => {
  const out: any = { headers: {} };
  const res: any = { setHeader: (k: string, v: string) => { out.headers[k] = v; }, status: (s: number) => { out.status = s; return res; }, send: (b: string) => { out.body = b; return res; } };
  await handler({ url: `/api/render?__path=${encodeURIComponent(path)}`, headers: {} }, res);
  return out;
};
afterEach(() => vi.unstubAllGlobals());

describe("copied ads", () => {
  it("points copies with the same photo at the oldest ad", () => {
    const first = ad("sofa"), copy = ad("sofa-2", { created_at: "2026-02-01", title: "Sofa - Genuine & Sealed" });
    const priced = ad("sofa-3", { created_at: "2026-03-01", title: "Sofa (Best Price in Uasin Gishu)" });
    const copies = mainCopies([priced, copy, first]);
    expect(copies.get("sofa-2")).toBe(first);
    expect(copies.get("sofa-3")).toBe(first);
  });
  it("keeps different ads that only share a title", () => {
    const other = ad("sofa-2", { images: ["https://x/other.jpg"] });
    expect(mainCopies([ad("sofa"), other]).get("sofa-2")).toBe(other);
  });
});

describe("status codes", () => {
  it("gives 404 for a removed ad", async () => {
    database(() => []);
    const r = await visit("/ads/hr-intern-mutomo-kitui");
    expect(r.status).toBe(404);
    expect(r.body).toContain("noindex");
  });
  it("gives 503, never 404, when the database is down", async () => {
    database(() => 500);
    expect((await visit("/ads/sofa")).status).toBe(503);
  });
  it("gives 404 for a made-up page and a broken address", async () => {
    database(() => []);
    expect((await visit("/no-such-page")).status).toBe(404);
    expect((await visit("/ads/%E0%A4%A")).status).toBe(404);
  });
  it("serves a live ad with its own title and canonical", async () => {
    database((p) => (p.startsWith("ads?") ? [ad("sofa")] : []));
    const r = await visit("/ads/sofa");
    expect(r.status).toBe(200);
    expect(r.body).toContain("<title>Sofa in Nairobi</title>");
    expect(r.body).toContain('rel="canonical" href="https://www.kenyaadverts.com/ads/sofa"');
    expect(r.body).not.toContain("aggregateRating");
  });
  it("forwards a lost copy number to the surviving ad", async () => {
    database((p) => (p.includes("slug=like.") ? [ad("sofa-nairobi-4")] : []));
    const r = await visit("/ads/sofa-nairobi-23");
    expect([r.status, r.headers.Location]).toEqual([301, "https://www.kenyaadverts.com/ads/sofa-nairobi-4"]);
  });
});

describe("other pages", () => {
  it("corrects old county spellings", async () => {
    expect(await resolve("/counties/muranga", new URLSearchParams())).toEqual({ redirect: "/counties/murang-a" });
    expect(await resolve("/counties/atlantis", new URLSearchParams())).toBeNull();
  });
  it("hides empty category pages from Google", async () => {
    database((p) => (p.startsWith("categories") ? [{ id: "c1", name: "Vehicles" }] : []));
    expect(await resolve("/search", new URLSearchParams("category=Vehicles&county=Lamu"))).toMatchObject({ index: false });
  });
  it("escapes text from sellers", () => {
    const html = fill('<html><head></head><body><div id="root"></div></body></html>', { title: '"><script>x', description: "", canonical: "/", body: "" });
    expect(html).not.toContain("<script>x");
  });
});

it("sitemaps fail loudly instead of coming back short", async () => {
  database(() => 500);
  await expect(build("listings-p1")).rejects.toThrow();
});

describe("published items", () => {
  const job = (deadline: string) => ({ slug: "driver", kind: "job", name: "Driver", organisation: "Acme", description: "Drive", county: "Embu", details: { deadline, job_type: "Full Time" }, created_at: "2026-12-01" });
  it("gives an open job its job details and drops a closed one from search", async () => {
    database((p) => (p.startsWith("directory_profiles") && p.includes("slug=eq.") ? [job("2099-01-01")] : []));
    expect((await visit("/jobs/driver")).body).toContain('"@type":"JobPosting"');
    database((p) => (p.startsWith("directory_profiles") ? [job("2020-01-01")] : []));
    expect((await visit("/jobs/driver")).body).toContain("noindex");
    expect(await build("directory")).not.toContain("/jobs/driver");
  });
  it("lists photos in the sitemap", async () => {
    database((p) => (p.startsWith("digital_products") ? [{ slug: "cv", images: ["https://x/cv.jpg"], created_at: "2026-12-01" }] : []));
    expect(await build("content")).toContain("<image:loc>https://x/cv.jpg</image:loc>");
  });
  it("sends a campaign to its own section and a shop to one address", async () => {
    const id = "11111111-1111-4111-8111-111111111111", owner = "22222222-2222-4222-8222-222222222222";
    database((p) => (p.startsWith("banner_campaigns") ? [{ id, slug: "jane", category: "politician", business_name: "Jane" }] : p.startsWith("business_profiles") ? [{ id, user_id: owner, business_name: "Shop" }] : []));
    expect(await resolve("/banners/jane", new URLSearchParams())).toEqual({ redirect: "/politics/jane" });
    expect(await resolve("/business-profile", new URLSearchParams({ id: owner }))).toEqual({ redirect: `/business-profile?id=${id}` });
  });
});

it("the page template carries no hidden text or details of its own about an item", () => {
  const html = readFileSync("index.html", "utf8");
  expect(html).not.toMatch(/display:\s*none|<h1|<a |FAQPage|BreadcrumbList|LocalBusiness/);
});
