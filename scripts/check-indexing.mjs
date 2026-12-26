// Visits every sitemap address as Googlebot and reports anything Google would reject.
// Usage: node scripts/check-indexing.mjs [base address]
const base = (process.argv[2] || "http://127.0.0.1:5199").replace(/\/$/, "");
const SITE = "https://www.kenyaadverts.com";
const UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const get = (path) => fetch(base + path, { headers: { "user-agent": UA }, redirect: "manual", signal: AbortSignal.timeout(30000) });
const decode = (s) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const locs = async (path) => {
  const r = await get(path);
  if (r.status !== 200) throw new Error(`${path} answered ${r.status}`);
  return [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]).replace(SITE, "") || "/");
};
const maps = await locs("/sitemap.xml");
const lists = await Promise.all(maps.map(async (m) => [m, await locs(m)]));
for (const [m, l] of lists) console.log(`${String(l.length).padStart(5)}  ${m}`);
const urls = lists.flatMap(([, l]) => l);
const problems = [], titles = new Map(), times = [], sources = new Set(urls), linked = new Set();
if (sources.size !== urls.length) problems.push(`${urls.length - sources.size} addresses listed twice`);
const queue = [...sources];
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let path; (path = queue.shift()); ) {
    const start = Date.now();
    try {
      const r = await get(path);
      const html = await r.text();
      times.push(Date.now() - start);
      const pick = (re) => decode(re.exec(html)?.[1] || "");
      const canonical = pick(/<link rel="canonical" href="([^"]*)"/), title = pick(/<title>([^<]*)</), robots = pick(/<meta name="robots" content="([^"]*)"/);
      if (r.status !== 200) problems.push(`${r.status} ${path}`);
      else if (canonical !== SITE + path) problems.push(`canonical ${canonical} on ${path}`);
      else if (/noindex/.test(robots)) problems.push(`noindex ${path}`);
      else if (!/<h1>/.test(html)) problems.push(`no heading ${path}`);
      titles.set(title, [...(titles.get(title) || []), path]);
      for (const m of html.matchAll(/<a href="(\/[^"]*)"/g)) linked.add(decode(m[1]));
    } catch (e) { problems.push(`${e.message} ${path}`); }
  }
}));
const orphans = [...sources].filter((u) => !linked.has(u));
const repeated = [...titles].filter(([, l]) => l.length > 1);
times.sort((a, b) => a - b);
console.log(`\nchecked ${sources.size} pages, median ${times[times.length >> 1]} ms, slowest ${times.at(-1)} ms`);
console.log(`shared titles: ${repeated.length}${repeated.slice(0, 5).map(([t, l]) => `\n  "${t}" x${l.length} ${l.slice(0, 2).join(" ")}`).join("")}`);
console.log(`not linked from any page: ${orphans.length}${orphans.slice(0, 5).map((o) => `\n  ${o}`).join("")}`);
console.log(`problems: ${problems.length}${problems.slice(0, 25).map((p) => `\n  ${p}`).join("")}`);
process.exitCode = problems.length ? 1 : 0;
