import { useEffect } from "react";
import { Link } from "wouter";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { updatePageSEO, injectPageSchema, AUTHOR_SCHEMA, SEO_CONFIG } from "@/lib/seo";
import { KeyTakeaways, BlogFigure, BlogFaq, useBlogFaqSchema } from "@/components/blog-extras";
import { AdsterraRectangle, AdsterraNative } from "@/components/adsterra";
import { ProWaitlist } from "@/components/pro-waitlist";
import { Calendar, Clock, MapPin, ArrowRight } from "lucide-react";
import { trackArticleToToolClick } from "@/lib/analytics";
import { EclipseButton } from "@/components/ui/eclipse-button";
import { useLocation } from "wouter";

export default function BlogGbp() {
  useBlogFaqSchema("how-to-geotag-photos-for-google-business-profile");
  const [, navigate] = useLocation();

  useEffect(() => {
    updatePageSEO(SEO_CONFIG.blogGbp);

    injectPageSchema("blog-gbp-article", {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "Geotagging Photos for Google Business Profile",
      description:
        "What geotagging can and can't do for a Google Business Profile, plus a free bulk workflow for business photos. Honest guide, no ranking promises.",
      datePublished: "2026-04-01",
      dateModified: "2026-12-09",
      author: AUTHOR_SCHEMA,
      publisher: {
        "@type": "Organization",
        name: "FreeGeoTagger",
        url: "https://freegeotagger.com",
        logo: { "@type": "ImageObject", url: "https://freegeotagger.com/favicon.png" },
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": "https://freegeotagger.com/blog/how-to-geotag-photos-for-google-business-profile",
      },
      inLanguage: "en-US",
    });

    injectPageSchema("blog-gbp-breadcrumb", {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://freegeotagger.com/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: "https://freegeotagger.com/blog" },
        {
          "@type": "ListItem",
          position: 3,
          name: "Geotag Photos for Google Business Profile",
          item: "https://freegeotagger.com/blog/how-to-geotag-photos-for-google-business-profile",
        },
      ],
    });

}, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main id="main-content" tabIndex={-1} className="outline-none flex-1">
        <div className="container mx-auto px-4 max-w-3xl py-12 md:py-16">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-muted-foreground mb-8" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-foreground transition-colors">Blog</Link>
            <span>/</span>
            <span className="text-foreground">Google Business Profile</span>
          </nav>

          {/* Header */}
          <header className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-xs font-medium bg-blue-500/10 text-blue-700 dark:text-blue-400 px-2.5 py-1 rounded-full">Local SEO</span>
            </div>
            <h1 className="font-display font-bold text-3xl md:text-4xl leading-tight tracking-tight mb-4">
              Geotagging Photos for Google Business Profile
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed mb-5">
              Add GPS location to your business photos in bulk, in your browser. Here's what that does, and doesn't do, for your Google Business Profile. Updated December 9, 2026.
            </p>
            <div className="flex items-center gap-4 text-xs text-muted-foreground border-t border-b border-border py-3">
              <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> April 1, 2026</span>
              <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> 7 min read</span>
              <span>Updated December 9, 2026</span>
              <span className="text-muted-foreground/60">By Jimmy Dickinson</span>
            </div>
          </header>

          {/* Article */}
          <article className="prose prose-sm md:prose-base dark:prose-invert max-w-none prose-headings:font-display prose-headings:font-bold prose-a:text-primary prose-a:no-underline hover:prose-a:underline prose-img:rounded-xl">

            <p>
              Plenty of tools will tell you that geotagging your Google Business Profile photos boosts local rankings. This guide will not, because that claim is not supported. What geotagging genuinely does is keep your own business photo library accurate, consistent and easy to organise — which matters more than it sounds when you manage photos for one location, let alone twenty. New to the concept? Start with <Link href="/what-is-geotagging">what geotagging is</Link>.
            </p>

            <BlogFigure slug="how-to-geotag-photos-for-google-business-profile" />

            <KeyTakeaways slug="how-to-geotag-photos-for-google-business-profile" />

            <h2>What geotagging can and can't do for your profile</h2>
            <p>
              Google has not said that photo GPS data is a ranking factor for Business Profiles or local search, and platforms commonly re-encode uploads, which can strip or rewrite metadata. So treat geotagging as organisation and consistency, not a ranking tactic. Anyone promising that coordinates in a photo file will move you up the local pack is selling you a story.
            </p>
            <p>
              What it can do: prove to yourself where a photo was taken, sort a large library by location, keep master files self-describing wherever you publish them, and make handovers between staff, freelancers and agencies unambiguous. Those are workflow benefits, and they are real.
            </p>

            {/* Adsterra 300x250 — mid-article */}
            <AdsterraRectangle />

            <h2>What we do know helps a Business Profile</h2>
            <p>
              Google's own Business Profile help pages are the reliable source here: complete and accurate business information, correct categories, real photos of your actual premises and work, and genuine reviews with responses. Photos matter because customers look at them, not because of hidden metadata. Add clear, recent, well-lit photos of the business as it actually is, and keep the profile information accurate. That is the durable work; everything else is decoration.
            </p>

            <h2>Where geotagged photos are genuinely useful</h2>
            <ul>
              <li><strong>Client photo libraries kept consistent:</strong> every location's photos carry the right coordinates in the master files, so nothing gets mixed up between sites.</li>
              <li><strong>Sorting by location:</strong> photo managers can group and search by place automatically when coordinates are present.</li>
              <li><strong>Real estate and job-site records:</strong> a photo that records where it was taken is a better record than one that relies on a filename.</li>
              <li><strong>Your own website's image library:</strong> consistent metadata makes reuse across pages, listings and archives safer.</li>
            </ul>

            <h2>How to geotag business photos in bulk</h2>
            <ol>
              <li>Open the <Link href="/batch-geotag-photos">bulk geotag photos</Link> tool and add the photos for one location. They are read in your browser and never uploaded.</li>
              <li>Search for the business address, or drop the pin on the map at the premises.</li>
              <li>Apply the location to the batch — or use CSV import if different photos need different coordinates — and download the ZIP.</li>
              <li>Spot-check a file in the <Link href="/exif-viewer">EXIF viewer</Link> before uploading, so you know the coordinates are really in there.</li>
            </ol>
            <p>
              HEIC photos from iPhones are saved as JPG with the GPS included. There is no account and no daily cap; the practical limit is your device's memory.
            </p>

            <h2>Don't use fake locations</h2>
            <p>
              Tag only where the photo was actually taken. Tagging service-area cities you didn't shoot in, to look present where you are not, is misleading — and since EXIF can be edited by anyone, it doesn't prove anything anyway. Misrepresenting where your business operates also conflicts with Google's guidelines and risks the profile you were trying to help. Honest coordinates, real photos, accurate profile: that is the whole strategy.
            </p>

            <h2>For agencies and VAs: Pro (waitlist)</h2>
            <p>
              If you geotag photos for many clients, the repetitive part is re-entering the same locations and metadata for every batch. That is what FreeGeoTagger Pro is being built for: saved locations per client, CSV import, and title, description and keyword templates written into your files — still in your browser, still no uploads. Join the waitlist below and tell us which feature you want most.
            </p>

            <BlogFaq slug="how-to-geotag-photos-for-google-business-profile" />

          </article>

          <ProWaitlist sourcePage="gbp_guide" />

          {/* Adsterra 300x250 — end of article */}
          <AdsterraRectangle />
          <AdsterraNative />

          {/* Related posts */}
          <div className="mt-12 border-t border-border pt-10">
            <h2 className="font-display font-bold text-xl mb-6">Related Articles</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                href="/blog/how-to-geotag-photos-for-real-estate"
                className="group flex items-start gap-3 p-4 rounded-xl border border-border hover:border-primary/30 hover:bg-muted/30 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm leading-snug mb-1 group-hover:text-primary transition-colors">
                    How to Geotag Real Estate Listing Photos
                  </p>
                  <p className="text-xs text-muted-foreground">6 min read</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0 mt-0.5" />
              </Link>
              <Link
                href="/blog/what-is-exif-gps-metadata"
                className="group flex items-start gap-3 p-4 rounded-xl border border-border hover:border-primary/30 hover:bg-muted/30 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm leading-snug mb-1 group-hover:text-primary transition-colors">
                    What Is EXIF Data?
                  </p>
                  <p className="text-xs text-muted-foreground">7 min read</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0 mt-0.5" />
              </Link>
            </div>
          </div>

          {/* CTA */}
          <div className="mt-10 p-6 rounded-2xl bg-primary/5 border border-primary/20 text-center">
            <h3 className="font-display font-bold text-lg mb-2">Geotag your business photos now</h3>
            <p className="text-sm text-muted-foreground mb-4">Free, private, browser-based. No account required.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              <EclipseButton
                text="Geotag Photos Free"
                leftIcon={<MapPin className="h-4 w-4" />}
                onClick={() => {
                trackArticleToToolClick({ article_slug: "how-to-geotag-photos-for-google-business-profile", destination: "home" });
                navigate("/");
              }}
              />
              <EclipseButton
                text="Verify GPS in Photo"
                variant="outline"
                onClick={() => {
                trackArticleToToolClick({ article_slug: "how-to-geotag-photos-for-google-business-profile", destination: "gps_finder" });
                navigate("/gps-finder");
              }}
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
