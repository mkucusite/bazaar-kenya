/** Sellers often post one item many times. These helpers show each item once. */

export interface HomeAdRow {
  id: string;
  slug: string | null;
  title: string;
  price: number | null;
  county: string | null;
  town: string | null;
  images: string[] | null;
  badge: string | null;
  condition: string | null;
  phone: string | null;
  whatsapp: string | null;
  created_at: string | null;
  categories: { name: string } | null;
}

/** Drops the endings that only exist to make a copied ad look different. */
export const cleanTitle = (title: string) =>
  title
    .replace(/\s*-\s*Genuine & Sealed\s*$/i, "")
    .replace(/\s*\(Best Price in [^)]*\)\s*$/i, "")
    .trim();

/** Sellers may leave the price out. */
export const priceLabel = (price: number | null) => (Number(price) ? `KSh ${Number(price).toLocaleString()}` : "Ask for price");

const photoKey = (ad: HomeAdRow) => ad.images?.[0]?.split("?")[0] || "";

/** Massage has its own section and is often filed under Vehicles or Property, so it stays out of the general ads. */
const belongsElsewhere = (ad: HomeAdRow) => /\bmassage\b/i.test(ad.title);

/**
 * One entry per item, in the order given. When an item was posted in several
 * counties, the copy from the visitor's own county is the one shown.
 */
export const distinctAds = (ads: HomeAdRow[], county?: string | null): HomeAdRow[] => {
  const result: HomeAdRow[] = [];
  const seen = new Map<string, number>();
  for (const ad of ads) {
    const photo = photoKey(ad);
    if (!photo || belongsElsewhere(ad)) continue;
    const titleKey = `t:${cleanTitle(ad.title).toLowerCase()}`;
    const imageKey = `i:${photo}`;
    const at = seen.get(titleKey) ?? seen.get(imageKey);
    if (at === undefined) {
      seen.set(titleKey, result.length);
      seen.set(imageKey, result.length);
      result.push(ad);
    } else if (county && ad.county === county && result[at].county !== county) {
      result[at] = ad;
    }
  }
  return result;
};

/** Moves a seller's third and later ads to the back, so one seller cannot fill the first screen. */
export const spreadSellers = (ads: HomeAdRow[], limit = 2): HomeAdRow[] => {
  const counts = new Map<string, number>();
  const front: HomeAdRow[] = [];
  const back: HomeAdRow[] = [];
  for (const ad of ads) {
    const seller = ad.phone || ad.id;
    const count = (counts.get(seller) || 0) + 1;
    counts.set(seller, count);
    (count <= limit ? front : back).push(ad);
  }
  return [...front, ...back];
};

/** Takes one ad from each category in turn, so the first row is never all phones. */
export const mixCategories = (ads: HomeAdRow[]): HomeAdRow[] => {
  const groups = new Map<string, HomeAdRow[]>();
  for (const ad of ads) {
    const name = ad.categories?.name || "Other";
    groups.set(name, [...(groups.get(name) || []), ad]);
  }
  const queues = [...groups.values()];
  const mixed: HomeAdRow[] = [];
  for (let i = 0; mixed.length < ads.length; i++) {
    for (const queue of queues) if (queue[i]) mixed.push(queue[i]);
  }
  return mixed;
};
