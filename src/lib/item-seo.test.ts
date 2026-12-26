import { describe, expect, it } from "vitest";
import { adDescription, adSchema, adTitle, businessTitle, campaignSchema, campaignTitle, digitalSchema, eventDescription, eventSchema, eventStale, eventTitle } from "./item-seo";

const ad = { id: "1", title: "Toyota Vitz 2015", description: "Clean car", price: 650000, condition: "Used", county: "Nakuru", town: "Naivasha", images: ["https://x/a.jpg", "/placeholder.svg"], attributes: { brand: "Toyota" } };
const event = { title: "Jazz Night", description: "Live band", start_at: "2027-03-06T16:00:00Z", location: "Alliance Hall", ticket_price: 1500, is_paid: true, capacity: 10, attendee_count: 10 };

describe("ads", () => {
  it("adds the county once", () => {
    expect(adTitle(ad)).toBe("Toyota Vitz 2015 in Nakuru");
    expect(adTitle({ title: "A".repeat(60), county: "Nakuru" })).toBe("A".repeat(60));
    expect(adTitle({ title: "Plot in Nakuru town", county: "Nakuru" })).toBe("Plot in Nakuru town");
  });
  it("gives price, place and brand, and no invented rating", () => {
    const s: any = adSchema(ad, "u", "Vehicles");
    expect(s).toMatchObject({ "@type": "Product", brand: { name: "Toyota" }, image: ["https://x/a.jpg"], offers: { price: "650000", itemCondition: "https://schema.org/UsedCondition" } });
    expect(JSON.stringify(s)).not.toContain("ggregateRating");
  });
  it("does not send Google a product without a price", () => {
    expect(adSchema({ ...ad, price: 0 }, "u")["@type"]).toBe("WebPage");
    expect(adSchema({ ...ad, price: 0 }, "u", null, [{ rating: 4 }])["@type"]).toBe("Product");
  });
  it("does not call a service used", () => {
    expect(JSON.stringify(adSchema({ ...ad, attributes: { service_type: "Software" } }, "u"))).not.toContain("UsedCondition");
  });
  it("fills out a short description", () => {
    expect(adDescription(ad)).toBe("Toyota Vitz 2015 for KSh 650,000 in Naivasha, Nakuru. Clean car. See photos, price and seller contacts on KenyaAdvert.");
  });
});

describe("events", () => {
  it("dates the title in Kenyan time and names the price", () => {
    expect(eventTitle({ ...event, start_at: "2027-03-06T22:00:00Z" })).toBe("Jazz Night, 7 Mar 2027");
    expect(eventDescription(event)).toContain("Tickets KSh 1,500");
  });
  it("marks a full event sold out", () => {
    expect((eventSchema(event, "u") as any).offers).toMatchObject({ price: "1500", availability: "https://schema.org/SoldOut" });
  });
  it("leaves search a month after it ends", () => {
    expect(eventStale(event, Date.parse("2027-04-01"))).toBe(false);
    expect(eventStale(event, Date.parse("2027-04-10"))).toBe(true);
  });
});

it("describes digital products, campaigns and shops", () => {
  expect(digitalSchema({ title: "CV pack", price: 300, seller_name: "Asha" }, "u")).toMatchObject({ brand: { name: "Asha" }, offers: { price: "300" } });
  const aspirant = { business_name: "Jane Doe", category: "politician", running_position: "MCA", county: "Embu", target_url: "https://www.kenyaadverts.com/politics/x" };
  expect(campaignTitle(aspirant)).toBe("Jane Doe, MCA aspirant, Embu 2027");
  expect((campaignSchema(aspirant, "u") as any).mainEntity).toMatchObject({ "@type": "Person", sameAs: undefined });
  expect(businessTitle({ business_name: "Toyzoona", location: "Nairobi" })).toBe("Toyzoona, Nairobi: Shop, Prices & Contacts");
});
