import { describe, expect, it } from "vitest";
import { cleanTitle, distinctAds, mixCategories, priceLabel, spreadSellers, type HomeAdRow } from "@/lib/distinct-ads";

const ad = (over: Partial<HomeAdRow>): HomeAdRow => ({
  id: Math.random().toString(), slug: "s", title: "Sofa", price: 100, county: "Nairobi", town: null,
  images: ["https://x.test/a.jpg?w=600"], badge: null, condition: null, phone: null, whatsapp: null,
  created_at: null, categories: { name: "Vehicles" }, ...over,
});

describe("homepage ads", () => {
  it("removes the endings used on copied titles", () => {
    expect(cleanTitle("JBL Speaker - Genuine & Sealed")).toBe("JBL Speaker");
    expect(cleanTitle("Toyota Vitz (Best Price in Nakuru)")).toBe("Toyota Vitz");
    expect(cleanTitle("Mazda Demio (Low Mileage)")).toBe("Mazda Demio (Low Mileage)");
  });

  it("shows a copied item once, matched by title or photo", () => {
    const rows = [
      ad({ id: "1" }),
      ad({ id: "2", title: "Sofa - Genuine & Sealed", images: ["https://x.test/b.jpg"] }),
      ad({ id: "3", title: "Couch", images: ["https://x.test/a.jpg?w=800"] }),
      ad({ id: "4", title: "Table", images: ["https://x.test/c.jpg"] }),
    ];
    expect(distinctAds(rows).map((a) => a.id)).toEqual(["1", "4"]);
  });

  it("prefers the copy from the visitor's county", () => {
    expect(distinctAds([ad({ id: "1" }), ad({ id: "2", county: "Kisumu" })], "Kisumu").map((a) => a.id)).toEqual(["2"]);
  });

  it("skips ads with no photo or a section of their own", () => {
    expect(distinctAds([ad({ images: null }), ad({ title: "Private Massage" })])).toEqual([]);
  });

  it("labels ads that have no price", () => {
    expect(priceLabel(0)).toBe("Ask for price");
    expect(priceLabel(25000)).toBe("KSh 25,000");
  });

  it("alternates categories and keeps every ad", () => {
    const rows = [ad({ id: "1" }), ad({ id: "2" }), ad({ id: "3", categories: { name: "Jobs" } }), ad({ id: "4", categories: null })];
    expect(mixCategories(rows).map((a) => a.id)).toEqual(["1", "3", "4", "2"]);
  });

  it("moves a seller's extra ads to the back", () => {
    const rows = [ad({ id: "1", phone: "07" }), ad({ id: "2", phone: "07" }), ad({ id: "3", phone: "07" }), ad({ id: "4", phone: "01" })];
    expect(spreadSellers(rows).map((a) => a.id)).toEqual(["1", "2", "4", "3"]);
  });
});
