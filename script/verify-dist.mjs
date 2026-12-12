/**
 * Post-build verification of dist/public (run after `npm run build`).
 * Asserts the shipped artifact, not the source: prerendered titles/H1/FAQ,
 * sitemap = canonical routes, redirects, ad-frames, schema parses, and no
 * dead-AdSense or false-claim strings anywhere in the output.
 */
import fs from "fs";
import path from "path";

const DIST = path.resolve("dist/public");
let passed = 0;
let failed = 0;
const assert = (cond, name) => {
  if (cond) { console.log("  ✓ " + name); passed++; }
  else { console.error("  ✗ FAIL: " + name); failed++; }
};
const read = (p) => fs.readFileSync(path.join(DIST, p), "utf-8");

if (!fs.existsSync(DIST)) {
  console.error("dist/public missing — run npm run build first");
  process.exit(1);
}

const ROUTES = [
  "/", "/gps-finder", "/exif-viewer", "/remove-gps-from-photo",
  "/coordinate-converter", "/batch-geotag-photos", "/what-is-geotagging",
  "/blog", "/blog/best-free-photo-geotagging-tools",
  "/blog/how-to-add-gps-to-iphone-photos",
  "/blog/how-to-fix-wrong-gps-location-on-photos",
  "/blog/how-to-geotag-photos-android",
  "/blog/how-to-geotag-photos-for-google-business-profile",
  "/blog/how-to-geotag-photos-for-real-estate",
  "/blog/how-to-remove-gps-data-from-photos",
  "/blog/what-is-exif-gps-metadata",
  "/privacy", "/terms", "/cookies", "/disclaimer", "/about", "/contact",
  "/shutter-count-checker", "/metadata-remover", "/exif-remover",
  "/remove-metadata-from-video", "/geotagged-photos-sample",
  "/pdf-metadata-remover", "/add-timestamp-to-photo",
  "/blog/how-to-add-location-to-a-photo", "/blog/best-geotagging-apps",
];
const seoFile = (r) =>
  r === "/" ? "index.html" : `seo-routes/${r.slice(1).replaceAll("/", "-")}.html`;

console.log("\n🧪 Verifying dist/public...\n");

// Sitemap == routes, exactly
const sitemap = read("sitemap.xml");
const locs = [...sitemap.matchAll(/<loc>https:\/\/freegeotagger\.com(.*?)<\/loc>/g)].map((m) => m[1] || "/");
assert(locs.length === ROUTES.length, `sitemap has ${ROUTES.length} URLs (got ${locs.length})`);
assert(ROUTES.every((r) => locs.includes(r)), "sitemap URL set == canonical routes");
assert(!sitemap.includes("ad-frames") && !sitemap.includes("how-to-bulk"), "no ad-frame/merged URLs in sitemap");

// Every route prerendered with title, meta description, canonical, one H1
for (const route of ROUTES) {
  const file = seoFile(route);
  if (!fs.existsSync(path.join(DIST, file))) { assert(false, `${route}: ${file} exists`); continue; }
  const html = read(file);
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
  const desc = html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? "";
  assert(title.length >= 30, `${route}: title present (${title.length} chars)`);
  assert(desc.length >= 100, `${route}: meta description present (${desc.length} chars)`);
  assert(html.includes(`rel="canonical" href="https://freegeotagger.com${route === "/" ? "/" : route}"`),
    `${route}: self canonical`);
  const h1s = [...html.matchAll(/<h1[\s>]/g)].length;
  assert(h1s >= 1, `${route}: H1 in prerendered HTML (${h1s})`);
  assert(!html.includes('name="robots" content="noindex"'), `${route}: indexable`);
}

// Key landing content in raw HTML (no JS needed)
const pillar = read(seoFile("/what-is-geotagging"));
assert(pillar.includes("What Is Geotagging?"), "pillar H1 prerendered");
assert(pillar.includes("How geotagging works"), "pillar H2 prerendered");
const remove = read(seoFile("/remove-gps-from-photo"));
assert(remove.includes("What gets removed and what stays"), "remove H2 prerendered");
assert(remove.includes("one photo at a time"), "remove honest limit prerendered");
const batch = read(seoFile("/batch-geotag-photos"));
assert(batch.includes("How to geotag multiple photos at once"), "batch H2 prerendered");
assert(batch.includes("CSV"), "batch CSV content prerendered");
const home = read("index.html");
assert(home.includes("More free photo location tools"), "homepage More Tools block prerendered");
assert(home.includes('href="/remove-gps-from-photo"'), "homepage exact-intent remove link prerendered");
for (const href of ["/shutter-count-checker", "/metadata-remover", "/exif-remover"]) {
  assert(home.includes(`href="${href}"`), `homepage links ${href} prerendered`);
}
const shutter = read(seoFile("/shutter-count-checker"));
assert(shutter.includes("Camera Shutter Count Checker"), "shutter H1 prerendered");
assert(shutter.includes("Canon does not write"), "shutter honest Canon copy prerendered");
const gpsFinder = read(seoFile("/gps-finder"));
assert(gpsFinder.includes("Identify the Location from a Photo"), "gps-finder identify-location section prerendered");
const sample = read(seoFile("/geotagged-photos-sample"));
assert(sample.includes("40.7128") && sample.includes("geotagged-photos-sample.zip"), "sample page coordinates + ZIP prerendered");
for (const f of ["samples/geotagged-photos-sample.zip", "samples/sample-geotagged-photo-new-york.jpg"]) {
  assert(fs.existsSync(path.join(DIST, f)), `${f} shipped`);
}
assert(!read(seoFile("/blog/best-geotagging-apps")).includes("<Adsterra"), "no literal ad component tags in prerender");

// Schema parses
let schemaOk = true;
for (const route of ROUTES) {
  const html = read(seoFile(route));
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(m[1]); } catch { schemaOk = false; console.error(`  bad JSON-LD on ${route}`); }
  }
}
assert(schemaOk, "all JSON-LD blocks parse");

// .htaccess: redirects before rewrites, CSP, pillar rewrite, no bulk rewrite
const ht = read(".htaccess");
for (const legacy of ["remove-gps", "gps-photo-finder", "blog/how-to-bulk-geotag-photos", "identify-location-from-photo"]) {
  assert(ht.includes(`RewriteRule ^${legacy}/?$`), `301 for /${legacy}`);
}
assert(ht.indexOf("remove-gps/?$") < ht.indexOf("seo-routes/remove-gps-from-photo.html"),
  "redirects come before SEO rewrites");
assert(ht.includes("seo-routes/what-is-geotagging.html"), "pillar rewrite present");
for (const route of ["shutter-count-checker", "metadata-remover", "exif-remover", "remove-metadata-from-video", "geotagged-photos-sample", "pdf-metadata-remover", "add-timestamp-to-photo", "blog-how-to-add-location-to-a-photo", "blog-best-geotagging-apps"]) {
  assert(ht.includes(`seo-routes/${route}.html`), `${route} rewrite present`);
}
assert(!ht.includes("seo-routes/blog-how-to-bulk-geotag-photos.html"), "bulk guide rewrite gone");
assert(ht.includes("script-src 'self' 'unsafe-inline' 'unsafe-eval' https:"), "CSP allows Adsterra hosts");

// Ad frames shipped + noindex
for (const f of ["300x250.html", "728x90.html"]) {
  const html = read(`ad-frames/${f}`);
  assert(html.includes('content="noindex"'), `ad-frames/${f} noindex`);
}

// Forbidden strings anywhere in dist text output
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const textFiles = walk(DIST).filter((f) => /\.(html|txt|xml|js)$/.test(f));
const forbidden = [/adsbygoogle/i, /pagead2/i, /ca-pub-/i, /no tracking/i, /no limits/i,
  /no file limits/i, /100% private/i, /google-adsense-account/i];
for (const re of forbidden) {
  const hits = textFiles.filter((f) => re.test(fs.readFileSync(f, "utf-8")));
  assert(hits.length === 0, `dist free of ${re} (${hits.length} hits)`);
}
assert(!/social|popunder/i.test(read("index.html")), "no Social Bar/popunder in dist index.html");

console.log(`\nverify-dist: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
