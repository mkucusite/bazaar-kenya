// What Google reads about each thing people publish. Used by the server (/api/render)
// and by the app, so both always say the same. No "@/" imports: the server cannot resolve them.
import { normaliseUrl, stripHtml } from "./directory.js";

const KENYA = "KE";
const photos = (list?: (string | null | undefined)[] | null) => (list || []).filter((i): i is string => !!i && /^https?:/.test(i));
const cut = (v: string, max: number) => (v.length > max ? `${v.slice(0, max - 1).trim()}…` : v);
const text = (v: string | null | undefined, fallback: string) => cut(stripHtml(v) || fallback, 5000);
export const placeOf = (...parts: (string | null | undefined)[]) => [...new Set(parts.map((p) => p?.trim()).filter(Boolean))].join(", ");

/** Adds a closing line only when the publisher wrote too little to fill a search result. */
export const fullDescription = (v: string, tail: string) => {
  const line = stripHtml(v);
  return line.length < 110 ? `${line.replace(/[\s.]+$/, "")}. ${tail}` : line;
};

// ---------- Ads ----------

export interface SeoAd {
  id?: string; title: string; description?: string | null; price?: number | null; condition?: string | null; county?: string | null; town?: string | null;
  images?: string[] | null; attributes?: Record<string, unknown> | null; created_at?: string | null;
}
export interface SeoReview { rating: number | null; body?: string | null; guest_name?: string | null }

/** "Used" is only a form default on services, so it is not repeated to Google there. */
export const adCondition = (ad: SeoAd) => (ad.attributes?.service_type || ad.attributes?.service_area ? "" : ad.condition || "");

/** Adds the place people search with, unless the seller already wrote it or it would not fit in a search result. */
export const adTitle = (ad: Pick<SeoAd, "title" | "county">) => {
  const title = ad.title.replace(/\s+/g, " ").trim();
  const placed = `${title} in ${ad.county}`;
  return !ad.county || placed.length > 65 || title.toLowerCase().includes(ad.county.toLowerCase()) ? title : placed;
};

export const adDescription = (ad: SeoAd) => {
  const place = placeOf(ad.town, ad.county);
  const lead = `${ad.title.trim()}${Number(ad.price) > 0 ? ` for KSh ${Number(ad.price).toLocaleString("en-KE")}` : ""}${place ? ` in ${place}` : ""}`;
  return fullDescription(`${lead}. ${stripHtml(ad.description)}`, "See photos, price and seller contacts on KenyaAdvert.");
};

const CONDITION: Record<string, string> = { new: "New", refurbished: "Refurbished", used: "Used" };

export const adSchema = (ad: SeoAd, url: string, category?: string | null, reviews: SeoReview[] = []) => {
  const images = photos(ad.images);
  const description = text(ad.description, ad.title);
  const rated = reviews.filter((r) => Number(r.rating) > 0);
  // Google rejects a Product that has neither a price nor a review.
  if (!(Number(ad.price) > 0) && !rated.length) return { "@type": "WebPage", name: ad.title.trim(), description, url, primaryImageOfPage: images[0], datePublished: ad.created_at || undefined };
  const condition = CONDITION[adCondition(ad).toLowerCase()];
  const brand = typeof ad.attributes?.brand === "string" && !/^(multi|other|any|none|n\/?a)$/i.test(ad.attributes.brand.trim()) ? ad.attributes.brand.trim() : "";
  const place = placeOf(ad.town, ad.county);
  return {
    "@type": "Product", name: ad.title.trim(), description, url, sku: ad.id, category: category || undefined, image: images.length ? images : undefined,
    brand: brand ? { "@type": "Brand", name: brand } : undefined,
    // Real reviews only: invented ratings break Google's rules.
    ...(rated.length && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: (rated.reduce((n, r) => n + Number(r.rating), 0) / rated.length).toFixed(1), reviewCount: rated.length, bestRating: 5, worstRating: 1 },
      review: rated.slice(0, 5).map((r) => ({ "@type": "Review", reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 }, author: { "@type": "Person", name: r.guest_name || "KenyaAdvert buyer" }, reviewBody: r.body || undefined })),
    }),
    offers: Number(ad.price) > 0 ? {
      "@type": "Offer", price: String(Number(ad.price)), priceCurrency: "KES", availability: "https://schema.org/InStock", url,
      itemCondition: condition ? `https://schema.org/${condition}Condition` : undefined,
      areaServed: place ? { "@type": "Place", name: `${place}, Kenya` } : undefined,
    } : undefined,
  };
};

// ---------- Events ----------

export interface SeoEvent {
  title: string; description?: string | null; start_at: string; end_at?: string | null; location?: string | null; is_virtual?: boolean | null; host_name?: string | null;
  ticket_price?: number | null; is_paid?: boolean | null; capacity?: number | null; attendee_count?: number | null; cover_image?: string | null; gallery_images?: string[] | null;
  created_at?: string | null; timezone?: string | null;
}

/** An event with no end time counts as over six hours after it starts. */
export const eventEnd = (e: Pick<SeoEvent, "start_at" | "end_at">) => (e.end_at ? new Date(e.end_at).getTime() : new Date(e.start_at).getTime() + 6 * 3_600_000);

/** Search keeps an event for a month after it ends, then drops it. */
export const eventStale = (e: Pick<SeoEvent, "start_at" | "end_at">, now = Date.now()) => now > eventEnd(e) + 30 * 86_400_000;

export const eventPrice = (e: SeoEvent) => (e.is_paid === false ? 0 : Number(e.ticket_price) || 0);
const eventDay = (e: SeoEvent, options: Intl.DateTimeFormatOptions) => new Date(e.start_at).toLocaleString("en-GB", { timeZone: "Africa/Nairobi", ...options });
export const eventTitle = (e: SeoEvent) => `${e.title.trim()}, ${eventDay(e, { day: "numeric", month: "short", year: "numeric" })}`;
export const eventDescription = (e: SeoEvent) => {
  const price = eventPrice(e);
  return fullDescription(
    `${e.title.trim()}, ${eventDay(e, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true })}. ${e.is_virtual ? "Online" : e.location || "Kenya"}. ${price ? `Tickets KSh ${price.toLocaleString("en-KE")}` : "Free entry"}. ${stripHtml(e.description)}`,
    "Reserve your place on KenyaAdvert.",
  );
};

export const eventSchema = (e: SeoEvent, url: string) => {
  const images = photos([...(e.gallery_images?.length ? e.gallery_images : [e.cover_image])]);
  const full = !!e.capacity && Number(e.attendee_count) >= e.capacity;
  return {
    "@type": "Event", name: e.title.trim(), url, description: text(e.description, e.title), image: images.length ? images : undefined,
    startDate: e.start_at, endDate: e.end_at || undefined, eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: `https://schema.org/${e.is_virtual ? "Online" : "Offline"}EventAttendanceMode`,
    location: e.is_virtual ? { "@type": "VirtualLocation", url } : { "@type": "Place", name: e.location || "Kenya", address: { "@type": "PostalAddress", streetAddress: e.location || undefined, addressCountry: KENYA } },
    organizer: e.host_name ? { "@type": "Organization", name: e.host_name, url } : undefined,
    offers: { "@type": "Offer", price: String(eventPrice(e)), priceCurrency: "KES", availability: `https://schema.org/${full ? "SoldOut" : "InStock"}`, validFrom: e.created_at || undefined, url },
  };
};

// ---------- Digital products ----------

export interface SeoDigital { id?: string; title: string; short_description?: string | null; description?: string | null; price?: number | null; images?: string[] | null; category?: string | null; seller_name?: string | null }

export const digitalSchema = (p: SeoDigital, url: string) => {
  const images = photos(p.images);
  return {
    "@type": "Product", name: p.title.trim(), description: text(p.short_description || p.description, p.title), url, sku: p.id, category: p.category || "Digital product", image: images.length ? images : undefined,
    brand: p.seller_name ? { "@type": "Brand", name: p.seller_name } : undefined,
    offers: { "@type": "Offer", price: String(Number(p.price) || 0), priceCurrency: "KES", availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition", url },
  };
};

// ---------- Banner campaigns ----------

export interface SeoCampaign {
  business_name: string; description?: string | null; slogan?: string | null; category?: string | null; banner_image?: string | null; gallery_images?: string[] | null;
  county?: string | null; party_name?: string | null; running_position?: string | null; target_url?: string | null; manifesto_points?: string[] | null;
}

export const campaignTitle = (b: SeoCampaign) =>
  b.category === "politician"
    ? [b.business_name.trim(), b.running_position ? `${b.running_position} aspirant` : "Aspirant", b.county ? `${b.county} 2027` : "Kenya 2027"].join(", ")
    : `${b.business_name.trim()}${b.county ? ` in ${b.county}` : " in Kenya"}`;

export const campaignDescription = (b: SeoCampaign) => {
  const who = b.category === "politician"
    ? `${b.business_name.trim()} is running${b.running_position ? ` for ${b.running_position}` : ""}${b.county ? ` in ${b.county}` : ""}${b.party_name ? ` with ${b.party_name}` : ""}`
    : b.business_name.trim();
  return fullDescription([who, b.slogan?.trim().replace(/[.\s]+$/, ""), stripHtml(b.description)].filter(Boolean).join(". "), b.category === "politician" ? "Read the pledges and share the campaign on KenyaAdvert." : "See what they offer and reach them on KenyaAdvert.");
};

export const campaignSchema = (b: SeoCampaign, url: string) => {
  const images = photos(b.gallery_images?.length ? b.gallery_images : [b.banner_image]);
  const site = b.target_url && !/kenyaadverts\.com/i.test(b.target_url) ? [normaliseUrl(b.target_url)] : undefined;
  const shared = { name: b.business_name.trim(), description: text(b.description || b.slogan, b.business_name), url, image: images.length ? images : undefined, sameAs: site };
  return b.category === "politician"
    ? { "@type": "ProfilePage", url, mainEntity: { "@type": "Person", ...shared, jobTitle: b.running_position ? `${b.running_position} aspirant` : undefined, affiliation: b.party_name ? { "@type": "Organization", name: b.party_name } : undefined } }
    : { "@type": "Organization", ...shared, areaServed: b.county ? { "@type": "Place", name: `${b.county}, Kenya` } : undefined };
};

// ---------- Business pages ----------

export interface SeoBusiness { id?: string; business_name: string; description?: string | null; location?: string | null; logo_url?: string | null; cover_url?: string | null; phone?: string | null; website?: string | null }

export const businessTitle = (p: SeoBusiness) => `${p.business_name.trim()}${p.location && !p.business_name.toLowerCase().includes(p.location.toLowerCase()) ? `, ${p.location.trim()}` : ""}: Shop, Prices & Contacts`;
export const businessDescription = (p: SeoBusiness) => fullDescription(`${p.business_name.trim()}${p.location ? ` in ${p.location.trim()}` : ""}. ${stripHtml(p.description)}`, "See what they sell and how to reach them on KenyaAdvert.");
export const businessSchema = (p: SeoBusiness, url: string) => ({
  "@type": "LocalBusiness", name: p.business_name.trim(), description: text(p.description, p.business_name), url,
  image: photos([p.logo_url, p.cover_url])[0], telephone: p.phone || undefined, sameAs: p.website ? [normaliseUrl(p.website)] : undefined,
  address: { "@type": "PostalAddress", addressLocality: p.location || undefined, addressCountry: KENYA },
});
