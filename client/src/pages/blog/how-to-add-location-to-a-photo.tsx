import { Link } from "wouter";
import { BlogPageLayout, KeyTakeaways, BlogFigure, AdsterraRectangle } from "@/components/blog-page";
import { SEO_CONFIG } from "@/lib/seo";

export default function BlogAddLocation() {
  return (
    <BlogPageLayout
      slug="how-to-add-location-to-a-photo"
      seo={SEO_CONFIG.blogAddLocation}
      category="How-To"
      h1="How to Add Location to a Photo"
      intro="A photo with no location can be fixed in under a minute: write GPS coordinates into its EXIF metadata. Here is how it works on iPhone, Android and in the browser — and what Google Photos and Apple Photos can and cannot do."
      dateDisplay="December 12, 2026"
      dateIso="2026-12-12"
      readingTime="6 min read"
    >
      <p>
        Adding a location to a photo means writing GPS coordinates into the file's EXIF metadata — the same fields your phone camera fills in automatically when location is on. The picture itself does not change; the coordinates travel inside the file, where photo libraries, map apps and other tools can read them. If you are new to the idea, start with <Link href="/what-is-geotagging">what geotagging is</Link>.
      </p>

      <BlogFigure slug="how-to-add-location-to-a-photo" />
      <KeyTakeaways slug="how-to-add-location-to-a-photo" />
      <AdsterraRectangle />

      <h2>Why photos end up with no location</h2>
      <ul>
        <li><strong>Camera location was off</strong> — the permission was denied, or location services were disabled to save battery.</li>
        <li><strong>The photo came through a messaging or social app</strong> — WhatsApp, Instagram and Facebook strip EXIF metadata, including GPS, from shared copies.</li>
        <li><strong>It was never a camera photo</strong> — screenshots, scans and downloads have no GPS to begin with.</li>
        <li><strong>A dedicated camera without GPS</strong> — many DSLRs and mirrorless bodies record no position unless paired with a phone.</li>
      </ul>

      <h2>How to geotag a photo in the browser (any device)</h2>
      <p>
        This works for existing photos on iPhone, Android, Windows and Mac, with nothing to install:
      </p>
      <ol>
        <li>Open the <Link href="/">free geotagger</Link> and drop in the photo (JPG, PNG, WebP or HEIC).</li>
        <li>Set the location: click the map, search an address, or type coordinates. For a whole set from one place, use <Link href="/batch-geotag-photos">bulk geotag photos</Link> and download a ZIP.</li>
        <li>Download the result. The GPS coordinates are written into the EXIF block in your browser — the photo is never uploaded, and HEIC files are saved as JPG.</li>
      </ol>
      <p>
        Verify the result in the <Link href="/gps-finder">GPS Finder</Link>: drop the downloaded file in and the stored coordinates should plot exactly where you pinned them.
      </p>

      <h2>iPhone: what Photos can and cannot do</h2>
      <p>
        For new photos, turn on location for the Camera app in Settings → Privacy &amp; Security → Location Services. For an existing photo with no location, the Photos app cannot create GPS data — it can only adjust or remove a location that is already there. The browser method above works in Safari on the iPhone itself; the full walkthrough is in our <Link href="/blog/how-to-add-gps-to-iphone-photos">iPhone geotagging guide</Link>.
      </p>

      <h2>Android: permissions and Google Photos</h2>
      <p>
        Android grants location per app, so check the Camera app's location permission for future photos. Google Photos may display an approximate place for a photo with no EXIF GPS, inferred from your account's location history — but that inference lives in Google's records, not in the file, and exported copies lose it. Writing real coordinates into the file is the durable fix; see the <Link href="/blog/how-to-geotag-photos-android">Android geotagging guide</Link> for details.
      </p>

      <h2>Wrong location instead of missing?</h2>
      <p>
        If a photo is pinned to the wrong place — a stale fix, an indoor shot, a clock problem — overwriting the coordinates is the same process. Our guide on <Link href="/blog/how-to-fix-wrong-gps-location-on-photos">fixing wrong GPS location on photos</Link> covers the causes.
      </p>

      <h2>Before you share a geotagged photo</h2>
      <p>
        A geotagged original reveals its coordinates to anyone who downloads it. That is fine for a landmark and unwise for your home. Keep geotagged originals for your archive, and run copies you publish through <Link href="/remove-gps-from-photo">remove GPS from photos</Link> first.
      </p>
    </BlogPageLayout>
  );
}
