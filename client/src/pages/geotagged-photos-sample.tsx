import { Link } from "wouter";
import { ToolPageLayout } from "@/components/tool-page";
import { SEO_CONFIG } from "@/lib/seo";
import { SAMPLE_PHOTOS } from "@/lib/new-tools-utils";
import { trackEvent } from "@/lib/analytics";

const FAQS = [
  { q: "Are these sample geotagged photos free to use?", a: "Yes. The images were generated programmatically for this page — no third-party photography — and you may use them for testing tools, tutorials and demos. A credit to freegeotagger.com is appreciated but not required." },
  { q: "Do the samples contain real GPS EXIF data?", a: "Yes. Each JPG carries standard EXIF GPS latitude, longitude and altitude tags for its city, plus make, model, description and date fields. Open one in our EXIF viewer or GPS Finder to see the coordinates read back and plotted on a map." },
  { q: "What can I test with geotagged sample photos?", a: "EXIF viewers, geotagging tools, photo-map apps, metadata removers, upload pipelines that should strip location, and any code that parses GPS tags — including southern and western hemisphere handling, which the Sydney, Cape Town and New York samples cover." },
  { q: "Why do the samples look illustrated rather than photographic?", a: "They are generated skyline illustrations so the files are license-free and safe to redistribute. The EXIF structure is identical to a camera photo's; only the pixels are synthetic." },
];

export default function GeotaggedPhotosSample() {
  return (
    <ToolPageLayout
      seo={SEO_CONFIG.geotaggedSample}
      schemaId="geotagged-sample"
      appName="Geotagged Photos Sample"
      h1="Geotagged Photos Sample – Free Download"
      intro={<>Free sample geotagged photos with real EXIF GPS coordinates — five cities across both hemispheres, generated images you can use for testing. Download individually or as a ZIP.</>}
      faqs={FAQS}
      tool={
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SAMPLE_PHOTOS.map((sample) => (
              <figure key={sample.file} className="rounded-xl border border-border overflow-hidden">
                <img
                  src={`/samples/${sample.file}`}
                  alt={`Sample geotagged photo of ${sample.place} with EXIF GPS coordinates ${sample.latitude}, ${sample.longitude}`}
                  width={1200}
                  height={800}
                  loading="lazy"
                  className="w-full h-auto"
                />
                <figcaption className="p-3 text-sm">
                  <span className="font-semibold">{sample.place}</span>
                  <span className="block text-muted-foreground font-mono text-xs mt-1">
                    {sample.latitude.toFixed(4)}, {sample.longitude.toFixed(4)} · {sample.altitude} m
                  </span>
                  <a
                    href={`/samples/${sample.file}.txt`}
                    download={sample.file}
                    onClick={() => trackEvent("sample_download", { sample: sample.file })}
                    className="inline-block mt-2 font-semibold text-primary underline-offset-2 hover:underline"
                  >
                    Download JPG
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
          <a
            href="/samples/geotagged-photos-sample.zip"
            download
            onClick={() => trackEvent("sample_download", { sample: "zip" })}
            className="inline-block rounded-lg bg-primary text-primary-foreground px-5 py-2.5 font-semibold"
          >
            Download all 5 as ZIP
          </a>
        </div>
      }
    >
      <h2>Sample coordinates</h2>
      <table>
        <thead>
          <tr><th>Place</th><th>Latitude</th><th>Longitude</th><th>Altitude</th><th>File</th></tr>
        </thead>
        <tbody>
          {SAMPLE_PHOTOS.map((s) => (
            <tr key={s.file}>
              <td>{s.place}</td>
              <td>{s.latitude.toFixed(4)}</td>
              <td>{s.longitude.toFixed(4)}</td>
              <td>{s.altitude} m</td>
              <td><a href={`/samples/${s.file}`} download>{s.file}</a></td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>What to do with them</h2>
      <ul>
        <li>Open one in the <Link href="/gps-finder">GPS Finder</Link> to see its coordinates plotted on a map, or in the <Link href="/exif-viewer">EXIF viewer</Link> for the full tag list.</li>
        <li>Run one through the <Link href="/metadata-remover">metadata remover</Link> or <Link href="/remove-gps-from-photo">remove GPS</Link> tool and verify the coordinates are gone.</li>
        <li>Re-tag one to a different city with the <Link href="/">geotagger</Link> to test coordinate writing, including hemisphere flips.</li>
        <li>Use them as fixtures in your own EXIF-parsing code and upload-pipeline tests — the southern-hemisphere samples catch sign errors that northern-only fixtures miss.</li>
      </ul>
      <p>The images are generated illustrations, not photographs, so they are free to redistribute in tutorials and test suites. The EXIF GPS structure — latitude/longitude rationals, hemisphere references, altitude — is the same standard structure a phone camera writes.</p>
    </ToolPageLayout>
  );
}
