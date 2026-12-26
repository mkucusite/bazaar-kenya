// Shared by the sitemap and the crawler renderer, so both always agree on which
// pages exist, which are worth indexing, and which address is the main one.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const SITE = "https://www.kenyaadverts.com";

const SB_URL =
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "https://nyeztcbergadtwjcldnn.supabase.co";
// Public (anon) key only: these pages must never show anything a visitor could not see.
const SB_KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im55ZXp0Y2JlcmdhZHR3amNsZG5uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzMTA5MDgsImV4cCI6MjExMzg4NjkwOH0.SAX1z0pwNHIt38TeV88rUeKtYu_2Mg6IoWisGM_Stjw";

/** Reads rows from the database. Throws on failure, so an outage is never mistaken for "page not found". */
export async function rows<T = any>(path: string, from = 0, to = 999): Promise<T[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(`${SB_URL}/rest/v1/${path}`, {
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, Range: `${from}-${to}` },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) throw new Error(`Database ${res.status} for ${path.split("?")[0]}`);
      return await res.json();
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
}

export async function allRows<T = any>(path: string, max = 20000): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < max; from += 1000) {
    const page = await rows<T>(path, from, from + 999);
    out.push(...page);
    if (page.length < 1000) break;
  }
  return out;
}

export const COUNTIES = ["Mombasa","Kwale","Kilifi","Tana River","Lamu","Taita-Taveta","Garissa","Wajir","Mandera","Marsabit","Isiolo","Meru","Tharaka-Nithi","Embu","Kitui","Machakos","Makueni","Nyandarua","Nyeri","Kirinyaga","Murang'a","Kiambu","Turkana","West Pokot","Samburu","Trans-Nzoia","Baringo","Uasin Gishu","Elgeyo-Marakwet","Nandi","Laikipia","Nakuru","Narok","Kajiado","Kericho","Bomet","Kakamega","Vihiga","Bungoma","Busia","Siaya","Kisumu","Homa Bay","Migori","Kisii","Nyamira","Nairobi"];

/** Same rule as slugify() in src/data/elections2027.ts, so /counties/murang-a matches the app. */
export const slugify = (s: string) =>
  (s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/** Loose key for matching old spellings such as "muranga" or "Murang'a". */
export const looseKey = (s: string) => slugify(s).replace(/-/g, "");
export const findCounty = (v: string) => COUNTIES.find((c) => looseKey(c) === looseKey(v)) || null;

export const DIRECTORY_PATHS: Record<string, string> = { doctor: "doctors", developer: "developers", wellness: "wellness", job: "jobs", hotel: "hotels", vehicle: "vehicles", tour: "tours", restaurant: "restaurants", salon: "salons", school: "schools", fitness: "gyms", artisan: "artisans", "event-service": "event-services" };

export const LIVE_ADS = "ads?status=eq.active&is_listed=eq.true&is_hidden_by_report=eq.false";

export interface AdKey { slug: string; title: string; description?: string | null; images?: string[] | null; created_at?: string }

/** Bulk-posted ads differ only by these endings: "… - Genuine & Sealed", "… (Best Price in Nakuru)". */
const COPY_ENDING = /\s*(?:[-–—]\s*Genuine & Sealed|\(Best Price in [^)]*\))\s*$/i;
export const titleBase = (t: string) => (t || "").replace(COPY_ENDING, "").trim();
const titleKey = (t: string) => titleBase(t).replace(/\s+/g, " ").toLowerCase();

/**
 * Maps every ad to its main copy. Two ads are copies when they share a title AND
 * either the same first photo or the same description. The oldest one wins.
 */
export function mainCopies<T extends AdKey>(ads: T[]): Map<string, T> {
  const sorted = [...ads].sort((a, b) => (a.created_at || "").localeCompare(b.created_at || "") || a.slug.localeCompare(b.slug));
  const mains = new Map<string, T[]>();
  const result = new Map<string, T>();
  for (const ad of sorted) {
    const key = titleKey(ad.title);
    const group = mains.get(key) || [];
    const main = group.find(
      (m) =>
        (!!ad.images?.[0] && m.images?.[0] === ad.images[0]) ||
        (!!ad.description && m.description === ad.description),
    );
    if (main) result.set(ad.slug, main);
    else {
      group.push(ad);
      mains.set(key, group);
      result.set(ad.slug, ad);
    }
  }
  return result;
}

let politicianCache: any[] | null = null;
export function politicians(): any[] {
  if (!politicianCache) {
    politicianCache = JSON.parse(readFileSync(join(process.cwd(), "src/data/politicians.json"), "utf8"));
  }
  return politicianCache!;
}

/** A job past its closing date leaves search; Google penalises sites that keep advertising it. */
export const jobClosed = (p: { kind?: string; details?: any }, now = Date.now()) =>
  p.kind === "job" && !!p.details?.deadline && new Date(`${String(p.details.deadline).slice(0, 10)}T23:59:59+03:00`).getTime() < now;

/** A business page with next to nothing on it is not worth a place in search. */
export const businessReady = (p: { description?: string | null }) => (p.description || "").trim().length >= 40;
