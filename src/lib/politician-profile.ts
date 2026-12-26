export type PoliticianProfile = Record<string, any> & {
  name: string;
  position?: string;
  region?: string;
  county?: string;
  bio?: string;
  tagline?: string;
  party_name?: string;
  party_abbr?: string;
};

const PROFILE_CORRECTIONS: Record<string, Partial<PoliticianProfile>> = {
  "moses-wetangula-bungoma": {
    position: "Speaker of the National Assembly",
    region: "Kenya",
    county: "Bungoma",
    region_type: "National",
    tagline: "Speaker of the National Assembly of Kenya",
    party_name: "FORD–Kenya",
    party_abbr: "FORD–Kenya",
    bio: "Moses Wetangula is a Kenyan politician serving as Speaker of the National Assembly. He previously represented Bungoma County in the Senate and served as Minister for Foreign Affairs. He is the party leader of FORD–Kenya.",
  },
};

/** The seats voters choose in a Kenyan general election, highest first. */
export const SEATS = ["President", "Governor", "Senator", "Woman Rep", "MP", "MCA"];

/** The source data spells the same seat several ways, and uses "County" or "Constituency" where no seat is known. */
export const normalisePosition = (position?: string | null): string => {
  const p = (position || "").trim();
  if (/^(members? of parliament|mp)$/i.test(p)) return "MP";
  if (/^wom[ae]n rep/i.test(p)) return "Woman Rep";
  if (/^(constituency|county|politician|political profile)$/i.test(p)) return "";
  return p;
};

/**
 * Many photos in the source data were matched by a search and show maps, flags, buildings or strangers.
 * Keep Parliament's own portraits and campaign uploads; keep a Wikimedia photo only when its file name
 * contains at least two parts of this person's name. Everyone else gets their initials.
 */
export const realPhoto = (name: string, photo?: string | null): string | null => {
  if (!photo) return null;
  if (/parliament\.go\.ke|\/candidate-photos\//.test(photo)) return photo;
  if (!/upload\.wikimedia\.org/.test(photo) || /\.svg/i.test(photo)) return null;
  let file = photo.split("/").pop() || "";
  try { file = decodeURIComponent(file); } catch { /* keep the raw file name */ }
  const fileWords = file.toLowerCase().split(/[^a-z]+/);
  const parts = name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2);
  return parts.filter((w) => fileWords.includes(w)).length >= 2 ? photo : null;
};

export const getAccuratePoliticianProfile = <T extends PoliticianProfile>(profile: T): T => {
  const correction = PROFILE_CORRECTIONS[String(profile.slug || "")];
  const merged = { ...profile, ...correction } as T;
  return { ...merged, position: normalisePosition(merged.position), photo: realPhoto(merged.name, merged.photo) };
};

export const politicianRoleLabel = (profile: PoliticianProfile) =>
  profile.position?.trim() || "Political profile";