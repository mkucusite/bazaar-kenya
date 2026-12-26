// Runs the built site with the same crawler rules as production.
// Usage: npm run build && node scripts/serve-like-vercel.mjs [port]
import { build } from "esbuild";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const port = Number(process.argv[2] || 5199);
// Crawler pages wrap the app that was just built, not the one that is live.
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) =>
  String(url).endsWith("/index.html") ? new Response(await readFile("dist/index.html")) : realFetch(url, init);
const load = async (name) => {
  const outfile = join(tmpdir(), `kenyaadverts-${name}-${process.pid}.mjs`);
  await build({ entryPoints: [`api/${name}.ts`], outfile, bundle: true, platform: "node", format: "esm", logLevel: "error" });
  return (await import(pathToFileURL(outfile))).default;
};
const [render, sitemap] = await Promise.all([load("render"), load("sitemap")]);
const middleware = await readFile("middleware.ts", "utf8");
const bots = new RegExp(/BOT_REGEX =\s*\/([\s\S]*?)\/i;/.exec(middleware)[1], "i");
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".txt": "text/plain", ".xsl": "text/xsl", ".webmanifest": "application/manifest+json" };

createServer(async (req, raw) => {
  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const res = Object.assign(raw, {
    status(code) { raw.statusCode = code; return raw; },
    send(body) { raw.end(body); return raw; },
  });
  const map = /^\/sitemap(?:-([a-z0-9-]+))?\.xml$/.exec(url.pathname);
  if (map) return sitemap({ query: { type: map[1] || "index" } }, res);
  const file = join("dist", normalize(decodeURI(url.pathname)));
  if (extname(file) && (await stat(file).catch(() => null))?.isFile()) {
    res.setHeader("Content-Type", types[extname(file)] || "application/octet-stream");
    return res.end(await readFile(file));
  }
  if (bots.test(req.headers["user-agent"] || "")) {
    const inner = new URL("/api/render", url);
    inner.search = url.search;
    inner.searchParams.set("__path", url.pathname);
    return render({ url: inner.pathname + inner.search, headers: req.headers }, res);
  }
  res.setHeader("Content-Type", types[".html"]);
  res.end(await readFile("dist/index.html"));
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));
