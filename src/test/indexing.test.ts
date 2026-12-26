// @vitest-environment node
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
