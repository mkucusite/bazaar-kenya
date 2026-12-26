// Serves search engines and link previews a complete page for any public address:
// real title, canonical, content and status code. The React app still boots on top.
//
// 200 = page exists   301 = moved   404 = gone   503 = database down, try later
import { COUNTIES, DIRECTORY_PATHS, LIVE_ADS, SITE, findCounty, looseKey, mainCopies, politicians, rows, slugify, titleBase } from "./_seo-data.js";
import { SERVICE_TOPICS } from "../src/lib/services.js";
import { ASPIRANTS, POSITION_LABEL, type Position } from "../src/data/elections2027.js";

interface Page {
  title: string;
  description: string;
  canonical: string;
  body: string;
  image?: string;
  type?: string;
  index?: boolean;
  schema?: object[];
}
type Result = Page | { redirect: string } | null;

const INDEX = "index, follow, max-image-preview:large, max-snippet:-1";
const NOINDEX = "noindex, follow";

const esc = (v: unknown) =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = (v?: string | null) =>
  (v || "").replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
const clip = (v: string, max: number) => {
  const text = plain(v);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 25)).replace(/[\s,.;:–—-]+$/, "")}…`;
};
const ksh = (n: unknown) => (Number(n) > 0 ? `KSh ${Number(n).toLocaleString("en-KE")}` : "");
const paragraphs = (v?: string | null) =>
  (v || "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .split(/\n+/)
    .map((l) => l.replace(/\*\*/g, "").trim())
    .filter(Boolean)
    .map((l) => (/^#{1,4}\s/.test(l) ? `<h2>${esc(l.replace(/^#+\s*/, ""))}</h2>` : `<p>${esc(l.replace(/^[-*]\s+/, "• "))}</p>`))
    .join("\n");
const link = (href: string, text: string, extra = "") => `<li><a href="${esc(href)}">${esc(text)}</a>${extra ? ` ${esc(extra)}` : ""}</li>`;
const list = (heading: string, items: string[]) => (items.length ? `<section><h2>${esc(heading)}</h2><ul>${items.join("")}</ul></section>` : "");
const crumbs = (...items: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"] as [string, string], ...items].map(([name, path], i) => ({
    "@type": "ListItem", position: i + 1, name, item: `${SITE}${path}`,
  })),
});

const AD_CARD = "slug,title,price,county,town,images,description,created_at";
const adItems = (ads: any[], limit: number) => {
  const copies = mainCopies(ads);
  return ads
    .filter((a) => copies.get(a.slug) === a)
    .slice(0, limit)
    .map((a) => link(`/ads/${a.slug}`, a.title, [ksh(a.price), a.county].filter(Boolean).join(" · ")));
};
const q = encodeURIComponent;

// ---------- Individual records ----------

async function adPage(slug: string): Promise<Result> {
  const isId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slug);
  const [ad] = await rows(`${LIVE_ADS}&${isId ? "id" : "slug"}=eq.${q(slug)}&select=*,categories(name)&limit=1`);
  if (!ad) {
    if (isId) return null;
    // Same ad under a different copy number ("…-23" → "…-4"), different case, or its short ad code.
    const base = slug.toLowerCase().replace(/-\d{1,3}$/, "");
    if (/^[a-z0-9-]{8,}$/.test(base)) {
      const near = await rows(`${LIVE_ADS}&slug=like.${q(base)}*&select=${AD_CARD}&order=created_at.asc,slug.asc&limit=100`);
      const same = near.filter((a) => a.slug.replace(/-\d{1,3}$/, "") === base);
      if (same.length) return { redirect: `/ads/${mainCopies(same).get(same[0].slug)!.slug}` };
    }
    if (/^[a-z0-9]{6,8}$/i.test(slug)) {
      const [byCode] = await rows(`${LIVE_ADS}&ad_code=eq.${q(slug.toUpperCase())}&select=slug&limit=1`);
      if (byCode?.slug) return { redirect: `/ads/${byCode.slug}` };
    }
    return null;
  }
  if (isId && ad.slug) return { redirect: `/ads/${ad.slug}` };

  const base = titleBase(ad.title);
  const pattern = base.replace(/[^\p{L}\p{N} ]/gu, "*");
  const [group, related] = await Promise.all([
    rows(`${LIVE_ADS}&title=ilike.${q(`${pattern}*`)}&select=${AD_CARD}&order=created_at.asc,slug.asc&limit=200`),
    ad.category_id ? rows(`${LIVE_ADS}&category_id=eq.${ad.category_id}&id=neq.${ad.id}&select=${AD_CARD}&order=created_at.desc&limit=40`) : Promise.resolve([]),
  ]);
  const main = mainCopies(group.some((a) => a.slug === ad.slug) ? group : [...group, ad]).get(ad.slug)!;
  const category = ad.categories?.name as string | undefined;
  const place = [...new Set([ad.town, ad.county].filter(Boolean))].join(", ");
  const image = ad.images?.find((i: string) => /^https?:/.test(i));
  const canonical = `/ads/${main.slug}`;
  const condition: Record<string, string> = { new: "NewCondition", refurbished: "RefurbishedCondition", used: "UsedCondition" };
  return {
    title: clip(ad.county ? `${ad.title} in ${ad.county}` : ad.title, 65),
    description: clip(`${ad.title}${ad.price > 0 ? ` for ${ksh(ad.price)}` : ""}${place ? ` in ${place}` : ""}. ${plain(ad.description)}`, 158),
    canonical,
    image,
    type: "product",
    schema: [
      {
        "@type": "Product",
        name: ad.title,
        description: clip(ad.description || ad.title, 500),
        image: ad.images?.filter((i: string) => /^https?:/.test(i)),
        url: `${SITE}${canonical}`,
        category,
        ...(ad.price > 0 && {
          offers: {
            "@type": "Offer", price: String(ad.price), priceCurrency: "KES", availability: "https://schema.org/InStock", url: `${SITE}${canonical}`,
            ...(condition[String(ad.condition || "").toLowerCase()] && { itemCondition: `https://schema.org/${condition[String(ad.condition).toLowerCase()]}` }),
          },
        }),
      },
      crumbs(["Browse ads", "/search"], ...(category ? [[category, `/search?category=${q(category)}`] as [string, string]] : []), [ad.title, canonical]),
    ],
    body: `<h1>${esc(ad.title)}</h1>
<p>${[ksh(ad.price), ad.condition, place, category].filter(Boolean).map(esc).join(" · ")}</p>
${image ? `<img src="${esc(image)}" alt="${esc(ad.title)}" width="600"/>` : ""}
${paragraphs(ad.description)}
${category ? `<p><a href="/search?category=${q(category)}">More ${esc(category)} ads in Kenya</a></p>` : ""}
${list("Similar ads", adItems(related, 10))}`,
  };
}

async function blogPage(slug: string): Promise<Result> {
  const [p] = await rows(`blog_posts?is_published=eq.true&slug=eq.${q(slug)}&select=*&limit=1`);
  if (!p) return null;
  const more = await rows(`blog_posts?is_published=eq.true&slug=neq.${q(slug)}&select=slug,title&order=created_at.desc&limit=8`);
  return {
    title: clip(p.meta_title || p.title, 65),
    description: clip(p.meta_description || p.excerpt || p.content, 158),
    canonical: `/blog/${p.slug}`, image: p.image, type: "article",
    schema: [
      { "@type": "Article", headline: p.title, image: p.image || undefined, datePublished: p.created_at, dateModified: p.updated_at || p.created_at, author: { "@type": "Organization", name: p.author || "KenyaAdvert" }, mainEntityOfPage: `${SITE}/blog/${p.slug}` },
      crumbs(["Blog", "/blog"], [p.title, `/blog/${p.slug}`]),
    ],
    body: `<article><h1>${esc(p.title)}</h1>${paragraphs(p.content)}</article>${list("More guides", more.map((m) => link(`/blog/${m.slug}`, m.title)))}`,
  };
}

async function eventPage(slug: string): Promise<Result> {
  const [e] = await rows(`events?is_published=eq.true&is_hidden_by_report=eq.false&slug=eq.${q(slug)}&select=title,slug,description,cover_image,start_at,end_at,timezone,location,is_virtual,host_name,created_at,updated_at&limit=1`);
  if (!e) return null;
  const when = e.start_at ? new Date(e.start_at).toLocaleString("en-KE", { dateStyle: "full", timeStyle: "short", timeZone: e.timezone || "Africa/Nairobi" }) : "";
  return {
    title: clip(e.title, 65),
    description: clip(`${e.title}${e.location ? ` at ${e.location}` : ""}${when ? `, ${when}` : ""}. ${plain(e.description)}`, 158),
    canonical: `/events/${e.slug}`, image: e.cover_image,
    schema: [
      {
        "@type": "Event", name: e.title, startDate: e.start_at, endDate: e.end_at || undefined, description: clip(e.description || e.title, 500), image: e.cover_image || undefined,
        eventAttendanceMode: `https://schema.org/${e.is_virtual ? "Online" : "Offline"}EventAttendanceMode`,
        location: e.is_virtual ? { "@type": "VirtualLocation", url: `${SITE}/events/${e.slug}` } : { "@type": "Place", name: e.location || "Kenya", address: e.location || "Kenya" },
        organizer: e.host_name ? { "@type": "Organization", name: e.host_name } : undefined,
      },
      crumbs(["Events", "/events"], [e.title, `/events/${e.slug}`]),
    ],
    body: `<h1>${esc(e.title)}</h1><p>${[when, e.location].filter(Boolean).map(esc).join(" · ")}</p>${paragraphs(e.description)}<p><a href="/events">All events in Kenya</a></p>`,
  };
}

async function digitalPage(slug: string): Promise<Result> {
  const [p] = await rows(`digital_products?is_published=eq.true&slug=eq.${q(slug)}&select=slug,title,short_description,description,price,images,category,seo_title,seo_description&limit=1`);
  if (!p) return null;
  return {
    title: clip(p.seo_title || p.title, 65),
    description: clip(p.seo_description || p.short_description || p.description, 158),
    canonical: `/digital-store/${p.slug}`, image: p.images?.[0], type: "product",
    schema: [
      { "@type": "Product", name: p.title, description: clip(p.short_description || p.description, 500), image: p.images, category: p.category || undefined, offers: { "@type": "Offer", price: String(Number(p.price) || 0), priceCurrency: "KES", availability: "https://schema.org/InStock", url: `${SITE}/digital-store/${p.slug}` } },
      crumbs(["Digital store", "/digital-store"], [p.title, `/digital-store/${p.slug}`]),
    ],
    body: `<h1>${esc(p.title)}</h1><p>${esc(ksh(p.price) || "Free")}</p>${paragraphs(p.short_description)}${paragraphs(p.description)}<p><a href="/digital-store">More digital products</a></p>`,
  };
}

async function listingPage(kind: string, slug: string): Promise<Result> {
  const dir = DIRECTORY_PATHS[kind];
  const fields = "slug,kind,name,headline,description,meta_description,seo_title,organisation,county,town,price,price_label,images,tags";
  const [p] = await rows(`directory_profiles?is_published=eq.true&slug=eq.${q(slug)}&select=${fields}&limit=1`);
  if (!p) return null;
  if (p.kind !== kind) return DIRECTORY_PATHS[p.kind] ? { redirect: `/${DIRECTORY_PATHS[p.kind]}/${p.slug}` } : null;
  const place = [...new Set([p.town, p.county].filter(Boolean))].join(", ");
  const more = await rows(`directory_profiles?is_published=eq.true&kind=eq.${q(kind)}&slug=neq.${q(slug)}&select=slug,name,county&limit=10`);
  return {
    title: clip(p.seo_title || `${p.name}${place ? ` — ${place}` : ""}`, 65),
    description: clip(p.meta_description || `${p.name}. ${p.headline || ""} ${plain(p.description)}`, 158),
    canonical: `/${dir}/${p.slug}`, image: p.images?.[0],
    schema: [crumbs([HUBS[dir].h1, `/${dir}`], [p.name, `/${dir}/${p.slug}`])],
    body: `<h1>${esc(p.name)}</h1><p>${[p.headline, p.organisation, place, p.price_label || ksh(p.price)].filter(Boolean).map(esc).join(" · ")}</p>${paragraphs(p.description)}${p.tags?.length ? `<p>${esc(p.tags.join(", "))}</p>` : ""}${list("More listings", more.map((m) => link(`/${dir}/${m.slug}`, m.name, m.county || "")))}`,
  };
}

async function bannerPage(slug: string): Promise<Result> {
  const isId = /^[0-9a-f-]{36}$/i.test(slug);
  const [b] = await rows(`banner_campaigns?status=eq.active&is_hidden_by_report=eq.false&${isId ? "id" : "slug"}=eq.${q(slug)}&select=id,slug,business_name,description,slogan,category,banner_image,county,party_name,running_position&limit=1`);
  if (!b) return null;
  const canonical = `/${b.category === "politician" ? "politics" : "banners"}/${b.slug || b.id}`;
  return {
    title: clip([b.business_name, b.running_position, b.county].filter(Boolean).join(" — "), 65),
    description: clip([b.business_name, b.slogan, b.description].filter(Boolean).join(". "), 158),
    canonical, image: b.banner_image,
    body: `<h1>${esc(b.business_name)}</h1><p>${[b.running_position, b.county, b.party_name].filter(Boolean).map(esc).join(" · ")}</p>${paragraphs(b.slogan)}${paragraphs(b.description)}`,
  };
}

function politicianPage(slug: string): Result {
  const all = politicians();
  const p = all.find((x) => x.slug === slug);
  if (!p) return null;
  const where = p.region || p.county || "Kenya";
  const role = p.position || "Political profile";
  const related = all.filter((x) => x.slug !== slug && (x.county && x.county === p.county)).slice(0, 10);
  return {
    title: clip(`${p.name} — ${role}, ${where}`, 65),
    description: clip(`${p.name}, ${role}, ${where}. ${p.bio || ""}`, 158),
    canonical: `/politicians/${slug}`, image: p.photo,
    schema: [
      { "@type": "ProfilePage", mainEntity: { "@type": "Person", name: p.name, jobTitle: p.position || undefined, affiliation: p.party_name ? { "@type": "Organization", name: p.party_name } : undefined, image: p.photo || undefined, url: `${SITE}/politicians/${slug}` } },
      crumbs(["Politicians", "/politicians"], [p.name, `/politicians/${slug}`]),
    ],
    body: `<h1>${esc(p.name)}</h1><p>${[role, where, p.party_name].filter(Boolean).map(esc).join(" · ")}</p>${paragraphs(p.bio)}${findCounty(p.county || "") ? `<p><a href="/counties/${slugify(findCounty(p.county)!)}">${esc(p.county)} County 2027</a></p>` : ""}${list("Related profiles", related.map((r) => link(`/politicians/${r.slug}`, r.name, r.position || "")))}`,
  };
}

// ---------- Elections ----------

const aspirantsFor = (county: string) => {
  const key = Object.keys(ASPIRANTS).find((k) => looseKey(k) === looseKey(county));
  return key ? ASPIRANTS[key] : {};
};
const profilesIn = (county: string) => politicians().filter((p) => looseKey(p.county || "") === looseKey(county));

function countyPage(raw: string): Result {
  const county = findCounty(raw);
  if (!county) return null;
  const slug = slugify(county);
  if (raw !== slug) return { redirect: `/counties/${slug}` };
  const seats = aspirantsFor(county);
  const profiles = profilesIn(county);
  const seatLists = (Object.keys(seats) as Position[]).map((pos) =>
    `<section><h2><a href="/seats/${slug}/${pos}">${esc(`${county} ${POSITION_LABEL[pos]} 2027`)}</a></h2><ul>${seats[pos]!.map((a) => link(`/candidates/${slug}/${pos}/${slugify(a.name)}`, a.name, a.party)).join("")}</ul></section>`);
  return {
    title: clip(`${county} County 2027 Elections — Aspirants & Leaders`, 65),
    description: clip(`${county} County politics for Kenya's 2027 elections: ${profiles.length ? `${profiles.length} leader and aspirant profiles` : "seats and aspirants"} for governor, senator, woman representative, MP and MCA.`, 158),
    canonical: `/counties/${slug}`,
    index: profiles.length + seatLists.length > 0,
    schema: [crumbs(["Politicians", "/politicians"], [`${county} County`, `/counties/${slug}`])],
    body: `<h1>${esc(county)} County — 2027 elections</h1>${seatLists.join("")}${list(`Leaders and aspirants in ${county}`, profiles.slice(0, 80).map((p) => link(`/politicians/${p.slug}`, p.name, p.position || "")))}<p><a href="/search?county=${q(county)}">Ads in ${esc(county)}</a></p>`,
  };
}

function seatPage(rawCounty: string, pos: string): Result {
  const county = findCounty(rawCounty);
  const label = POSITION_LABEL[pos as Position];
  if (!county || !label) return null;
  const slug = slugify(county);
  if (rawCounty !== slug) return { redirect: `/seats/${slug}/${pos}` };
  const people = aspirantsFor(county)[pos as Position] || [];
  return {
    title: clip(`${county} ${label} Candidates 2027`, 65),
    description: clip(`${county} ${label} aspirants for Kenya's 2027 elections${people.length ? `: ${people.map((a) => a.name).join(", ")}` : ""}.`, 158),
    canonical: `/seats/${slug}/${pos}`,
    index: people.length > 0,
    schema: [crumbs([`${county} County`, `/counties/${slug}`], [label, `/seats/${slug}/${pos}`])],
    body: `<h1>${esc(`${county} ${label} candidates 2027`)}</h1>${people.length ? `<ul>${people.map((a) => `<li><a href="/candidates/${slug}/${pos}/${slugify(a.name)}">${esc(a.name)}</a> — ${esc(a.party)}. ${esc(a.bio || a.note || "")}</li>`).join("")}</ul>` : "<p>No aspirants have been listed for this seat yet.</p>"}<p><a href="/counties/${slug}">${esc(county)} County 2027</a></p>`,
  };
}

function candidatePage(rawCounty: string, pos: string, name: string): Result {
  const county = findCounty(rawCounty);
  const label = POSITION_LABEL[pos as Position];
  const person = county && label ? (aspirantsFor(county)[pos as Position] || []).find((a) => looseKey(a.name) === looseKey(name)) : null;
  if (!county || !person) return null;
  const canonical = `/candidates/${slugify(county)}/${pos}/${slugify(person.name)}`;
  if (`/candidates/${rawCounty}/${pos}/${name}` !== canonical) return { redirect: canonical };
  const others = aspirantsFor(county)[pos as Position]!.filter((a) => a !== person);
  return {
    title: clip(`${person.name} — ${county} ${label} 2027`, 65),
    description: clip(`${person.name} (${person.party}), ${county} ${label} aspirant for Kenya's 2027 elections. ${person.bio || ""}`, 158),
    canonical,
    schema: [crumbs([`${county} County`, `/counties/${slugify(county)}`], [person.name, canonical])],
    body: `<h1>${esc(person.name)}</h1><p>${esc(`${county} ${label} aspirant 2027 · ${person.party}${person.incumbent ? " · Incumbent" : ""}`)}</p><p>${esc(person.bio || "")} ${esc(person.note || "")}</p>${list(`Other ${county} ${label} aspirants`, others.map((a) => link(`/candidates/${slugify(county)}/${pos}/${slugify(a.name)}`, a.name, a.party)))}`,
  };
}

// ---------- Search and category pages ----------

async function searchPage(category: string, county: string, term: string): Promise<Result> {
  let name = "", id = "";
  if (category) {
    const cats = await rows("categories?select=id,name");
    const hit = cats.find((c) => looseKey(c.name) === looseKey(category));
    if (!hit) return null;
    ({ name, id } = hit);
  }
  const place = county ? findCounty(county) : null;
  // Towns and misspellings are not counties; send them to the parent list.
  if (county && !place) return { redirect: name ? `/search?category=${q(name)}` : "/search" };
  const params = [name && `category=${q(name)}`, place && `county=${q(place)}`].filter(Boolean).join("&");
  const canonical = `/search${params ? `?${params}` : ""}`;
  if (term) return { title: clip(`"${term}" ads in Kenya`, 65), description: "Search results on KenyaAdvert.", canonical, index: false, body: `<h1>Search results</h1><p><a href="/search">Browse all ads</a></p>` };
  const ads = await rows(`${LIVE_ADS}${id ? `&category_id=eq.${id}` : ""}${place ? `&county=eq.${q(place)}` : ""}&select=${AD_CARD}&order=created_at.desc&limit=1000`);
  const items = adItems(ads, 60);
  const what = name || "Classified ads";
  const where = place ? `in ${place}` : "in Kenya";
  const cats = !name ? await rows("categories?select=name&order=name") : [];
  const counties = [...new Set(ads.map((a) => a.county).filter((c) => c && findCounty(c)))].sort();
  return {
    title: clip(`${what} ${where} — Prices & Sellers`, 65),
    description: clip(`Browse ${what.toLowerCase()} ${where} on KenyaAdvert. ${ads.slice(0, 4).map((a) => a.title).join(", ")}.`, 158),
    canonical,
    index: items.length > 0,
    schema: [crumbs(["Browse ads", "/search"], ...(params ? [[`${what} ${where}`, canonical] as [string, string]] : []))],
    body: `<h1>${esc(`${what} ${where}`)}</h1>${items.length ? `<ul>${items.join("")}</ul>` : "<p>No ads here yet.</p>"}
${list("Categories", cats.map((c) => link(`/search?category=${q(c.name)}`, c.name)))}
${place ? "" : list("By county", counties.map((c) => link(`/search?${name ? `category=${q(name)}&` : ""}county=${q(c)}`, `${what} in ${c}`)))}`,
  };
}

async function servicePage(slug: string): Promise<Result> {
  const s = SERVICE_TOPICS.find((t) => t.slug === slug);
  if (!s) return null;
  const listings = await rows(`directory_profiles?is_published=eq.true&kind=in.(${s.kinds.join(",")})&select=slug,kind,name,county&limit=20`);
  return {
    title: clip(`${s.name} in Kenya — Prices & Contacts`, 65),
    description: clip(`${s.name} in Kenya. ${s.priceGuide}`, 158),
    canonical: `/services/${slug}`, image: s.image,
    schema: [
      { "@type": "Service", name: s.name, serviceType: s.group, areaServed: { "@type": "Country", name: "Kenya" }, description: clip(s.intro, 300) },
      crumbs(["Services", "/services"], [s.name, `/services/${slug}`]),
    ],
    body: `<h1>${esc(s.name)} in Kenya</h1><p>${esc(s.intro)}</p><h2>Prices</h2><p>${esc(s.priceGuide)}</p>${s.faqs.map((f) => `<h2>${esc(f.q)}</h2><p>${esc(f.a)}</p>`).join("")}${list("Providers", listings.map((l) => link(`/${DIRECTORY_PATHS[l.kind]}/${l.slug}`, l.name, l.county || "")))}`,
  };
}

// ---------- Fixed pages ----------

const HUBS: Record<string, { title: string; h1: string; description: string }> = {
  doctors: { title: "Doctors in Kenya — Find Specialists Near You", h1: "Doctors in Kenya", description: "Doctors, dentists and specialists in Kenya by county, with consultation fees and contacts where published." },
  developers: { title: "Web Developers & Software Engineers in Kenya", h1: "Developers in Kenya", description: "Hire web developers and software engineers in Kenya. Compare portfolios, skills and rates." },
  wellness: { title: "Massage, Spa & Wellness in Kenya", h1: "Massage, spa and wellness in Kenya", description: "Massage, spa and wellness providers across Kenya with prices, photos and direct contacts." },
  jobs: { title: "Jobs in Kenya — Latest Vacancies", h1: "Jobs in Kenya", description: "Latest job vacancies in Kenya. Browse roles by county and apply directly to employers." },
  hotels: { title: "Hotels & Lodges in Kenya — Book Direct", h1: "Hotels and lodges in Kenya", description: "Hotels, lodges and short stays in Kenya with prices and photos. Contact the property directly." },
  vehicles: { title: "Car Hire in Kenya — Self Drive & Chauffeur", h1: "Car hire in Kenya", description: "Car hire in Kenya: self-drive cars, chauffeur services and tour vans with daily rates." },
  tours: { title: "Safari Tours in Kenya — Packages & Prices", h1: "Safari tours in Kenya", description: "Safari tours and national park packages in Kenya with prices, dates and tour operators." },
  restaurants: { title: "Restaurants in Kenya — Menus & Prices", h1: "Restaurants in Kenya", description: "Restaurants in Kenya by county with menus, prices and contacts." },
  salons: { title: "Salons & Barbers in Kenya — Prices & Booking", h1: "Salons and barbers in Kenya", description: "Salons, barbers and braiding in Kenya with prices, photos and booking contacts." },
  schools: { title: "Schools & Colleges in Kenya — Fees & Admissions", h1: "Schools and colleges in Kenya", description: "Schools and colleges in Kenya with fees, courses and admission contacts." },
  gyms: { title: "Gyms & Personal Trainers in Kenya", h1: "Gyms and trainers in Kenya", description: "Gyms and personal trainers in Kenya with membership prices and contacts." },
  artisans: { title: "Plumbers, Electricians & Fundis in Kenya", h1: "Fundis in Kenya", description: "Plumbers, electricians and other fundis in Kenya. Compare and call directly." },
  "event-services": { title: "Event Services in Kenya — DJs, Tents & Photos", h1: "Event services in Kenya", description: "Photographers, DJs, tents, decor and other event services in Kenya." },
  events: { title: "Events in Kenya — Concerts, Business & Tickets", h1: "Events in Kenya", description: "Concerts, conferences, meetups and festivals in Kenya. See dates, venues and tickets." },
  blog: { title: "KenyaAdvert Blog — Buying & Selling Guides", h1: "Buying and selling guides", description: "Guides to buying safely, selling faster and advertising in Kenya." },
  "digital-store": { title: "Digital Store Kenya — eBooks, Templates & Courses", h1: "Digital store", description: "eBooks, templates, CVs and courses from Kenyan sellers. Pay by M-Pesa and download." },
  banners: { title: "Banner Ads in Kenya — Business & Event Campaigns", h1: "Banner campaigns", description: "Banner campaigns from Kenyan businesses, events and organisations." },
  politics: { title: "Kenya Politics 2027 — Campaigns & Parties", h1: "Kenya politics 2027", description: "Campaign adverts, parties and aspirants for Kenya's 2027 general election." },
  politicians: { title: "Kenya 2027 Aspirants & Politicians Directory", h1: "Kenya politicians and 2027 aspirants", description: "Profiles of Kenyan governors, senators, MPs, woman representatives, MCAs and 2027 aspirants by county." },
  services: { title: "Services in Kenya — Prices & Contacts", h1: "Services in Kenya", description: "Compare services in Kenya: massage, car hire, safaris, plumbers, salons, gyms, doctors and more." },
  advertise: { title: "Advertise in Kenya — Banner & Featured Ads", h1: "Advertise on KenyaAdvert", description: "Promote a business, event or campaign in Kenya with banner placements and featured listings. Pay by M-Pesa." },
  about: { title: "About KenyaAdvert", h1: "About KenyaAdvert", description: "KenyaAdvert is a classifieds marketplace for buying, selling and advertising across Kenya's 47 counties." },
  faqs: { title: "KenyaAdvert FAQs — Posting, Payments & Safety", h1: "Frequently asked questions", description: "Answers about posting ads, paying for boosts, contacting sellers and staying safe on KenyaAdvert." },
  terms: { title: "Terms of Service — KenyaAdvert", h1: "Terms of service", description: "The terms for buying, selling and advertising on KenyaAdvert." },
  privacy: { title: "Privacy Policy — KenyaAdvert", h1: "Privacy policy", description: "How KenyaAdvert collects, uses and protects personal information." },
  "safety-tips": { title: "Safety Tips for Buying & Selling in Kenya", h1: "Safety tips", description: "How to avoid scams, meet safely and check items before you pay when buying or selling in Kenya." },
};

/** Real pages that are useful to people but not to search results. */
const PRIVATE = new Set(["login", "register", "reset-password", "post-ad", "post", "my-ads", "my-listings", "credits", "favourites", "messages", "chats", "alerts", "notifications", "subscriptions", "admin", "settings", "my-campaigns", "my-events", "market"]);

/** Old addresses the app already forwards. */
const MOVED: Record<string, string> = {
  sell: "/post", parties: "/politics", "elections-2027": "/politicians", "business-profiles": "/business-profile", dashboard: "/my-ads", account: "/settings", "login-page": "/login",
  "governors-2027": "/politicians?position=Governor", "senators-2027": "/politicians?position=Senator", "women-reps-2027": "/politicians?position=Women%20Rep", "mps-2027": "/politicians?position=MP", "mca-2027": "/politicians?position=MCA",
};

const directoryKind = (path: string) => Object.keys(DIRECTORY_PATHS).find((k) => DIRECTORY_PATHS[k] === path);

async function hubPage(slug: string): Promise<Result> {
  const hub = HUBS[slug];
  const kind = directoryKind(slug);
  let items: string[] = [];
  let extra = "";
  let index = true;
  if (kind) {
    items = (await rows(`directory_profiles?is_published=eq.true&kind=eq.${kind}&select=slug,name,county&order=created_at.desc&limit=100`)).map((p) => link(`/${slug}/${p.slug}`, p.name, p.county || ""));
    index = items.length > 0;
  } else if (slug === "events") items = (await rows("events?is_published=eq.true&is_hidden_by_report=eq.false&select=slug,title,location&order=start_at.desc&limit=100")).map((e) => link(`/events/${e.slug}`, e.title, e.location || ""));
  else if (slug === "blog") items = (await rows("blog_posts?is_published=eq.true&select=slug,title&order=created_at.desc&limit=100")).map((p) => link(`/blog/${p.slug}`, p.title));
  else if (slug === "digital-store") items = (await rows("digital_products?is_published=eq.true&select=slug,title,price&limit=100")).map((p) => link(`/digital-store/${p.slug}`, p.title, ksh(p.price)));
  else if (slug === "banners") {
    items = (await rows("banner_campaigns?status=eq.active&is_hidden_by_report=eq.false&category=neq.politician&select=id,slug,business_name&limit=100")).map((b) => link(`/banners/${b.slug || b.id}`, b.business_name));
    index = items.length > 0;
  } else if (slug === "services") items = SERVICE_TOPICS.map((s) => link(`/services/${s.slug}`, s.name));
  else if (slug === "politics" || slug === "politicians") {
    items = COUNTIES.map((c) => link(`/counties/${slugify(c)}`, `${c} County`));
    if (slug === "politicians") extra = list("Profiles", politicians().map((p) => link(`/politicians/${p.slug}`, p.name, p.position || "")));
  } else {
    const [page] = await rows(`site_pages?slug=eq.${q(slug)}&select=content&limit=1`);
    extra = paragraphs(page?.content);
  }
  return {
    title: hub.title, description: hub.description, canonical: `/${slug}`, index,
    schema: [crumbs([hub.h1, `/${slug}`])],
    body: `<h1>${esc(hub.h1)}</h1><p>${esc(hub.description)}</p>${items.length ? `<ul>${items.join("")}</ul>` : ""}${extra}`,
  };
}

async function homePage(): Promise<Result> {
  const [ads, cats, posts, events] = await Promise.all([
    rows(`${LIVE_ADS}&select=${AD_CARD}&order=created_at.desc&limit=150`),
    rows("categories?select=name&order=name"),
    rows("blog_posts?is_published=eq.true&select=slug,title&order=created_at.desc&limit=6"),
    rows("events?is_published=eq.true&is_hidden_by_report=eq.false&select=slug,title,location&order=start_at.desc&limit=6"),
  ]);
  return {
    title: "KenyaAdvert: Free Classifieds in Kenya | Buy & Sell",
    description: "Post free ads in Kenya. Buy and sell cars, phones, property, jobs, electronics and services across all 47 counties on KenyaAdvert.",
    canonical: "/",
    body: `<h1>Buy, sell and advertise in Kenya</h1><p>Free classified ads for cars, phones, property, jobs and services across all 47 counties.</p>
${list("Categories", cats.map((c) => link(`/search?category=${q(c.name)}`, c.name)))}
${list("Latest ads", adItems(ads, 40))}
${list("Services", SERVICE_TOPICS.map((s) => link(`/services/${s.slug}`, s.name)))}
${list("Events", events.map((e) => link(`/events/${e.slug}`, e.title, e.location || "")))}
${list("Guides", posts.map((p) => link(`/blog/${p.slug}`, p.title)))}`,
  };
}

// ---------- Routing ----------

export async function resolve(path: string, query: URLSearchParams): Promise<Result> {
  let parts: string[];
  try {
    parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
  const [a, b, c, d] = parts;
  const n = parts.length;
  if (n === 0 || (n === 1 && a === "index.html")) return homePage();
  if (n === 1 && MOVED[a]) return { redirect: MOVED[a] };

  if (a === "share" && n === 3) {
    const to: Record<string, string> = { ad: "/ads/", blog: "/blog/", event: "/events/", banner: "/banners/", page: "/" };
    return to[b] ? { redirect: `${to[b]}${q(c)}` } : null;
  }
  if (a === "search" && n === 1) return searchPage(query.get("category") || "", query.get("county") || "", query.get("q") || query.get("badge") || "");
  if (a === "category" && (n === 2 || n === 3)) return searchPage(b, c || "", "");
  if (a === "county" && n === 2) return searchPage("", b, "");

  if (n === 2 && b === "new" && (HUBS[a] || a === "politics")) return simple(path, "Create a listing — KenyaAdvert");
  if (n === 2) {
    if (a === "ads") return adPage(b);
    if (a === "blog") return blogPage(b);
    if (a === "events") return b === "create" ? { redirect: "/events/new" } : eventPage(b);
    if (a === "banners" || a === "politics") return b === "create" ? { redirect: "/banners/new" } : bannerPage(b);
    if (a === "digital-store") return digitalPage(b);
    if (a === "politicians") return politicianPage(b);
    if (a === "counties") return countyPage(b);
    if (a === "services") return servicePage(b);
    if (a === "market") return simple(path, "Seller profile — KenyaAdvert");
    const kind = directoryKind(a);
    if (kind) return listingPage(kind, b);
  }
  if (a === "seats" && n === 3) return seatPage(b, c);
  if (a === "candidates" && n === 4) return candidatePage(b, c, d);

  if (n === 1 && a === "business-profile") {
    const id = query.get("id") || "";
    if (!/^[0-9a-f-]{36}$/i.test(id)) return id ? null : simple(path, "Business profile — KenyaAdvert");
    const [p] = await rows(`business_profiles?or=(id.eq.${id},user_id.eq.${id})&select=business_name,description,location,logo_url&limit=1`);
    if (!p) return null;
    return { title: clip(p.business_name, 65), description: clip(`${p.business_name}${p.location ? `, ${p.location}` : ""}. ${p.description || ""}`, 158), canonical: `/business-profile?id=${id}`, image: p.logo_url, body: `<h1>${esc(p.business_name)}</h1><p>${esc(p.location)}</p>${paragraphs(p.description)}` };
  }
  if (n === 1 && HUBS[a]) return hubPage(a);
  if (n === 1 && PRIVATE.has(a)) return simple(path, "KenyaAdvert");
  return null;
}

const simple = (path: string, title: string): Page => ({
  title, description: "KenyaAdvert, classifieds and advertising in Kenya.", canonical: path, index: false, body: `<h1>${esc(title)}</h1><p><a href="/">Home</a></p>`,
});

// ---------- HTML ----------

const NAV = `<nav><a href="/">KenyaAdvert</a> ${["search", "services", "jobs", "hotels", "tours", "restaurants", "salons", "wellness", "events", "politics", "politicians", "digital-store", "blog", "advertise"].map((h) => `<a href="/${h}">${esc(h === "search" ? "Browse ads" : HUBS[h].h1)}</a>`).join(" ")}</nav>`;
const FOOTER = `<footer>${["about", "faqs", "safety-tips", "terms", "privacy"].map((h) => `<a href="/${h}">${esc(HUBS[h].h1)}</a>`).join(" ")}</footer>`;

/** Puts one page's details into the app's own index.html. */
export function fill(shell: string, page: Page): string {
  const robots = page.index === false ? NOINDEX : INDEX;
  const canonical = `${SITE}${page.canonical}`;
  const image = !page.image ? `${SITE}/og-image.png` : /^https?:/.test(page.image) ? page.image : `${SITE}${page.image.startsWith("/") ? "" : "/"}${page.image}`;
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");
  const head = `<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="${page.type || "website"}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:site_name" content="Kenya Adverts">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(page.title)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${esc(image)}">
${page.schema?.length ? `<script type="application/ld+json" data-jsonld="seohead">${json({ "@context": "https://schema.org", "@graph": page.schema })}</script>` : ""}
<script>window.__PAGE_SEO__=${json({ title: page.title, description: page.description, canonical, robots })};window.__PAGE_SEO__.path=location.pathname+location.search;</script>
`;
  const body = `${NAV}<main>${page.body}</main>${FOOTER}`;
  return shell
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+(?:name|property)="(?:description|robots|googlebot|bingbot|og:[^"]+|twitter:[^"]+)"[^>]*>\s*/gi, "")
    .replace(/<script>\(function\(\)\{try\{var p=location\.pathname[\s\S]*?<\/script>/, "")
    .replace(/<\/head>/i, () => `${head}</head>`)
    .replace(/<div id="root">\s*<\/div>/i, () => `<div id="root">${body}</div>`);
}

const BARE = `<!doctype html><html lang="en-KE"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div></body></html>`;
let shellCache = "";
async function shell(host: string): Promise<string> {
  if (shellCache) return shellCache;
  const origins = /(^|\.)(kenyaadverts\.com|vercel\.app)$/.test(host) ? [`https://${host}`, SITE] : [SITE];
  for (const origin of origins) {
    try {
      const res = await fetch(`${origin}/index.html`, { headers: { "user-agent": "kenyaadverts-shell" }, signal: AbortSignal.timeout(4000) });
      const html = res.ok ? await res.text() : "";
      if (/<div id="root">\s*<\/div>/i.test(html)) return (shellCache = html);
    } catch { /* try the next origin */ }
  }
  return BARE; // Content still reaches the crawler; just without the app's scripts.
}

export default async function handler(req: any, res: any) {
  const url = new URL(req.url, SITE);
  const query = url.searchParams;
  let path = query.get("__path") || "/";
  query.delete("__path");
  if (path.length > 1) path = path.replace(/\/+$/, "") || "/";
  res.setHeader("Content-Type", "text/html; charset=utf-8");

  let page: Result;
  try {
    page = await resolve(path, query);
  } catch (e: any) {
    console.error("render failed:", path, e?.message);
    res.setHeader("Retry-After", "600");
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).send("<!doctype html><title>Temporarily unavailable</title><p>Please try again shortly.</p>");
  }

  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400");
  if (page && "redirect" in page) {
    res.setHeader("Location", `${SITE}${page.redirect}`);
    return res.status(301).send("");
  }
  const html = await shell(String(req.headers?.host || ""));
  if (!page) {
    const missing: Page = {
      title: "Page not found — KenyaAdvert", description: "This page is no longer available.", canonical: path, index: false,
      body: `<h1>This page is no longer available</h1><p>The ad or page may have been removed.</p><p><a href="/search">Browse current ads</a></p>`,
    };
    return res.status(404).send(fill(html, missing));
  }
  return res.status(200).send(fill(html, page as Page));
}
