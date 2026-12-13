/**
 * Adsterra serving verification (Dec 2026 audit fix).
 *
 * The old suite asserted a dead AdSense system. This one asserts the serving
 * model that replaced it: same-origin ad-frames, CSP that allows Adsterra
 * hosts, no Social Bar, popunder only on blog articles once/24h, EEA/UK
 * no consent banner/gating, zero AdSense remnants, and no ads inside tool components.
 */
import fs from "fs";
import path from "path";

let passed = 0;
let failed = 0;
function assert(condition: boolean, testName: string) {
  if (condition) {
    console.log("  ✓ " + testName);
    passed++;
  } else {
    console.error("  ✗ FAIL: " + testName);
    failed++;
  }
}
const read = (p: string) => fs.readFileSync(path.resolve(process.cwd(), p), "utf-8");

console.log("\n🧪 Running Adsterra Serving Verification Suite...\n");

// Group 1: ad-frames exist, noindex, exact sizes
console.log("Group 1: Same-origin ad frames");
for (const [file, w, h] of [["300x250.html", 300, 250], ["728x90.html", 728, 90]] as const) {
  const p = `client/public/ad-frames/${file}`;
  assert(fs.existsSync(path.resolve(p)), `${p} exists`);
  const html = read(p);
  assert(html.includes('name="robots" content="noindex"'), `${file} is noindex`);
  assert(html.includes(`'height':${h}`) && html.includes(`'width':${w}`), `${file} declares exact ${w}x${h}`);
  assert(html.includes("atOptions"), `${file} carries Adsterra atOptions`);
}
assert(!read("client/public/sitemap.xml").includes("ad-frames"), "ad-frames kept out of sitemap");
assert(!read("client/public/robots.txt").includes("ad-frames"), "robots.txt does not block ad-frames");

// Group 2: CSP + headers
console.log("\nGroup 2: CSP allows Adsterra serving");
const ht = read("client/public/.htaccess");
assert(ht.includes("script-src 'self' 'unsafe-inline' 'unsafe-eval' https:"), "CSP script-src allows https:");
assert(ht.includes("frame-src 'self' https:"), "CSP frame-src allows https:");
assert(ht.includes("connect-src 'self' https:"), "CSP connect-src allows https:");
assert(ht.includes("img-src 'self' data: blob: https:"), "CSP img-src allows https:");
assert(ht.includes('Referrer-Policy "strict-origin-when-cross-origin"'), "Referrer-Policy strict-origin-when-cross-origin");
assert(!ht.includes("googlesyndication"), "CSP no longer references AdSense hosts");

// Group 3: component guardrails
console.log("\nGroup 3: Component guardrails");
const ad = read("client/src/components/adsterra.tsx");
assert(ad.includes("/ad-frames/"), "banners load same-origin ad-frames");
assert(!/srcDoc=/.test(ad), "no srcDoc banner iframes");
assert(ad.includes("key={pathname}"), "fresh frame per route (key=pathname)");
assert(ad.includes('matchMedia("(min-width: 768px)")'), "728x90 desktop-only");
assert(ad.includes("8000"), "empty slots collapse after 8s");
assert(ad.includes('fill === "filled"'), "Advertisement label only when filled");
assert(ad.includes("insertBefore(script, container)"), "native script inserted with container present");
assert(ad.includes('pathname.startsWith("/blog/")'), "popunder blog-articles only");
assert(ad.includes("24 * 60 * 60 * 1000"), "popunder max once per 24h");
assert(!fs.existsSync(path.resolve("client/src/components/cookie-consent.tsx")), "no cookie consent banner component");
assert(!read("client/index.html").includes("gtag('consent'"), "no Consent Mode defaults in index.html — GA loads directly");
assert(read("client/src/lib/consent.ts").includes("return true"), "adsAllowed() always true (no consent gate)");
const indexHtml = read("client/index.html");
assert(!/social|popunder/i.test(indexHtml), "no Social Bar/popunder tags in index.html");

// Group 4: zero AdSense remnants + ads.txt
console.log("\nGroup 4: No AdSense remnants");
const walk = (d: string): string[] =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)],
  );
const offenders = walk(path.resolve("client"))
  .filter((f) => /\.(tsx?|html|txt)$/.test(f))
  .filter((f) => /adsbygoogle|pagead2|ca-pub-/.test(fs.readFileSync(f, "utf-8")));
assert(offenders.length === 0, `zero adsbygoogle/pagead2/ca-pub in client (${offenders.length} offenders)`);
assert(!fs.existsSync(path.resolve("client/src/components/ad-slot.tsx")), "dead ad-slot component deleted");
assert(!fs.existsSync(path.resolve("client/src/lib/ads-config.ts")), "dead ads-config deleted");
assert(!read("client/public/ads.txt").includes("google.com"), "ads.txt does not declare Google");

// Group 5: placements + tool safe zones
console.log("\nGroup 5: Placements and safe zones");
for (const page of ["home", "exif-viewer", "gps-finder", "remove-gps-from-photo", "coordinate-converter", "batch-geotag-photos"]) {
  const c = read(`client/src/pages/${page}.tsx`);
  assert(c.includes("<AdsterraLeaderboard />") && c.includes("<AdsterraNative />"), `${page}: leaderboard + native`);
  assert(c.indexOf("<MoreTools") < c.indexOf("<AdsterraLeaderboard />"), `${page}: MoreTools links before ads`);
}
const toolDir = path.resolve("client/src/components/tool");
const violations = fs.readdirSync(toolDir).filter((f) =>
  /Adsterra|adsbygoogle/.test(fs.readFileSync(path.join(toolDir, f), "utf-8")),
);
assert(violations.length === 0, "zero ad units inside core tool components");

console.log("\n========================================");
console.log(`Adsterra Serving Results: ${passed} passed, ${failed} failed`);
console.log("========================================\n");
if (failed > 0) process.exit(1);
