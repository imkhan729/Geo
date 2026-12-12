import { trackEvent } from "@/lib/analytics";

/**
 * "More free photo location tools" internal-link block.
 *
 * One URL per search intent: each card's anchor text is the exact query the
 * target page owns. Plain <a href> elements so the links exist in prerendered
 * HTML. Shown under the tool (above any ad slot) on the homepage and on every
 * tool page, minus the current page.
 */
const TOOLS = [
  { id: "remove_gps", href: "/remove-gps-from-photo", anchor: "Remove GPS from photos", desc: "Strip location before you share. No upload." },
  { id: "batch_geotag", href: "/batch-geotag-photos", anchor: "Bulk geotag photos", desc: "Add one location to many photos, download a ZIP." },
  { id: "exif_viewer", href: "/exif-viewer", anchor: "View EXIF data and GPS", desc: "See camera, date and location inside a photo." },
  { id: "gps_finder", href: "/gps-finder", anchor: "Find where a photo was taken", desc: "Show a photo's GPS position on a map." },
  { id: "coordinate_converter", href: "/coordinate-converter", anchor: "Convert GPS coordinates", desc: "DMS ⇄ decimal degrees and DDM." },
  { id: "shutter_count", href: "/shutter-count-checker", anchor: "Check camera shutter count", desc: "Read actuations from an original photo. No upload." },
  { id: "metadata_remover", href: "/metadata-remover", anchor: "Remove metadata from photos", desc: "Strip EXIF, GPS, XMP and IPTC in bulk." },
  { id: "exif_remover", href: "/exif-remover", anchor: "Remove EXIF data", desc: "Field-by-field report, verified clean." },
  { id: "video_metadata", href: "/remove-metadata-from-video", anchor: "Remove metadata from video", desc: "MP4/MOV GPS and dates, no re-encode." },
  { id: "pdf_metadata", href: "/pdf-metadata-remover", anchor: "Remove PDF metadata", desc: "Blank title, author and XMP in your browser." },
  { id: "add_timestamp", href: "/add-timestamp-to-photo", anchor: "Add timestamp to photo", desc: "Date-stamp photos from their EXIF date." },
  { id: "sample_photos", href: "/geotagged-photos-sample", anchor: "Geotagged photos sample", desc: "Free downloads with real GPS EXIF." },
  { id: "gbp_guide", href: "/blog/how-to-geotag-photos-for-google-business-profile", anchor: "Geotag photos for Google Business Profile", desc: "What works, and a bulk workflow." },
];

const LEARN = [
  { id: "what_is_geotagging", href: "/what-is-geotagging", anchor: "What is geotagging?" },
  { id: "iphone_guide", href: "/blog/how-to-add-gps-to-iphone-photos", anchor: "Geotag iPhone photos (HEIC)" },
  { id: "android_guide", href: "/blog/how-to-geotag-photos-android", anchor: "Geotag photos on Android" },
  { id: "exif_guide", href: "/blog/what-is-exif-gps-metadata", anchor: "What is EXIF data?" },
];

export function MoreTools({ currentPath }: { currentPath?: string }) {
  const tools = TOOLS.filter((t) => t.href !== currentPath);
  return (
    <section aria-labelledby="more-tools" className="container mx-auto px-4 max-w-5xl my-10">
      <h2 id="more-tools" className="font-display text-2xl font-bold tracking-tight mb-4">
        More free photo location tools
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => (
          <a
            key={t.id}
            href={t.href}
            onClick={() => trackEvent("internal_link_click", { link_id: t.id, placement: "more_tools" })}
            className="block rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="font-semibold text-primary">{t.anchor}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{t.desc}</span>
          </a>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        Learn:{" "}
        {LEARN.map((l, i) => (
          <span key={l.id}>
            {i > 0 && " · "}
            <a
              href={l.href}
              onClick={() => trackEvent("internal_link_click", { link_id: l.id, placement: "more_tools" })}
              className="text-primary underline-offset-2 hover:underline"
            >
              {l.anchor}
            </a>
          </span>
        ))}
      </p>
    </section>
  );
}
