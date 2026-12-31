import { existsSync } from "node:fs";

const origin = "https://jonghoon.blog";
const response = await fetch(origin + "/sitemap-0.xml", { signal: AbortSignal.timeout(15000) });
if (!response.ok) throw Error("Cannot verify production sitemap: " + response.status);
const xml = await response.text();
const routes = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), m => new URL(m[1]))
  .filter(url => url.origin === origin && /^\/(posts\/|routine\/)/.test(url.pathname))
  .map(url => url.pathname);
if (!routes.some(path => path.startsWith("/posts/"))) throw Error("No production posts found");
const missing = routes.filter(path => !existsSync("dist" + path.replace(/\/?$/, "/index.html")));
if (missing.length) throw Error("Deployment blocked. Missing " + missing.length + " live routes including " + missing.slice(0, 4).join(", "));
