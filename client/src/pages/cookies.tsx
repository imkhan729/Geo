import { useEffect } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { updatePageSEO, injectPageSchema, SEO_CONFIG } from "@/lib/seo";

/** Keep in sync with the "Last updated" line rendered below. */
const LAST_UPDATED = "December 9, 2026";

export default function Cookies() {
  useEffect(() => {
    updatePageSEO(SEO_CONFIG.cookies);

    injectPageSchema('cookies-webpage', {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": SEO_CONFIG.cookies.title,
      "url": "https://freegeotagger.com/cookies",
      "description": SEO_CONFIG.cookies.description,
      "inLanguage": "en-US",
      "dateModified": "2026-07-26",
      "isPartOf": { "@type": "WebSite", "name": "FreeGeoTagger", "url": "https://freegeotagger.com" },
      "publisher": {
        "@type": "Organization",
        "name": "FreeGeoTagger",
        "url": "https://freegeotagger.com",
        "logo": { "@type": "ImageObject", "url": "https://freegeotagger.com/favicon.png" }
      },
      "breadcrumb": {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://freegeotagger.com/" },
          { "@type": "ListItem", "position": 2, "name": "Cookie Policy", "item": "https://freegeotagger.com/cookies" }
        ]
      }
    });
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main id="main-content" tabIndex={-1} className="outline-none container mx-auto px-4 py-12 max-w-3xl">
        <nav className="flex items-center gap-2 text-xs text-muted-foreground mb-8" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
          <span>/</span>
          <span className="text-foreground">Cookie Policy</span>
        </nav>

        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-8" data-testid="link-back">
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>

        <h1 className="text-3xl font-bold mb-3" data-testid="text-title">Cookie Policy</h1>
        <p className="text-sm text-muted-foreground mb-10">Last updated: {LAST_UPDATED}</p>

        <article className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-display prose-headings:font-bold prose-a:text-primary">

          <h2>What this policy covers</h2>

          <p>
            This policy explains what cookies and similar browser storage FreeGeoTagger uses, what each one is for, who sets it, and how to remove or refuse it. It sits alongside our <Link href="/privacy">Privacy Policy</Link>, which covers data handling more broadly — including the important point that your photos are processed entirely in your browser and are never uploaded to us.
          </p>

          <h2>What cookies and local storage actually are</h2>

          <p>
            A cookie is a small text file a website asks your browser to keep, and which the browser sends back on later visits. Local storage is a related mechanism that keeps small values in your browser but, unlike a cookie, is never automatically transmitted with requests.
          </p>

          <p>
            This distinction matters here, because the only values <em>FreeGeoTagger itself</em> stores are in local storage, not cookies, and they never leave your device.
          </p>

          <h2>What FreeGeoTagger stores directly</h2>

          <p>
            One value, strictly functional, in local storage:
          </p>

          <ul>
            <li><strong>Your theme preference.</strong> Records whether you selected light or dark mode, so the site does not flip back every time you navigate.</li>
          </ul>

          <p>
            Neither contains a tracking identifier, neither is shared with anyone, and neither is used to profile you. They persist until you clear your browser's site data.
          </p>

          <h2>Third-party cookies</h2>

          <p>
            The cookies that are set by other companies fall into two groups.
          </p>

          <h3>Advertising cookies — Adsterra</h3>

          <p>
            Advertising is what keeps these tools free with no account and no daily cap (up to 20 MB per photo). Our ad partner is Adsterra, which may set cookies to select which ads to show, measure whether an ad was seen or clicked, and limit how often you see the same ad.
          </p>

          <h3>Analytics cookies — Google Analytics 4</h3>

          <p>
            We use Google Analytics to understand which pages and guides people actually find useful, and to spot pages that are broken or slow. It records page views, approximate region, device and browser type, and how visitors arrived. It never receives your photos or the coordinates you pin.
          </p>

          <h2>No cookie banner</h2>

          <p>
            FreeGeoTagger does not show a cookie consent banner. Google Analytics and Adsterra advertising load directly when you visit, and they may set the third-party cookies described above. The geotagging tool and the <Link href="/gps-finder">GPS Finder</Link> never depended on cookies in the first place, so blocking cookies in your browser does not break them.
          </p>

          <h2>Map services and what they receive</h2>

          <p>
            The interactive map loads its image tiles from OpenStreetMap, and address search is resolved by Nominatim. Drawing a map necessarily involves requesting the tiles for the area you are viewing, and searching necessarily involves sending your search text to be geocoded. These providers may set their own cookies and will see your IP address as part of any ordinary web request.
          </p>

          <p>
            Neither service receives your photo. Do avoid typing sensitive information into the address search box, since that text is sent to a third party to be resolved.
          </p>

          <h2>How to control or delete cookies</h2>

          <p>
            You have several independent levers, and you can use any combination of them:
          </p>

          <ul>
            <li><strong>Clear site data.</strong> Clearing cookies and site data for freegeotagger.com removes third-party cookies and your theme preference.</li>
            <li><strong>Browser settings.</strong> Chrome, Firefox, Safari and Edge all let you block or delete cookies generally, or block third-party cookies specifically. Look for Privacy and Security in your browser's settings.</li>
            <li><strong>Adsterra.</strong> See Adsterra's own privacy policy for how it uses cookies and how to opt out of personalised advertising.</li>
            <li><strong>Private browsing.</strong> An incognito or private window discards cookies and local storage when you close it.</li>
          </ul>

          <p>
            Blocking cookies entirely will not break the geotagging tools. It may mean your theme choice is not remembered, because the value that records that preference is itself the thing being cleared.
          </p>

          <h2>Do Not Track</h2>

          <p>
            There is still no agreed industry standard for how sites should respond to browser Do Not Track headers, so we do not rely on them. Use your browser's cookie controls if you want to block or delete cookies.
          </p>

          <h2>Changes to this policy</h2>

          <p>
            If we add, remove or change a cookie or a third-party service, we will update this page and revise the date above.
          </p>

          <h2>Contact</h2>

          <p>
            Questions about cookies on this site: <a href="mailto:contact@freegeotagger.com">contact@freegeotagger.com</a>. See also our <Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms of Service</Link>.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
