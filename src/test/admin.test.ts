import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { priceError } from "@/components/admin/AdminPrices";
import { groupReports } from "@/components/admin/AdminReports";
import { cleanAddress } from "@/components/admin/AdminSearchTitles";
import { searchTerm } from "@/components/admin/kit";
import { FAQS, INFO_PAGES } from "@/data/info-pages";
import { infoHtml, parseInfo } from "@/lib/info-text";
import { resolve, withAdminText } from "../../api/render";

describe("admin", () => {
  it("shows one decision per reported item and skips settled reports", () => {
    const item = { id: "1", slug: "car", title: "Car", is_hidden_by_report: true };
    const got = groupReports("ad", [
      { reason: "Scam", status: "pending", created_at: "2026-12-02", item },
      { reason: "Fake", status: "needs_review", created_at: "2026-12-03", item },
      { reason: "Old", status: "resolved", created_at: "2026-12-04", item: { ...item, id: "2" } },
      { reason: "Gone", status: "pending", created_at: "2026-12-04", item: null },
    ]);
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ path: "/ads/car", reasons: ["Scam", "Fake"], last: "2026-12-03" });
  });
  it("opens a reported politics campaign at its politics address", () => {
    const [got] = groupReports("campaign", [{ reason: "x", status: "pending", created_at: "1", item: { id: "9", business_name: "A", category: "politician" } }]);
    expect(got.path).toBe("/politics/9");
  });
  it("accepts whole prices or an empty box only", () => {
    expect(priceError({ boost_gold_price: "599", boost_bump_price: "" })).toBeNull();
    for (const bad of ["0", "-5", "9.5", "abc"]) expect(priceError({ boost_gold_price: bad })).toContain("Gold");
  });
  it("reads a page address however it is pasted", () => {
    for (const v of ["https://www.kenyaadverts.com/ads/red-car/?x=1", "ads/red-car", "/ads/red-car#top"]) expect(cleanAddress(v)).toBe("/ads/red-car");
    expect(cleanAddress("https://www.kenyaadverts.com")).toBe("/");
  });
  it("keeps filter characters out of a search", () => expect(searchTerm("a,b)%(c*")).toBe("a b c"));
  it("puts the admin's title first and keeps the automatic one when a box is empty", () => {
    const page = { title: "Auto", description: "Auto text", body: "b" };
    expect(withAdminText(page, { meta_title: "Mine", meta_description: " " })).toEqual({ ...page, title: "Mine" });
    expect(withAdminText(page, undefined)).toEqual(page);
  });
});

describe("help and legal pages", () => {
  it("turns text into lists, links and safe HTML", () => {
    expect(parseInfo("Hi\n- one\n- two").map((b) => [b.list, b.lines.length])).toEqual([[false, 1], [true, 2]]);
    expect(infoHtml([{ title: "A & B", text: "See [tips](/safety-tips) <b>" }])).toBe('<section><h2>A &amp; B</h2><p>See <a href="/safety-tips">tips</a> &lt;b&gt;</p></section>');
  });
  it("gives search engines the same text visitors read", async () => {
    for (const slug of Object.keys(INFO_PAGES)) {
      const page = (await resolve(`/${slug}`, new URLSearchParams())) as { body: string };
      expect(page.body).toContain(infoHtml(INFO_PAGES[slug]));
      expect(page.body).not.toMatch(/millions|PayHero|\.co\.ke/);
    }
    const faqs = (await resolve("/faqs", new URLSearchParams())) as { body: string };
    expect(faqs.body.match(/<h2>/g)).toHaveLength(FAQS.length);
  });
});
