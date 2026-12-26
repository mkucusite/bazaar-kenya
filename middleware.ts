import { next, rewrite } from "@vercel/edge";

// When a crawler or link preview asks for a page, /api/render answers with the
// real title, canonical, content and status code (404 for pages that are gone).
// Visitors get the normal app. Do not bypass this: without it every address
// returns the homepage with "200 OK" and Google drops the whole site.
export const config = {
  matcher: [
    "/((?!api/|_next/|_static/|_vercel|favicon.ico|robots.txt|ads.txt|app-ads.txt|sitemap.*\\.xml|manifest.webmanifest|sw.js|registerSW.js|assets/|.*\\.(?:png|jpg|jpeg|webp|svg|ico|css|js|woff2?|txt)$).*)",
  ],
};

const BOT_REGEX =
  /googlebot|google-inspectiontool|googleother|bingbot|slurp|duckduckbot|baiduspider|yandex|applebot|facebookexternalhit|facebookcatalog|facebot|twitterbot|whatsapp|slackbot|telegrambot|discordbot|linkedinbot|pinterest|skypeuripreview|embedly|quora link preview|outbrain|vkshare|w3c_validator|validator|ahrefsbot|semrushbot|mj12bot|dotbot|rogerbot|seznambot|petalbot|bingpreview|chatgpt|gptbot|claudebot|anthropic|perplexity|bot|crawl|spider/i;

export default function middleware(request: Request) {
  const url = new URL(request.url);

  // 301 redirect: legacy .co.ke → canonical .com (preserve path + query)
  if (url.hostname.endsWith("kenyaadverts.co.ke")) {
    const target = `https://www.kenyaadverts.com${url.pathname}${url.search}`;
    return Response.redirect(target, 301);
  }

  const ua = request.headers.get("user-agent") || "";
  if (!BOT_REGEX.test(ua)) {
    return next();
  }

  const target = new URL("/api/render", url);
  target.search = url.search;
  target.searchParams.set("__path", url.pathname);
  return rewrite(target);
}
