import { useEffect } from "react";
import { Link } from "wouter";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MoreTools } from "@/components/more-tools";
import { AdsterraLeaderboard, AdsterraNative } from "@/components/adsterra";
import { updatePageSEO, injectPageSchema, SEO_CONFIG } from "@/lib/seo";
import { trackEvent } from "@/lib/analytics";

const FAQS = [
  { q: "What does geotagged mean on a photo?", a: "It means the photo file contains GPS coordinates in its metadata, recording where the photo was taken. Map and photo apps can read those coordinates and show the photo on a map." },
  { q: "Is geotagging the same as turning on location services?", a: "No. Location services is the device permission that lets the camera know where it is. Geotagging is writing that position into the photo file. You can also geotag a photo later, long after it was taken, without location services ever being on." },
  { q: "Can you geotag a photo after it was taken?", a: "Yes. The coordinates live in the file's EXIF metadata, which can be added or changed at any time. That is exactly what our free geotagger does in your browser." },
  { q: "How do I know if a photo is geotagged?", a: "Open the original file in an EXIF viewer and look for GPS latitude and longitude fields. Check the original file, not a copy downloaded from a social app, because many apps strip metadata." },
  { q: "Is it safe to geotag photos I post online?", a: "It depends what the location reveals. A holiday landmark is usually fine; your home address, your children's school or a daily routine is not. When in doubt, remove the GPS data before sharing." },
  { q: "Does geotagging photos help local SEO?", a: "Google has not said that photo GPS data is a ranking factor. Treat geotagging as organisation and consistency for your own photo library, not as a ranking tactic." },
  { q: "Can geotags be edited or removed?", a: "Yes, easily. EXIF is editable, which is why a geotag is not proof of where a photo was taken, and why you should check files before sharing them." },
  { q: "What is a geo tag on a photo?", a: "A geo tag is the location data stored in a photo's metadata: GPS latitude and longitude, usually with altitude and a timestamp. It records where the photo was taken, invisibly, inside the file itself." },
  { q: "Do HEIC photos keep their geotag?", a: "Yes, when the phone writes it. Our tool saves edited HEIC files as JPG, with the GPS included, and your original file is not changed." },
];

export default function WhatIsGeotagging() {
  useEffect(() => {
    updatePageSEO(SEO_CONFIG.whatIsGeotagging);
    injectPageSchema("pillar-article", {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "What Is Geotagging?",
      url: "https://freegeotagger.com/what-is-geotagging",
      description: SEO_CONFIG.whatIsGeotagging.description,
      datePublished: "2026-12-09",
      dateModified: "2026-12-12",
      author: { "@type": "Person", name: "Jimmy Dickinson", url: "https://freegeotagger.com/about" },
      publisher: { "@type": "Organization", name: "FreeGeoTagger", url: "https://freegeotagger.com" },
    });
    injectPageSchema("pillar-breadcrumb", {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://freegeotagger.com/" },
        { "@type": "ListItem", position: 2, name: "What Is Geotagging?", item: "https://freegeotagger.com/what-is-geotagging" },
      ],
    });
    injectPageSchema("pillar-faq", {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main id="main-content" tabIndex={-1} className="outline-none flex-1">
        <div className="container mx-auto px-4 max-w-3xl py-10 md:py-14">
          <nav className="flex items-center gap-2 text-xs text-muted-foreground mb-6" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-foreground transition-colors">Home</Link>
            <span>/</span>
            <span className="text-foreground">What is geotagging?</span>
          </nav>
          <h1 className="font-display font-bold text-3xl md:text-5xl tracking-tight mb-4">What Is Geotagging?</h1>
          <p className="text-sm text-muted-foreground mb-8">By Jimmy Dickinson · Published December 9, 2026 · Updated December 12, 2026</p>
          <article className="prose prose-neutral dark:prose-invert max-w-none prose-headings:font-display prose-a:text-primary">
            <p><strong>Geotagging means adding geographic coordinates — latitude and longitude — to a photo's metadata, so software can tell where the photo was taken.</strong> The coordinates are stored inside the image file itself, in the EXIF GPS fields, alongside the camera settings and the date. Nothing visible in the picture changes; the location travels with the file wherever it goes, until something strips it out.</p>

            <h2>What does geotag mean?</h2>
            <p>"Geotag" works as both a noun and a verb. As a noun, a geotag is the location data stored in the file: a pair of coordinates, sometimes with altitude and a timestamp. As a verb, to geotag a photo is to write that data into it. "Geo tag", "geo-tagging" and "geotagging" are all the same thing — the spelling varies, the mechanism does not. A photo that already carries coordinates is described as geotagged.</p>
            <p>The idea is older than smartphones. Surveyors, field researchers and journalists have attached positions to images for decades, first in notebooks and filenames, later in structured metadata. What changed is that the camera in your pocket now does it automatically, silently, on almost every photo you take — which is both genuinely useful and, occasionally, a privacy problem.</p>

            <h2>What is a geo tag? Examples</h2>
            <p>A geo tag is the set of location fields stored inside a photo file. Concretely, a geo tag on a photo taken in New York might contain GPSLatitude 40.7128 with reference "N", GPSLongitude 74.0060 with reference "W", an altitude of 10 metres, and the UTC time of the satellite fix. Nothing in the picture shows these numbers; they sit in the metadata header, and software that reads them can place the photo on a map at that exact spot. Our <Link href="/geotagged-photos-sample">geotagged photos sample</Link> downloads contain real geo tags for five cities, so you can open one and see the fields yourself.</p>
            <p>Geo tags are not only for photos. Videos carry location in their container metadata, social posts can carry a place label, and map pins, check-ins and property listings all attach coordinates to content. The photo version is the one with privacy consequences, because the coordinates are precise, machine-readable, and copied with every copy of the file. "Geo tag", "geotag" and "geo-tag" are the same thing; the two-word spelling is common in search, the one-word spelling in software.</p>

            <h2>How geotagging works</h2>
            <p>Photo files carry a metadata block called EXIF. Inside it, a dedicated GPS section holds tags such as GPSLatitude, GPSLongitude, their hemisphere references (north/south, east/west), GPSAltitude and GPSTimeStamp. When a phone takes a photo with location enabled, it reads its position from GPS satellites, Wi-Fi and mobile networks, then writes those values into the file before you ever see the picture.</p>
            <p>Coordinates are usually shown in one of two formats. Decimal degrees writes a position as two signed numbers, for example 40.7128, -74.0060 for New York City. Degrees, minutes and seconds (DMS) writes the same point as 40° 42' 46" N, 74° 0' 21.6" W. They describe the identical spot; decimal degrees is what maps and software prefer, DMS is what humans historically read off charts. If you ever need to move between them, our <Link href="/coordinate-converter">convert DMS to decimal degrees</Link> tool does it instantly, including degrees-decimal-minutes.</p>
            <p>One detail worth knowing: EXIF stores coordinates as fractions, not decimals, which is why some tools show long repeating values. The precision is more than enough — a typical phone fix is accurate to a few metres, far tighter than the tag format's limit.</p>

            <h2>Where geotags come from</h2>
            <p>Most geotags are written at the moment of capture. On a phone, that depends on the camera's location permission: <Link href="/blog/how-to-add-gps-to-iphone-photos">turn on geotagging on iPhone</Link> in Settings, or check the <Link href="/blog/how-to-geotag-photos-android">Android camera location</Link> permission, and every new photo carries its position. Dedicated cameras vary: some have built-in GPS, some borrow the phone's position over Bluetooth, and many have neither, which is why photographers often add locations afterwards.</p>
            <p>Geotags can also be added manually, long after the fact. Scanned prints, photos from a camera without GPS, images received through messaging apps that stripped the metadata — all of these can be geotagged later by writing the coordinates into the file. That is the whole point of a tool like this one.</p>

            <h2>How to geotag photos (3 ways)</h2>
            <p><strong>1. In the camera.</strong> Turn on location for your camera app and forget about it. This is the most accurate option because the position is measured where you stood, but it also tags everything, including photos you would rather keep private.</p>
            <p><strong>2. In the browser.</strong> Open the photo in a geotagging tool, drop a pin on a map or search for the address, and download the updated file. Our <Link href="/">geotag photos online free</Link> tool does this without uploading your photo — processing happens in your browser, HEIC files are saved as JPG with the GPS included, and each photo can be up to 20 MB. For a whole shoot from one place, <Link href="/batch-geotag-photos">bulk geotag photos</Link> applies one location to many files and returns a ZIP, and its CSV import can give every photo its own coordinates.</p>
            <p><strong>3. Desktop software.</strong> Photo managers such as Lightroom and command-line tools such as ExifTool can geotag at scale, including matching photos against a GPS track log by timestamp. They are powerful but take setup; for a handful of photos, the browser route is faster.</p>
            <p>Whichever route you use, the result is the same standard EXIF GPS data, readable by Google Photos, Apple Photos, Lightroom, Windows Explorer and GIS software.</p>

            <h2>How to check if a photo is geotagged</h2>
            <p>Do not guess — check the file. Open the original in our <Link href="/exif-viewer">view EXIF data</Link> tool to see every metadata field, or use the <Link href="/gps-finder">find where a photo was taken</Link> tool to plot its coordinates on a map. Both read the file in your browser; nothing is uploaded.</p>
            <p>Check the original file, not a copy. Many social platforms and messaging apps re-encode images on upload and strip metadata in the process, while files sent as documents or through cloud-drive links usually keep it. Behaviour differs by app and changes over time, so the only reliable test is to inspect the exact file you are about to share.</p>

            <h2>What geotagging is used for</h2>
            <p>The everyday use is organisation: photo apps group pictures by place, build maps of trips, and answer "show me photos from Lisbon" without you filing anything. Beyond that, geotags earn their keep wherever a photo is a record. <Link href="/blog/how-to-geotag-photos-for-real-estate">Geotagging for real estate</Link> keeps listing libraries consistent across portals. Inspection, construction and field-service teams use photo locations as evidence of where work happened. Businesses keep client photo sets sorted by site, and anyone managing a <Link href="/blog/how-to-geotag-photos-for-google-business-profile">geotag photos for Google Business Profile</Link> workflow uses consistent locations to keep a large library tidy.</p>
            <p>In all of these, the value is the same: the location is inside the file, so it survives renaming, copying and archiving in a way that folder names and spreadsheets do not.</p>

            <h2>Geotagging and privacy</h2>
            <p>A geotag is precise. A photo taken at home can reveal your address to within a few metres; a series of photos can reveal a routine, a workplace, or a child's school. That is harmless for a landmark on holiday and genuinely risky for everyday pictures shared publicly, sold items photographed at home, or anything posted in real time.</p>
            <p>The fix is simple and takes seconds: <Link href="/remove-gps-from-photo">remove GPS from photos</Link> before sharing, or follow the device steps to <Link href="/blog/how-to-remove-gps-data-from-photos">remove location on iPhone or Android</Link>. Turning off camera location for sensitive places, and checking the file before it leaves your hands, covers almost every real-world case. Remember the copy rule: stripping your copy does nothing about copies already shared.</p>

            <h2>Can a geotag be wrong or faked?</h2>
            <p>Yes to both. GPS fixes drift indoors, in cities and under tree cover, so a photo can be pinned a street or two away from where it was taken. And because EXIF is plain editable metadata, anyone can write any coordinates into any photo — including us, including you, including someone trying to mislead you. A geotag is a claim, not proof.</p>
            <p>If a location is simply wrong, you can <Link href="/blog/how-to-fix-wrong-gps-location-on-photos">fix a wrong photo location</Link> by overwriting the coordinates with the correct ones. If you are relying on someone else's geotag as evidence, corroborate it with something the file cannot fake.</p>

            <h2>Does geotagging help SEO?</h2>
            <p>Honestly: there is no good evidence that it does. Google has not said photo GPS data is a ranking factor for web search or for Business Profiles, and much uploaded imagery has its metadata stripped or ignored by the platform receiving it. Plenty of tools promise ranking gains from geotagging; we would rather tell you the truth and sell you the workflow instead.</p>
            <p>Geotag because it keeps a photo library organised, consistent and self-describing — that benefit is real and immediate. For the longer version, including what we do know helps a Business Profile, read <Link href="/blog/how-to-geotag-photos-for-google-business-profile">what geotagging does for Google Business Profile</Link>.</p>

            <h2>Geotagging is not location sharing</h2>
            <p>People often confuse a geotag with live location sharing, but they are opposites in one important way. Location sharing broadcasts where you are now, continuously, to specific people, and stops when you turn it off. A geotag is a static note inside one file about where that photo was taken, and it keeps travelling with every copy of the file until someone removes it. Turning off location sharing does nothing to photos already geotagged, and removing a geotag does nothing to stop an app sharing your live position. If privacy is the concern, you need to think about both separately.</p>
            <p>The same distinction applies to the location labels apps attach to posts. Tagging a place name on a social post is a public label you chose; the EXIF geotag is machine-readable coordinates you may not even know are there. One is presentation, the other is data.</p>

            <h2>Which formats carry a geotag?</h2>
            <p>JPEG is the universal carrier: its EXIF block has held GPS fields since the standard's early versions, and every photo app reads them. PNG stores the same EXIF data in a dedicated chunk, and WebP carries it in its container, though support in smaller apps is patchier — some viewers simply never look. HEIC, the iPhone format, holds GPS perfectly well, but because so much software still cannot open HEIC, tools like ours convert edited HEIC files to JPG and write the GPS into the JPG instead. RAW files usually keep location in a sidecar file rather than inside the image, which is one more thing to lose when copying.</p>
            <p>The practical rule: if the location matters, keep the original file, check it in a viewer after any conversion or edit, and assume any platform that re-encodes your upload has probably removed the tag.</p>

            <h2>Frequently asked questions</h2>
            <h3>What does geotagged mean on a photo?</h3>
            <p>It means the photo file contains GPS coordinates in its metadata, recording where the photo was taken. Map and photo apps can read those coordinates and show the photo on a map.</p>
            <h3>Is geotagging the same as turning on location services?</h3>
            <p>No. Location services is the device permission that lets the camera know where it is. Geotagging is writing that position into the photo file. You can also geotag a photo later, long after it was taken, without location services ever being on.</p>
            <h3>Can you geotag a photo after it was taken?</h3>
            <p>Yes. The coordinates live in the file's EXIF metadata, which can be added or changed at any time. That is exactly what our free geotagger does in your browser.</p>
            <h3>How do I know if a photo is geotagged?</h3>
            <p>Open the original file in an EXIF viewer and look for GPS latitude and longitude fields. Check the original file, not a copy downloaded from a social app, because many apps strip metadata.</p>
            <h3>Is it safe to geotag photos I post online?</h3>
            <p>It depends what the location reveals. A holiday landmark is usually fine; your home address, your children's school or a daily routine is not. When in doubt, remove the GPS data before sharing.</p>
            <h3>Does geotagging photos help local SEO?</h3>
            <p>Google has not said that photo GPS data is a ranking factor. Treat geotagging as organisation and consistency for your own photo library, not as a ranking tactic. See also <Link href="/blog/what-is-exif-gps-metadata">what is EXIF data?</Link></p>
            <h3>Can geotags be edited or removed?</h3>
            <p>Yes, easily. EXIF is editable, which is why a geotag is not proof of where a photo was taken, and why you should check files before sharing them.</p>
            <h3>What is a geo tag on a photo?</h3>
            <p>A geo tag is the location data stored in a photo's metadata: GPS latitude and longitude, usually with altitude and a timestamp. It records where the photo was taken, invisibly, inside the file itself.</p>
            <h3>Do HEIC photos keep their geotag?</h3>
            <p>Yes, when the phone writes it. Our tool saves edited HEIC files as JPG, with the GPS included, and your original file is not changed.</p>
          </article>

          <div className="not-prose mt-10 rounded-2xl border border-primary/25 bg-primary/5 p-6 text-center">
            <p className="font-display text-xl font-bold mb-2">Geotag your photos now — free, no upload</p>
            <p className="text-sm text-muted-foreground mb-4">Add or change GPS location in JPG, PNG, WebP and HEIC photos (saved as JPG), in your browser. No account, no daily cap, up to 20 MB per photo.</p>
            <a
              href="/"
              onClick={() => trackEvent("internal_link_click", { link_id: "home_tool", placement: "pillar_cta" })}
              className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-6 py-2.5 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Open the free geotagger
            </a>
          </div>
        </div>
        <MoreTools currentPath="/what-is-geotagging" />
        <div className="container mx-auto px-4 max-w-5xl">
          <AdsterraLeaderboard />
          <AdsterraNative />
        </div>
      </main>
      <Footer />
    </div>
  );
}
