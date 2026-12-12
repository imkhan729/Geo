import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { SEO_CONFIG } from "../client/src/lib/seo";
import { BLOG_EXTRAS } from "../client/src/lib/blog-content";

const SITE_URL = "https://freegeotagger.com";
const OG_IMAGE = `${SITE_URL}/og-image.png`;
const LOGO = `${SITE_URL}/favicon.png`;

/** Titles/descriptions come from SEO_CONFIG so the prerendered HTML and the React
 *  runtime can never disagree. Keyed by canonical path. */
const seoByPath = new Map(
  Object.values(SEO_CONFIG).map((cfg) => [cfg.canonical, cfg as { title: string; description: string; keywords?: string }]),
);

/** Publication dates for Article schema. Google requires datePublished (and strongly
 *  prefers dateModified) for Article rich results. Keyed by canonical path. */
const POST_DATES: Record<string, { published: string; modified: string }> = {
  "/what-is-geotagging": { published: "2026-12-09", modified: "2026-12-12" },
  "/blog/how-to-add-location-to-a-photo": { published: "2026-12-12", modified: "2026-12-12" },
  "/blog/best-geotagging-apps": { published: "2026-12-12", modified: "2026-12-12" },
  "/blog/how-to-add-gps-to-iphone-photos": { published: "2026-03-22", modified: "2026-07-26" },
  "/blog/what-is-exif-gps-metadata": { published: "2026-03-25", modified: "2026-07-26" },
  "/blog/how-to-geotag-photos-for-real-estate": { published: "2026-03-28", modified: "2026-07-26" },
  "/blog/how-to-geotag-photos-for-google-business-profile": { published: "2026-04-01", modified: "2026-12-09" },
  "/blog/how-to-geotag-photos-android": { published: "2026-04-02", modified: "2026-07-26" },
  "/blog/best-free-photo-geotagging-tools": { published: "2026-04-03", modified: "2026-07-26" },
  "/blog/how-to-remove-gps-data-from-photos": { published: "2026-07-08", modified: "2026-07-26" },
  "/blog/how-to-fix-wrong-gps-location-on-photos": { published: "2026-07-10", modified: "2026-07-26" },
};

const AUTHOR = { "@type": "Person", name: "Jimmy Dickinson", url: `${SITE_URL}/about` };
const PUBLISHER = {
  "@type": "Organization",
  name: "FreeGeoTagger",
  url: SITE_URL,
  logo: { "@type": "ImageObject", url: LOGO, width: 289, height: 289 },
};

const isBlogPost = (p: string) => p.startsWith("/blog/");
const isArticle = (p: string) => isBlogPost(p) || p === "/what-is-geotagging";

type RouteMeta = {
  path: string;
  file: string;
  ogType: "website" | "article";
  h1: string;
  /** Full crawlable HTML body (already semantic HTML). Takes priority over `body`. */
  contentHtml?: string;
  /** Source .tsx page whose <article> content should be extracted into the static page. */
  sourceFile?: string;
  /** Simple paragraph fallback when neither contentHtml nor sourceFile is provided. */
  body?: string[];
  links?: Array<{ href: string; label: string }>;
  /** Optional FAQ pairs rendered as visible content + FAQPage schema. */
  faqs?: Array<{ q: string; a: string }>;
};

/** Site-wide links. Mirrors what the real React footer renders on every page, so the
 *  prerendered nav does not under-represent the rendered site's internal linking. */
const commonLinks = [
  { href: "/", label: "Geotag photos online free" },
  { href: "/remove-gps-from-photo", label: "Remove GPS from photos" },
  { href: "/batch-geotag-photos", label: "Bulk geotag photos" },
  { href: "/exif-viewer", label: "View EXIF data and GPS" },
  { href: "/gps-finder", label: "Find where a photo was taken" },
  { href: "/coordinate-converter", label: "Convert GPS coordinates" },
  { href: "/shutter-count-checker", label: "Check camera shutter count" },
  { href: "/metadata-remover", label: "Remove metadata from photos" },
  { href: "/exif-remover", label: "Remove EXIF data" },
  { href: "/remove-metadata-from-video", label: "Remove metadata from video" },
  { href: "/pdf-metadata-remover", label: "Remove PDF metadata" },
  { href: "/add-timestamp-to-photo", label: "Add timestamp to photo" },
  { href: "/geotagged-photos-sample", label: "Geotagged photos sample" },
  { href: "/what-is-geotagging", label: "What is geotagging?" },
  { href: "/blog/how-to-geotag-photos-for-google-business-profile", label: "Geotag photos for Google Business Profile" },
  { href: "/blog", label: "Geotagging guides" },
  { href: "/about", label: "About FreeGeoTagger" },
  { href: "/contact", label: "Contact" },
];

const blogLinks = [
  { href: "/blog/how-to-add-gps-to-iphone-photos", label: "How to Geotag Photos on iPhone" },
  { href: "/blog/how-to-geotag-photos-android", label: "How to Geotag Photos on Android" },
  { href: "/blog/what-is-exif-gps-metadata", label: "What Is EXIF GPS Metadata" },
  { href: "/blog/how-to-geotag-photos-for-real-estate", label: "Geotag Photos for Real Estate" },
  { href: "/blog/how-to-geotag-photos-for-google-business-profile", label: "Geotag Photos for Google Business Profile" },
  { href: "/blog/best-free-photo-geotagging-tools", label: "Best Free Photo Geotagging Tools" },
  { href: "/blog/how-to-remove-gps-data-from-photos", label: "Remove GPS Data from Photos" },
  { href: "/blog/how-to-fix-wrong-gps-location-on-photos", label: "Fix Wrong GPS Location on Photos" },
  { href: "/blog/how-to-add-location-to-a-photo", label: "How to Add Location to a Photo" },
  { href: "/blog/best-geotagging-apps", label: "Best Geotagging Apps" },
];

const BLOG_DIR = "client/src/pages/blog";
const PAGES_DIR = "client/src/pages";

// ── Homepage FAQ (mirrors the in-app FAQ so crawlers see the same content) ──
const homeFaqs: Array<{ q: string; a: string }> = [
  {
    q: "What is a geotagger?",
    a: "A geotagger is a tool that writes geographic location coordinates—specifically latitude, longitude, and altitude—into a photo's EXIF metadata headers so map viewers and photo services know where it was taken.",
  },
  {
    q: "How do I geotag a photo online?",
    a: "Upload your JPG, PNG, WebP, or HEIC photo, click on the interactive map or search an address to set the location, and click Download to save the geotagged image with embedded EXIF GPS tags.",
  },
  {
    q: "Can I add GPS coordinates to an existing photo?",
    a: "Yes. You can add coordinates to any digital photo from cameras without GPS, scanned prints, or messaging apps. FreeGeoTagger embeds standard EXIF tags without changing image pixels or quality.",
  },
  {
    q: "Is FreeGeoTagger really free?",
    a: "Yes. FreeGeoTagger is free with no account, subscription or watermark, and no daily cap. Each photo can be up to 20 MB, and HEIC photos are saved as JPG.",
  },
  {
    q: "Are my photos uploaded to your servers?",
    a: "No. All file reading, metadata editing, and downloads happen locally in your browser using JavaScript. Your photos never leave your device and are never sent across the internet.",
  },
  {
    q: "Can I geotag multiple photos at once?",
    a: "Yes. Drop multiple photos into the queue, set the location once, and apply it to every image simultaneously. You can then download them individually or as a single ZIP archive.",
  },
  {
    q: "Can I edit or change an existing GPS location on a photo?",
    a: "Yes. If an image already contains inaccurate or drifted coordinates, FreeGeoTagger detects them upon upload. Reposition the pin or enter new coordinates to overwrite the old metadata cleanly.",
  },
  {
    q: "What latitude and longitude coordinate format should I use?",
    a: "FreeGeoTagger supports both Decimal Degrees (e.g. 40.7128, -74.0060) and Degrees, Minutes, Seconds (DMS, e.g. 40° 42' 46\" N). You can switch formats anytime with synchronized conversion.",
  },
  {
    q: "Does geotagging change or compress image quality?",
    a: "No. For JPEG, PNG, and WebP files, FreeGeoTagger only updates the metadata header segments. Pixel data is not re-compressed or resaved, ensuring 100% lossless preservation.",
  },
  {
    q: "Can I remove GPS metadata from a photo later?",
    a: "Yes. Use our free Remove GPS tool to strip location metadata in your browser before sharing, or follow our guides for iPhone, Android, Windows and Mac.",
  },
  {
    q: "How do I find where an existing photo was taken?",
    a: "Use our free companion tool, the GPS Photo Finder. It reads embedded EXIF coordinates from your photo and displays the exact capture location on an interactive map.",
  },
  {
    q: "Which image formats support GPS metadata?",
    a: "JPEG uses the universal APP1 Exif standard. PNG supports GPS via the standardized eXIf binary chunk. WebP supports EXIF via RIFF containers. HEIC photos are locally converted to JPEG for universal compatibility.",
  },
];

const gpsFinderFaqs: Array<{ q: string; a: string }> = [
  { q: "What is a GPS Finder tool?", a: "A GPS Finder is a tool that reads EXIF metadata from photos to extract embedded GPS coordinates. When you take a photo with location services enabled, your camera or smartphone stores latitude and longitude data in the image file. Our GPS Finder reads this data and displays the exact location on an interactive map." },
  { q: "How do I find GPS coordinates in a photo?", a: "Upload your photo to our GPS Finder tool. If the image contains GPS metadata, we automatically extract the coordinates and show the location on a map. You can then copy the coordinates or open the location in Google Maps." },
  { q: "What image formats support GPS data?", a: "Most common image formats support GPS metadata, including JPG/JPEG, PNG, WebP, and HEIC (iPhone photos). Our tool supports all of these and automatically converts HEIC files for processing." },
  { q: "Is my photo uploaded to your servers?", a: "No. All processing happens locally in your browser. Your photos never leave your device, ensuring complete privacy and security." },
  { q: "Why doesn't my photo have GPS data?", a: "Photos may lack GPS data if location services were disabled, the image was edited and metadata was stripped, the camera had no GPS, or the image was downloaded from social media, which often removes location data." },
  { q: "How accurate are the GPS coordinates?", a: "Accuracy depends on the device that captured the photo. Modern smartphones typically provide accuracy within 5–10 meters, and professional cameras with GPS modules can be even more accurate." },
  { q: "How do I identify the location from a photo?", a: "Use the original file, not a copy from a social app. Drop it into the GPS Finder above: if the photo still contains GPS EXIF data, the coordinates are read in your browser and shown on a map. If the metadata was stripped, the location cannot be recovered from the file." },
  { q: "Can you tell where a photo was taken without GPS data?", a: "Not from the file itself. Without stored coordinates there is nothing to read, and we do not guess locations from image content. Check for the original camera file, or add the location yourself if you know it." },
];

const exifViewerFaqs: Array<{ q: string; a: string }> = [
  {
    q: "What is EXIF data in a photo?",
    a: "EXIF (Exchangeable Image File Format) is an international metadata standard that records camera settings, exposure values, date and time stamps, image dimensions, and GPS coordinates directly inside digital image files.",
  },
  {
    q: "Are my photos uploaded to your servers when using the EXIF Viewer?",
    a: "No. All file reading, metadata parsing, and analysis happen locally in your web browser using JavaScript. Your images are never transmitted to any server, keeping personal photos and location details 100% confidential.",
  },
  {
    q: "Can I view EXIF metadata from iPhone HEIC photos?",
    a: "Yes. FreeGeoTagger automatically parses HEIC and HEIF photos locally in your browser, extracting camera hardware details, computational photography tags, and GPS coordinates without requiring manual conversion.",
  },
  {
    q: "Why does my photo have no EXIF data?",
    a: "Photos may lack EXIF data if they were downloaded from social media platforms (such as Facebook, Instagram, or Twitter) or sent through chat apps (like WhatsApp), which automatically strip metadata to protect privacy and reduce file sizes.",
  },
  {
    q: "How do I edit or add GPS data to a photo after viewing it?",
    a: "You can click the 'Geotag This Photo' button to open FreeGeoTagger's free geotagging tool, where you can place a pin on an interactive map or search any address to embed new coordinates into the photo.",
  },
  {
    q: "What is the difference between the EXIF Viewer and GPS Finder?",
    a: "The GPS Finder focuses specifically on extracting location coordinates to show capture spots on a map. The EXIF Viewer provides a comprehensive technical breakdown of all camera settings, exposure values, lens data, timestamps, and dimensions in addition to GPS data.",
  },
];

const exifViewerContentHtml = `
<h1>EXIF Viewer – Check Photo Metadata and GPS Location</h1>
<p>FreeGeoTagger's free online <strong>EXIF Viewer</strong> lets you inspect complete technical metadata embedded within digital photographs directly in your web browser. Discover camera hardware make and model, optical lens specifications, focal length, aperture f-stop, shutter speed, ISO sensitivity, capture timestamps, color space profiles, and embedded GPS coordinates with <strong>in-browser processing, photos never uploaded and zero server uploads</strong>.</p>
<p>Unlike conventional online metadata viewers that transmit your sensitive family photos, real estate assets, or confidential investigative evidence to third-party web servers, FreeGeoTagger parses EXIF, TIFF, XMP, and IPTC headers strictly in-memory inside your device's browser sandbox. Your pictures are never uploaded, stored, logged, or indexed by any remote server.</p>

<h2>How to View Photo EXIF Metadata in 3 Simple Steps</h2>
<ol>
<li><strong>Select or drop your photo</strong> — Drag and drop any JPG, PNG, WebP, or HEIC image into the dropzone, or click the file picker to browse images from your desktop computer or mobile phone.</li>
<li><strong>Instant client-side extraction</strong> — The browser parses image file header segments (APP1, ExifIFD, GPSInfoIFD, InteroperabilityIFD) instantly using JavaScript without generating any network upload traffic.</li>
<li><strong>Analyze, inspect and export</strong> — Review camera exposure settings, view GPS coordinates on an interactive OpenStreetMap view, copy formatted DMS coordinates, or export the raw tag inventory as a structured JSON document.</li>
</ol>

<h2>What Is EXIF Data in Digital Photography?</h2>
<p>EXIF stands for <strong>Exchangeable Image File Format</strong>, a global technical specification established by JEITA (Japan Electronics and Information Technology Industries Association) and CIPA. First introduced in 1995 and maintained through modern standards like EXIF 2.32, the standard defines how digital cameras, smartphones, drones, and scanners encapsulate capture metadata directly within image file containers.</p>
<p>When your camera captures an exposure, the onboard image processor records optical telemetry from the lens sensors, ambient metering arrays, internal chronometers, and GPS satellite receivers into standardized Image File Directory (IFD) structures. This metadata travels with the photograph across storage drives, editing workflows, and digital asset management systems.</p>

<h2>Comprehensive Structured Metadata Breakdown</h2>
<p>FreeGeoTagger organizes complex raw binary tags into clean, human-readable functional categories so photographers, researchers, and privacy-conscious users can quickly find the exact attributes they need:</p>

<h3>1. Camera Hardware &amp; Optics</h3>
<ul>
<li><strong>Camera Manufacturer (Make):</strong> Identifies the camera company (e.g., Canon, Nikon, Sony, Apple, Fujifilm, Leica).</li>
<li><strong>Camera Model:</strong> Precise body name and revision (e.g., Sony Alpha A7 IV, iPhone 15 Pro, Canon EOS R5).</li>
<li><strong>Lens Model:</strong> Identifies the mounted optical lens, focal range, and maximum aperture (e.g., FE 24-70mm F2.8 GM II).</li>
<li><strong>Focal Length:</strong> The physical focal length in millimeters used for the shot, alongside the 35mm sensor equivalent comparison.</li>
<li><strong>Lens Serial Number:</strong> Unique manufacturing identification number embedded by professional glass manufacturers.</li>
</ul>

<h3>2. Exposure &amp; Capture Settings</h3>
<ul>
<li><strong>Aperture (F-Number):</strong> Optical iris opening diameter (e.g., f/1.8, f/2.8, f/8.0), dictating depth of field and light throughput.</li>
<li><strong>Shutter Speed (Exposure Time):</strong> Sensor exposure duration in fractions of a second (e.g., 1/250s, 1/1000s, 30s bulb).</li>
<li><strong>ISO Sensitivity:</strong> Sensor signal gain and amplification rating (e.g., ISO 100, ISO 800, ISO 6400).</li>
<li><strong>Exposure Bias:</strong> Intentional exposure compensation applied in EV steps (e.g., +0.3 EV, -1.0 EV).</li>
<li><strong>Metering Mode:</strong> Evaluative, spot, center-weighted average, or multi-zone luminance analysis algorithm.</li>
<li><strong>Flash State:</strong> Indicates whether an electronic strobe or LED fill light was triggered, including red-eye reduction status.</li>
<li><strong>White Balance:</strong> Automatic white balance algorithm or manual color temperature preset (e.g., Daylight, Shade, Tungsten).</li>
</ul>

<h3>3. Image Geometry &amp; Display Metrics</h3>
<ul>
<li><strong>Pixel Dimensions:</strong> Native width and height expressed in total horizontal and vertical pixel grids.</li>
<li><strong>Megapixel Resolution:</strong> True optical resolution computed from width and height (e.g., 24.2 MP, 48.0 MP).</li>
<li><strong>Aspect Ratio:</strong> Normalized frame proportions (e.g., 3:2 standard 35mm, 4:3 smartphone/micro four-thirds, 16:9 widescreen).</li>
<li><strong>Color Space:</strong> Color gamut mapping standard, such as sRGB IEC61966-2.1 or Display P3 wide gamut.</li>
<li><strong>Orientation:</strong> EXIF rotation matrix flag (Top-Left, Right-Top, etc.) directing display viewers how to orient vertical captures.</li>
</ul>

<h3>4. Geolocation &amp; Spatial Telemetry</h3>
<ul>
<li><strong>Latitude &amp; Longitude:</strong> High-precision geographic coordinates formatted in both Decimal Degrees (DD) and Degrees, Minutes, Seconds (DMS).</li>
<li><strong>Hemisphere References:</strong> North/South and East/West coordinate hemisphere indicators.</li>
<li><strong>Altitude:</strong> Height above or below mean sea level calculated from satellite trilateration.</li>
<li><strong>Map Visualization:</strong> Interactive OpenStreetMap integration showing the capture location pinpoint with direct Google Maps navigation links.</li>
</ul>

<h3>5. Timestamps &amp; Chronology</h3>
<ul>
<li><strong>Date &amp; Time Original:</strong> Exact moment the shutter was pressed and photons struck the sensor.</li>
<li><strong>Subsecond Precision:</strong> Millisecond fractions enabling forensic synchronization across high-speed burst sequences.</li>
<li><strong>Modification Timestamp:</strong> Records when software or editors last altered file attributes.</li>
</ul>

<h3>6. Software &amp; Technical Attributes</h3>
<ul>
<li><strong>Firmware &amp; Software:</strong> In-camera operating system version or desktop software used to process the image (e.g., Adobe Photoshop, Lightroom, Capture One).</li>
<li><strong>File Size &amp; Compression:</strong> Exact byte length and compression format (Baseline DCT JPEG, Deflate PNG, Lossless VP8X WebP).</li>
<li><strong>Copyright &amp; Artist:</strong> IPTC/EXIF rights declarations identifying the photographer, creator organization, and legal copyright notices.</li>
</ul>

<h2>EXIF Tag Technical Specification Reference</h2>
<p>The following table details key EXIF 2.32 standard tag identifiers, hexadecimal memory IDs, data types, and typical field representations parsed by our viewer engine:</p>
<table>
<thead>
<tr>
<th>Tag Name</th>
<th>Hex ID</th>
<th>IFD Directory</th>
<th>Data Format</th>
<th>Sample Value</th>
<th>Description</th>
</tr>
</thead>
<tbody>
<tr>
<td>Make</td>
<td>0x010F</td>
<td>0th IFD</td>
<td>ASCII</td>
<td>Sony</td>
<td>Manufacturer of recording equipment</td>
</tr>
<tr>
<td>Model</td>
<td>0x0110</td>
<td>0th IFD</td>
<td>ASCII</td>
<td>ILCE-7M4</td>
<td>Model name or number of camera body</td>
</tr>
<tr>
<td>ExposureTime</td>
<td>0x829A</td>
<td>Exif IFD</td>
<td>Rational</td>
<td>1/500 sec</td>
<td>Exposure duration in fractional seconds</td>
</tr>
<tr>
<td>FNumber</td>
<td>0x829D</td>
<td>Exif IFD</td>
<td>Rational</td>
<td>f/2.8</td>
<td>Lens focal aperture ratio</td>
</tr>
<tr>
<td>ISOSpeedRatings</td>
<td>0x8827</td>
<td>Exif IFD</td>
<td>Short</td>
<td>400</td>
<td>ISO photographic speed rating</td>
</tr>
<tr>
<td>DateTimeOriginal</td>
<td>0x9003</td>
<td>Exif IFD</td>
<td>ASCII</td>
<td>2026:09:12 14:32:10</td>
<td>Date and time when image was captured</td>
</tr>
<tr>
<td>FocalLength</td>
<td>0x920A</td>
<td>Exif IFD</td>
<td>Rational</td>
<td>35.0 mm</td>
<td>Actual focal length of lens</td>
</tr>
<tr>
<td>LensModel</td>
<td>0xA434</td>
<td>Exif IFD</td>
<td>ASCII</td>
<td>FE 35mm F1.4 GM</td>
<td>Complete commercial model designation of lens</td>
</tr>
<tr>
<td>GPSLatitude</td>
<td>0x0002</td>
<td>GPS IFD</td>
<td>Rational[3]</td>
<td>40/1, 46/1, 588/100</td>
<td>Latitude in degrees, minutes, and seconds</td>
</tr>
<tr>
<td>GPSLongitude</td>
<td>0x0004</td>
<td>GPS IFD</td>
<td>Rational[3]</td>
<td>73/1, 58/1, 235/100</td>
<td>Longitude in degrees, minutes, and seconds</td>
</tr>
<tr>
<td>GPSAltitude</td>
<td>0x0006</td>
<td>GPS IFD</td>
<td>Rational</td>
<td>154/10 m</td>
<td>Altitude measurement above sea level</td>
</tr>
</tbody>
</table>

<h2>Why Inspect EXIF Metadata? Practical Real-World Applications</h2>
<p>Examining image metadata serves crucial functions across modern digital photography, legal compliance, and web privacy:</p>
<ul>
<li><strong>Photographic Skill Development:</strong> Inspect the exact camera configurations behind striking shots. Review shutter speeds in sports photography, apertures in portrait bokeh, or ISO settings in night astrophotography to hone your own shooting skills.</li>
<li><strong>Digital Asset Management:</strong> Ensure batch export catalogs contain accurate copyright notices, artist names, and creation timestamps before syndicating imagery across media agencies.</li>
<li><strong>Real Estate &amp; Insurance Documentation:</strong> Validate that listing and damage photos were captured on the exact dates and geographic locations claimed, preventing fraudulent or outdated asset submissions.</li>
<li><strong>Privacy Protection &amp; Security Audits:</strong> Verify whether photos taken around your home, workplace, or children's schools contain sensitive embedded GPS coordinates before posting to forums, marketplaces, or personal portfolios. If sensitive location markers are found, use our comprehensive guide to <a href="/blog/how-to-remove-gps-data-from-photos">strip GPS metadata safely</a>.</li>
</ul>

<h2>Why Do Some Photos Have No EXIF Data?</h2>
<p>If you upload an image and our viewer displays an empty metadata notice, several common scenarios explain the absence of EXIF records:</p>
<ul>
<li><strong>Social Media Sanitization:</strong> Networks like Facebook, Instagram, Twitter/X, and WhatsApp automatically scrub all EXIF, IPTC, and GPS tags upon upload to reduce bandwidth loads and protect user privacy. Downloaded images from these networks rarely retain original capture tags.</li>
<li><strong>Screenshots &amp; Screen Captures:</strong> Images captured using operating system screen grab tools (such as Windows Snipping Tool or macOS Grab) create synthetic raster buffers that do not originate from optical camera sensors and therefore contain no EXIF hardware blocks.</li>
<li><strong>Privacy-Conscious Camera Settings:</strong> Modern iOS and Android operating systems permit users to disable location services for camera applications, resulting in images that lack GPS headers while preserving exposure metrics.</li>
<li><strong>Editing Software Export Presets:</strong> Export settings in applications like Photoshop or Lightroom frequently enable 'Strip Metadata' or 'Export for Web' by default to optimize file transfer sizes.</li>
</ul>

<h2>Essential Next Steps: Geotag, View, or Clean Your Photos</h2>
<p>Depending on what you discover in your photo's EXIF records, FreeGeoTagger provides complete browser-based solutions:</p>
<ul>
<li><strong>Missing or Incorrect GPS Data?</strong> Use our primary <a href="/">Free Photo Geotagger</a> to place a pinpoint on an interactive map or search any address to inject verified coordinates into your photos.</li>
<li><strong>Want to Inspect Location Coordinates Exclusively?</strong> Check out our dedicated <a href="/gps-finder">GPS Photo Finder</a> to visualize geographical coordinates with zero distraction.</li>
<li><strong>Need to Remove Sensitive Location Markers?</strong> Read our comprehensive tutorial on <a href="/blog/how-to-remove-gps-data-from-photos">how to remove GPS data from photos</a> before sharing your files on public forums or classified ads.</li>
<li><strong>Managing Large Photo Libraries?</strong> Discover batch geotagging workflows with our guide on <a href="/batch-geotag-photos">how to bulk geotag photos</a> efficiently.</li>
</ul>

<h2>Frequently Asked Questions</h2>
${exifViewerFaqs.map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`).join("\n")}
`.trim();


const removeGpsFaqs: Array<{ q: string; a: string }> = [
  {
    q: "Does removing GPS data reduce the visual quality of my photo?",
    a: "No. When using 'Remove GPS Only', FreeGeoTagger specifically clears the GPS Image File Directory (IFD) inside the EXIF header while leaving pixel data untouched. In 'Strip All Metadata' mode, standard high-quality re-encoding preserves full optical fidelity.",
  },
  {
    q: "What is the difference between removing GPS and stripping all metadata?",
    a: "Removing GPS specifically strips location coordinates, altitude, and satellite timestamps while keeping camera settings (aperture, shutter speed, ISO, lens). Stripping all metadata removes everything, including camera model and capture dates, for maximum anonymity.",
  },
  {
    q: "Are my photos uploaded to your server when removing GPS?",
    a: "No. All file reading, EXIF table parsing, GPS stripping, and binary verification occur 100% in your local browser memory using JavaScript and Web APIs. Your images are never transmitted over the network.",
  },
  {
    q: "Can I remove GPS from iPhone HEIC photos?",
    a: "Yes. FreeGeoTagger converts HEIC photos to standard JPEG directly in your browser, removes the GPS coordinates, and allows you to download a clean, universally compatible JPEG.",
  },
  {
    q: "How do I know the GPS data is actually gone?",
    a: "FreeGeoTagger performs an automated post-removal binary verification check on the output file before presenting the download. The tool inspects the freshly generated buffer to guarantee zero GPS tags remain.",
  },
  {
    q: "Can I add new GPS coordinates after removing old ones?",
    a: "Yes. If your photo had wrong coordinates, you can use our free Geotag Photos tool to embed accurate coordinates or search any location worldwide.",
  },
];

const removeGpsContentHtml = `
<h1>Remove GPS Location from Photos</h1>
<p>FreeGeoTagger's free online <strong>Remove GPS Tool</strong> lets you strip embedded latitude, longitude, altitude, and satellite tracking coordinates from photographs directly in your web browser. Safeguard your home address, daily routines, and family privacy before sharing photos online with <strong>in-browser processing and zero server uploads</strong>.</p>
<p>Unlike generic online scrubbers that force you to upload your sensitive pictures to remote cloud databases, FreeGeoTagger cleans EXIF, TIFF, XMP, and IPTC headers strictly in-memory on your personal device. Your original photographs are never uploaded, stored, logged, or indexed by any remote server.</p>

<h2>How to Remove GPS Data from Photos in 3 Simple Steps</h2>
<ol>
<li><strong>Select or drop your photo</strong> — Drag and drop any JPG, PNG, WebP, or HEIC image into the dropzone, or click to browse files from your computer or phone.</li>
<li><strong>Choose your privacy mode</strong> — Select <em>Remove GPS Only</em> to retain your professional camera exposure settings (aperture, ISO, shutter speed) or choose <em>Strip All Metadata</em> for total anonymity.</li>
<li><strong>Verify and download clean copy</strong> — Our engine strips the metadata and runs an automated in-browser verification check, guaranteeing zero GPS tags remain before you download.</li>
</ol>

<h2>The Hidden Privacy Risks of Embedded Geotags</h2>
<p>Modern mobile phones (iPhones and Android devices) and smart cameras automatically embed high-precision geolocation metadata into every picture you take when Location Services are enabled. Under the international EXIF 2.32 standard, this spatial telemetry includes:</p>
<ul>
<li><strong>Exact Latitude &amp; Longitude Coordinates:</strong> Pinpoint positioning typically accurate to within 5 to 10 meters of where you stood.</li>
<li><strong>Hemisphere Indicators &amp; Direction:</strong> North/South and East/West markers plus lens compass orientation showing exactly which way your camera was facing.</li>
<li><strong>Altitude &amp; Elevation:</strong> Precise vertical height above or below sea level calculated from satellite trilateration.</li>
<li><strong>UTC Fix Timestamps:</strong> Exact atomic clock satellite fix times recording the chronological moment the capture occurred.</li>
<li><strong>Device Provenance:</strong> Hardware manufacturer, camera model name, unique serial numbers, and firmware versions.</li>
</ul>
<p>When you share these unaltered images across classified marketplaces (e.g., Craigslist, eBay, OfferUp), community message boards, social media feeds, or professional portfolios, anyone can inspect the file headers and discover the exact geographical location of your residence, private workplace, storage facilities, or children's schools.</p>

<h2>Two Tested Removal Strategies: GPS Only vs. Full Metadata Strip</h2>
<p>In strict compliance with Section 29 of our engineering standards, FreeGeoTagger provides two distinct, transparent, and tested metadata cleansing options:</p>

<h3>Option 1: Remove GPS Location Only (Recommended for Photographers)</h3>
<p>This targeted method purges strictly the GPS Image File Directory (GPS IFD table). It clears all coordinate pairs, altitude measurements, and satellite timestamps while completely preserving your valuable camera optics and capture attributes:</p>
<ul>
<li><strong>Coordinates (GPSLatitude, GPSLongitude):</strong> Completely deleted and verified absent.</li>
<li><strong>Elevation (GPSAltitude, GPSAltitudeRef):</strong> Completely wiped.</li>
<li><strong>Satellite Timestamps (GPSTimeStamp, GPSDateStamp):</strong> Completely removed.</li>
<li><strong>Camera Settings (Aperture, Shutter Speed, ISO, Lens):</strong> 100% PRESERVED.</li>
<li><strong>Creation Date (DateTimeOriginal):</strong> 100% PRESERVED.</li>
</ul>
<p>This allows professional and enthusiast photographers to share high-resolution portfolio images on photography platforms (like Flickr or 500px) showing their camera craft without exposing private residential locations.</p>

<h3>Option 2: Strip All Metadata (Maximum Privacy &amp; Anonymity)</h3>
<p>This complete sanitization process purges all metadata containers from the image container. It wipes EXIF, TIFF, XMP, IPTC, maker notes, and user comment blocks, creating a pure raster image buffer with zero hardware provenance or temporal tracking. It is the gold standard for investigative journalists, legal whistleblowers, and privacy advocates.</p>

<h2>Comparison of Removal Modes</h2>
<table>
<thead>
<tr>
<th>Metadata Category</th>
<th>Original Photo</th>
<th>Remove GPS Only</th>
<th>Strip All Metadata</th>
</tr>
</thead>
<tbody>
<tr>
<td>Latitude &amp; Longitude</td>
<td>Embedded (40.7128° N, 74.0060° W)</td>
<td>Removed (Verified Clean)</td>
<td>Removed (Verified Clean)</td>
</tr>
<tr>
<td>Altitude &amp; Elevation</td>
<td>Embedded (154m)</td>
<td>Removed</td>
<td>Removed</td>
</tr>
<tr>
<td>Compass Direction</td>
<td>Embedded (180° S)</td>
<td>Removed</td>
<td>Removed</td>
</tr>
<tr>
<td>Camera Make &amp; Model</td>
<td>Sony A7 IV / iPhone 15</td>
<td>Preserved</td>
<td>Removed</td>
</tr>
<tr>
<td>Exposure (Aperture, ISO, Shutter)</td>
<td>f/2.8, ISO 100, 1/500s</td>
<td>Preserved</td>
<td>Removed</td>
</tr>
<tr>
<td>Original Capture Date</td>
<td>2026-09-12 14:30:00</td>
<td>Preserved</td>
<td>Removed</td>
</tr>
<tr>
<td>Color Space &amp; Resolution</td>
<td>sRGB, Full Res</td>
<td>Preserved (Lossless)</td>
<td>Preserved (Lossless)</td>
</tr>
</tbody>
</table>

<h2>Why Client-Side Local Processing Matters</h2>
<p>Many online metadata scrubbers claim to protect your privacy, yet require you to upload your files to their remote web servers. Uploading sensitive personal photos to a third-party server to 'remove location data' creates severe security contradictions:</p>
<ul>
<li><strong>Server Data Retention:</strong> Remote cloud servers can store, cache, or log your uploaded photos, retaining the very location data you intended to delete.</li>
<li><strong>IP Address Corroboration:</strong> Web server access logs capture your IP address alongside incoming image uploads, technically associating your identity with the photo's embedded GPS pin.</li>
<li><strong>Image Recompression:</strong> Many server-side tools aggressively compress images during server round-trips, causing unwanted compression artifacts and color shifts.</li>
</ul>
<p>FreeGeoTagger eliminates these risks by executing all operations in your web browser's local sandbox using JavaScript FileReader and Web APIs. Your images are parsed, cleansed, and verified in your computer's RAM. No packets containing your image data ever cross the network.</p>

<h2>Automated Post-Removal Programmatic Verification</h2>
<p>How can you be certain that location tags were truly eliminated? FreeGeoTagger incorporates an automated post-removal binary verification check built directly into the processing pipeline. Immediately after the cleaned image buffer is generated, our engine re-parses the binary headers using client-side EXIF inspection. The download action is unlocked only when the verification check confirms that zero GPS tags exist in the output file.</p>

<h2>Essential Next Steps &amp; Related Privacy Tools</h2>
<p>Depending on your photography and privacy needs, FreeGeoTagger provides comprehensive browser-based solutions:</p>
<ul>
<li><strong>Need to Add Accurate Coordinates Instead?</strong> Use our primary <a href="/">Free Geotagging Tool</a> to place a pin on an interactive map or search any address to embed verified coordinates.</li>
<li><strong>Want to Inspect All Metadata First?</strong> Use our <a href="/exif-viewer">EXIF Viewer</a> to inspect full camera optics, shutter counts, and GPS tags before making alterations.</li>
<li><strong>Want to Check Current Location on a Map?</strong> Explore our dedicated <a href="/gps-finder">GPS Photo Finder</a> to see where your pictures were captured.</li>
<li><strong>Detailed Operating System Tutorials:</strong> Read our comprehensive guide on <a href="/blog/how-to-remove-gps-data-from-photos">how to remove GPS data from photos</a> across iPhone, Android, Windows, and Mac.</li>
</ul>

<h2>Frequently Asked Questions</h2>
${removeGpsFaqs.map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`).join("\n")}

<h2>How to remove GPS location from photos</h2>
<ol><li>Add your photo (JPG, PNG, WebP or HEIC, up to 20 MB). It is read in your browser and never uploaded.</li><li>Choose Remove GPS Only to strip just the location, or Strip All Metadata to remove camera and date information too.</li><li>Download the cleaned copy. The tool re-reads the output and verifies no GPS tags remain. Your original is unchanged.</li></ol>
<p>This tool cleans one photo at a time, so the verification check runs on every file.</p>
<h2>What gets removed and what stays</h2>
<p>For JPEG in Remove GPS Only mode, only the GPS section of the EXIF header is cleared; camera, settings, date taken and orientation stay, and pixels are not re-encoded. Strip All Metadata removes the whole EXIF header. PNG and WebP are re-encoded through a canvas, removing all metadata; HEIC is converted to JPG first. Afterwards, <a href="/exif-viewer">check that the location is gone</a>.</p>
<h2>Why remove location before sharing</h2>
<p>A geotag is precise to a few metres: home address, routine, a child's school, items listed for sale. New to the concept? Start with <a href="/what-is-geotagging">what geotagging is</a>.</p>
<h2>Don't assume an app strips it</h2>
<p>Some apps remove metadata on upload and some keep it, especially for files sent as documents. Check the actual file with <a href="/gps-finder">find where a photo was taken</a>.</p>
<h2>Remove location on iPhone or Android</h2>
<p>Full device steps: <a href="/blog/how-to-remove-gps-data-from-photos">remove location on iPhone or Android</a>.</p>
<h2>How this compares to other GPS removers</h2>
<table><thead><tr><th></th><th>FreeGeoTagger</th><th>Jimpl</th><th>Geotagr</th></tr></thead><tbody>
<tr><td>Where processing happens</td><td>In your browser, no upload</td><td>Photo is uploaded to their server</td><td>Check their site</td></tr>
<tr><td>Several photos at once</td><td>One at a time, verified each time</td><td>Check their site</td><td>Check their site</td></tr>
<tr><td>Free use</td><td>Free, no account, no daily cap</td><td>Free</td><td>Free plan 10 per day; Pro $9/month</td></tr>
<tr><td>Also views EXIF</td><td>Yes</td><td>Yes, since 2010</td><td>Check their site</td></tr></tbody></table>
<p>Competitor facts from December 9, 2026 research. Need a location instead? <a href="/">Add a different location instead</a>.</p>

`.trim();


const coordinateConverterFaqs: Array<{ q: string; a: string }> = [
  {
    q: "What is the difference between Decimal Degrees (DD) and DMS?",
    a: "Decimal Degrees (DD) express latitude and longitude as simple decimal numbers (e.g. 37.774929, -122.419416), where positive numbers indicate North/East and negative numbers indicate South/West. Degrees, Minutes, Seconds (DMS) breaks coordinates into angular units (e.g. 37° 46' 29.74\" N, 122° 25' 09.90\" W), where 1 degree equals 60 minutes, and 1 minute equals 60 seconds.",
  },
  {
    q: "How many decimal places do I need for accurate GPS coordinates?",
    a: "Four decimal places gives accuracy of approximately 11 meters (street or neighborhood level). Five decimal places achieves 1.1 meters (identifying a specific driveway or tree). Six decimal places reaches 11 centimeters (sub-meter pinpointing used by modern smartphones and cameras). Seven or eight decimal places represents millimeter accuracy, typically unnecessary for civilian photo geotagging.",
  },
  {
    q: "How do I convert Google Maps coordinates into DMS?",
    a: "Right-click any point in Google Maps and click on the coordinates at the top of the context menu to copy them (e.g. 40.7128, -74.0060). Paste them into our Smart Coordinate Parser box above, and the tool will instantly convert them into Degrees Minutes Seconds (DMS), Degrees Decimal Minutes (DDM), and Geohash.",
  },
  {
    q: "How are GPS coordinates stored inside photo EXIF tags?",
    a: "Digital cameras and smartphones store coordinates inside the EXIF GPS IFD block as three rational numbers (degrees/1, minutes/1, seconds/100) paired with reference tags: GPSLatitudeRef ('N' or 'S') and GPSLongitudeRef ('E' or 'W'). You can use our tool to convert any decimal coordinate into the exact DMS fractions required by EXIF standards.",
  },
  {
    q: "Can I use these converted coordinates to geotag my photos?",
    a: "Yes! Once you find or convert your desired coordinates, click the 'Geotag Photos with These Coordinates' button. This opens our free photo geotagging tool with your exact latitude and longitude pre-loaded, ready to embed into JPG, PNG, WebP, or HEIC photos.",
  },
  {
    q: "Does converting coordinates send my location to any external servers?",
    a: "No. All coordinate conversions (DD, DMS, DDM, Geohash, and distance calculations) execute 100% locally in your browser using client-side JavaScript. If you search for an address, the query is proxied through our privacy-safe server cache which never logs IP addresses, queries, or user identities.",
  },
];

const coordinateConverterContentHtml = `
<h1>GPS Coordinate Converter: DMS ⇄ Decimal Degrees</h1>
<p>FreeGeoTagger's free online <strong>GPS Coordinate Converter</strong> provides instant, high-precision conversion between <strong>Decimal Degrees (DD)</strong>, <strong>Degrees Minutes Seconds (DMS)</strong>, <strong>Degrees Decimal Minutes (DDM)</strong>, and <strong>Base32 Geohash</strong>. Inspect any global coordinate on an interactive Leaflet map, parse messy coordinate strings automatically, and transfer verified coordinates directly into our photo geotagging engine with zero server uploads.</p>
<p>Whether you are copying coordinates from Google Maps, cross-referencing aerial drone surveys, preparing listing assets for real estate portals, or writing EXIF geolocation tags to photography archives, our tool provides seamless format transformation with mathematical precision.</p>

<h2>Supported GPS Coordinate Notations</h2>
<ul>
<li><strong>Decimal Degrees (DD):</strong> Standard notation for web mapping engines, GIS software (ArcGIS, QGIS), and software development (e.g. <code>37.774929, -122.419416</code>). Positive numbers indicate North and East; negative numbers indicate South and West.</li>
<li><strong>Degrees, Minutes, Seconds (DMS):</strong> The traditional astronomical sexagesimal standard (e.g. <code>37° 46' 29.74" N, 122° 25' 09.90" W</code>). This is the exact rational format mandated by the international EXIF 2.32 standard for camera image headers.</li>
<li><strong>Degrees Decimal Minutes (DDM):</strong> The official standard for aeronautical charts, nautical GPS navigation, and maritime charting (e.g. <code>37° 46.4957' N, 122° 25.1650' W</code>).</li>
<li><strong>Geohash:</strong> Interleaved hierarchical spatial index that encodes two-dimensional coordinates into a short alphanumeric string (e.g. <code>9q8yyk8y</code>), ideal for spatial database caching.</li>
</ul>

<h2>Universal Smart Coordinate Parser</h2>
<p>You do not need to clean or reformat coordinates before pasting them into FreeGeoTagger. Our universal parser auto-detects and extracts valid spatial coordinates from diverse inputs:</p>
<ul>
<li>Standard decimal coordinates: <code>37.774929, -122.419416</code> or <code>37.774929 -122.419416</code></li>
<li>Google Maps URLs: <code>https://www.google.com/maps/@37.774929,-122.419416,17z</code> or <code>https://maps.google.com/?q=37.774929,-122.419416</code></li>
<li>OpenStreetMap URLs: <code>https://www.openstreetmap.org/#map=16/37.774929/-122.419416</code></li>
<li>Sexagesimal DMS strings with unicode symbols: <code>37° 46' 29.74" N, 122° 25' 09.90" W</code></li>
<li>Unsigned DMS with hemisphere prefixes: <code>N 37 46 29.74, W 122 25 09.90</code></li>
<li>Nautical DDM formats: <code>37° 46.4957' N, 122° 25.1650' W</code></li>
<li>Base32 Geohash codes: <code>9q8yyk8y</code></li>
</ul>

<h2>Conversion Mathematics &amp; Step-by-Step Formulas</h2>
<p>The mathematical relationships governing WGS84 angular coordinate representations are straightforward:</p>

<h3>Converting DMS to Decimal Degrees</h3>
<pre>DD = (Degrees + (Minutes / 60) + (Seconds / 3600)) * (Direction in ['S', 'W'] ? -1 : 1)</pre>
<p><strong>Example:</strong> Convert <code>40° 42' 46.02" N</code>:<br />
40 + (42 / 60) + (46.02 / 3600) = 40 + 0.7000 + 0.012783 = <strong>40.712783°</strong></p>

<h3>Converting Decimal Degrees to DMS</h3>
<ol>
<li>Take the absolute value of the decimal coordinate. If original was negative, direction is South (for latitude) or West (for longitude).</li>
<li>The whole number component is the <strong>Degrees</strong>.</li>
<li>Multiply the remaining fractional component by 60. The whole number component of this result is the <strong>Minutes</strong>.</li>
<li>Multiply the remaining fractional minute by 60. This result is the <strong>Seconds</strong>.</li>
</ol>

<h2>Coordinate Precision &amp; Ground Resolution Table</h2>
<p>Because the circumference of the Earth along meridians is approximately 40,007 kilometers, each degree of latitude represents approximately 111.32 kilometers (69.17 miles). The table below outlines how decimal place counts translate to physical ground distance:</p>
<table>
<thead>
<tr>
<th>Decimal Places</th>
<th>Degree Precision</th>
<th>Equatorial Ground Resolution</th>
<th>Common Use Case</th>
</tr>
</thead>
<tbody>
<tr>
<td>1 (0.1)</td>
<td>0.1°</td>
<td>~11.1 kilometers (6.9 miles)</td>
<td>Large metropolitan area</td>
</tr>
<tr>
<td>2 (0.01)</td>
<td>0.01°</td>
<td>~1.11 kilometers (0.69 miles)</td>
<td>Town or village boundary</td>
</tr>
<tr>
<td>3 (0.001)</td>
<td>0.001°</td>
<td>~111 meters (364 feet)</td>
<td>Agricultural field or large estate</td>
</tr>
<tr>
<td>4 (0.0001)</td>
<td>0.0001°</td>
<td>~11.1 meters (36.4 feet)</td>
<td>Individual property parcel or street address</td>
</tr>
<tr>
<td>5 (0.00001)</td>
<td>0.00001°</td>
<td>~1.11 meters (3.64 feet)</td>
<td>Smartphone GPS accuracy (Ideal for photo geotagging)</td>
</tr>
<tr>
<td>6 (0.000001)</td>
<td>0.000001°</td>
<td>~11.1 centimeters (4.37 inches)</td>
<td>Surveying, drone photography, construction milestones</td>
</tr>
<tr>
<td>7 (0.0000001)</td>
<td>0.0000001°</td>
<td>~1.11 centimeters (0.44 inches)</td>
<td>Geodetic surveying, structural drift monitoring</td>
</tr>
</tbody>
</table>

<h2>How GPS Coordinates are Encoded in EXIF Photo Metadata</h2>
<p>Under the EXIF 2.32 standard for digital still cameras (JEITA CP-3451D), GPS coordinates are not recorded as raw decimal numbers. Instead, they are stored inside the <strong>GPS IFD</strong> segment as rational arrays paired with hemisphere flags:</p>
<ul>
<li><strong>Tag 0x0001 (GPSLatitudeRef):</strong> 'N' for Northern Hemisphere, 'S' for Southern Hemisphere.</li>
<li><strong>Tag 0x0002 (GPSLatitude):</strong> Three unsigned rational fractions representing degrees, minutes, and seconds: <code>[[deg, 1], [min, 1], [sec*100, 100]]</code>.</li>
<li><strong>Tag 0x0003 (GPSLongitudeRef):</strong> 'E' for Eastern Hemisphere, 'W' for Western Hemisphere.</li>
<li><strong>Tag 0x0004 (GPSLongitude):</strong> Three unsigned rational fractions representing degrees, minutes, and seconds: <code>[[deg, 1], [min, 1], [sec*100, 100]]</code>.</li>
</ul>

<h2>Related Free Geotagging Tools &amp; Resources</h2>
<ul>
<li><strong>Add GPS to Photos:</strong> Use our primary <a href="/">Free Photo Geotagger</a> to inject these converted coordinates directly into your JPG, PNG, WebP, or HEIC files.</li>
<li><strong>Inspect Stored Geotags:</strong> Check coordinates embedded in existing photos using our <a href="/gps-finder">GPS Photo Finder</a>.</li>
<li><strong>Inspect All Camera Settings:</strong> Analyze shutter speed, ISO, aperture, and lens metrics in our <a href="/exif-viewer">Online EXIF Viewer</a>.</li>
<li><strong>Protect Your Privacy:</strong> Strip location tags before sharing images publicly with our <a href="/remove-gps-from-photo">Remove GPS from Photo</a> tool.</li>
<li><strong>Batch Geotagging:</strong> Process multiple images with group coordinates or CSV sheets using our <a href="/batch-geotag-photos">Batch Geotag Photos</a> tool.</li>
<li><strong>In-Depth Technical Guide:</strong> Read our comprehensive tutorial on <a href="/blog/what-is-exif-gps-metadata">what EXIF GPS metadata is and how it works</a>.</li>
</ul>

<h2>Frequently Asked Questions</h2>
${coordinateConverterFaqs.map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`).join("\n")}
`.trim();



const batchGeotagFaqs = [
  {
    q: "How many photos can I batch geotag at once?",
    a: "FreeGeoTagger processes all images entirely within your browser's local memory, allowing you to comfortably batch geotag 50 to 100+ photos in a single session depending on your device RAM. Because files are never uploaded to a remote server, processing is instantaneous and never uploaded.",
  },
  {
    q: "How does CSV coordinate mapping work?",
    a: "You can upload a simple CSV or TSV spreadsheet containing filenames and matching coordinates (columns: filename, latitude, longitude, and optional altitude/description). FreeGeoTagger automatically maps each row to your loaded photos, assigning unique GPS locations to individual files across your entire batch.",
  },
  {
    q: "Can I assign different locations to different photos in the same batch?",
    a: "Yes! Unlike basic geotaggers that force one single location onto all photos, FreeGeoTagger's batch workflow lets you select specific subsets of images using checkboxes and apply different GPS pins to each group, or use CSV import for per-file precision.",
  },
  {
    q: "Are my photos uploaded to any server during batch processing?",
    a: "No. FreeGeoTagger operates under a strict Zero-Upload Privacy Invariant. Every image decode, EXIF metadata injection, and ZIP archive creation executes purely in your browser's local JavaScript environment. No photos or location data ever leave your device.",
  },
  {
    q: "What image formats are supported in bulk geotagging?",
    a: "We support JPEG (.jpg, .jpeg), PNG, WebP, and Apple HEIC (.heic) files. HEIC photos from iPhones are automatically converted to universally compatible standard JPEG images before GPS tags are embedded.",
  },
  {
    q: "Does bulk geotagging compress or degrade photo quality?",
    a: "For JPEG images, FreeGeoTagger performs direct lossless binary EXIF header injection, preserving 100% of the original pixel data, sensor sharpness, and camera settings. For PNG and WebP, lossless canvas re-encoding is applied.",
  },
];

const batchGeotagContentHtml = `
<h1>Bulk Geotag Photos – Add GPS to Many Photos at Once</h1>
<p>FreeGeoTagger's <strong>Batch Photo Geotagger</strong> provides a high-throughput, privacy-first workflow for adding GPS coordinates to dozens or hundreds of images simultaneously. Designed for real estate professionals, drone operators, GIS surveyors, field contractors, and travel photographers, our tool allows you to assign unified group coordinates, map custom coordinates via CSV spreadsheets, and export cleanly packaged ZIP archives entirely inside your web browser.</p>
<p>Unlike server-side cloud services that limit upload quantities, compress your images, or expose private field photos to remote storage, FreeGeoTagger operates with a strict <strong>Zero-Upload Privacy Invariant</strong>. Your photos never leave your device RAM, guaranteeing maximum data security, client confidentiality, and instantaneous local processing.</p>

<h2>Three High-Efficiency Batch Geotagging Modes</h2>
<p>Every commercial project requires a tailored metadata workflow. FreeGeoTagger supports three flexible bulk tagging methods:</p>
<ul>
<li><strong>Single-Pin Bulk Application:</strong> Upload 20, 50, or 100 photos taken at the same venue, job site, or property listing, drop a single pin on the interactive Leaflet map, and stamp identical GPS EXIF tags onto all files in a single click.</li>
<li><strong>Multi-Group Sub-Batching:</strong> When surveying multiple consecutive locations throughout a day, check specific photo groups in your queue to apply Pin A to Photos 1–10, Pin B to Photos 11–25, and Pin C to Photos 26–50 without resetting your workspace.</li>
<li><strong>Automated CSV Spreadsheet Mapping:</strong> The ultimate professional pipeline. Upload a comma-separated or tab-separated text sheet containing individual filenames and target coordinates. Our matching algorithm automatically pairs each row with loaded images by filename and assigns unique GPS locations across your queue.</li>
</ul>

<h2>CSV Coordinate Import Specification</h2>
<p>Our intelligent CSV parser auto-detects column delimiters (comma, semicolon, tab) and recognizes flexible column header names:</p>
<table>
<thead>
<tr>
<th>Column</th>
<th>Permitted Header Names</th>
<th>Example Value</th>
<th>Status</th>
</tr>
</thead>
<tbody>
<tr>
<td>Filename</td>
<td><code>filename</code>, <code>file</code>, <code>name</code>, <code>photo</code>, <code>image</code></td>
<td><code>IMG_2041.jpg</code></td>
<td>Mandatory</td>
</tr>
<tr>
<td>Latitude</td>
<td><code>latitude</code>, <code>lat</code>, <code>y</code></td>
<td><code>37.774929</code></td>
<td>Mandatory (-90 to +90)</td>
</tr>
<tr>
<td>Longitude</td>
<td><code>longitude</code>, <code>lng</code>, <code>lon</code>, <code>long</code>, <code>x</code></td>
<td><code>-122.419416</code></td>
<td>Mandatory (-180 to +180)</td>
</tr>
<tr>
<td>Altitude</td>
<td><code>altitude</code>, <code>alt</code>, <code>elevation</code>, <code>ele</code></td>
<td><code>18.4</code></td>
<td>Optional (meters)</td>
</tr>
<tr>
<td>Description</td>
<td><code>description</code>, <code>desc</code>, <code>caption</code>, <code>title</code></td>
<td><code>"East Entrance Milestone"</code></td>
<td>Optional</td>
</tr>
</tbody>
</table>

<h2>Client-Side Memory Safety for Large Photo Batches</h2>
<p>Processing gigabytes of multi-megapixel imagery inside a browser requires disciplined memory management. FreeGeoTagger applies advanced performance safeguards to keep your browser tab responsive and lightweight:</p>
<ul>
<li><strong>Sequential Chunking:</strong> Rather than decoding all photos in parallel (which can spike RAM and trigger mobile tab crashes), images are read, tagged, and verified in orderly sequential queues.</li>
<li><strong>Immediate Blob URL Disposal:</strong> Object URLs generated for thumbnail previews and packaging are explicitly revoked immediately upon task completion, freeing memory buffers for ongoing operations.</li>
<li><strong>Lossless Binary Injection:</strong> For JPEG files, binary EXIF markers (APP1) are modified directly in memory without re-compressing DCT frequency coefficients, ensuring zero generational pixel degradation.</li>
<li><strong>Automatic Apple HEIC Transcoding:</strong> High-efficiency HEIC photos from modern iPhones are safely converted to standard JPEG before EXIF embedding, ensuring universal compatibility across Windows, Mac, Linux, and web platforms.</li>
</ul>

<h2>Custom File Renaming &amp; Batch CSV Auditing</h2>
<p>Organization is critical when managing thousands of project assets. FreeGeoTagger includes customizable batch renaming rules using tokens such as <code>{name}</code>, <code>{index}</code>, <code>{lat}</code>, and <code>{lng}</code> (e.g., <code>{name}_geotagged</code>). Additionally, you can export a complete CSV audit log of all applied coordinates and verification results alongside your ZIP download for client deliverables and project archives.</p>

<h2>Explore Our Full Suite of Geotagging Utilities</h2>
<ul>
<li><strong>Single Photo Geotagger:</strong> For quick individual photo location tagging, visit our primary <a href="/">Free Photo Geotagger</a>.</li>
<li><strong>Verify Photo GPS:</strong> Confirm embedded coordinates and inspect reverse geocoded street addresses in our <a href="/gps-finder">GPS Photo Finder</a>.</li>
<li><strong>Inspect Camera Metadata:</strong> View complete camera, lens, exposure, and color space tags with our <a href="/exif-viewer">Online EXIF Viewer</a>.</li>
<li><strong>Strip Location Data:</strong> Clean sensitive coordinates before publishing online using <a href="/remove-gps-from-photo">Remove GPS from Photo</a>.</li>
<li><strong>Format Conversion:</strong> Convert coordinates between DD, DMS, and DDM in our <a href="/coordinate-converter">GPS Coordinate Converter</a>.</li>
<li><strong>In-Depth Tutorial:</strong> Read our complete guide on <a href="/batch-geotag-photos">how to bulk geotag photos for events, listings, and travel</a>.</li>
</ul>

<h2>Frequently Asked Questions</h2>
${batchGeotagFaqs.map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`).join("\n")}

<h2>How to geotag multiple photos at once</h2>
<ol><li>Add your photos (JPG, PNG, WebP or HEIC), read in your browser and never uploaded.</li><li>Set the location on the map, by address search, by pasting coordinates, or by CSV import with a location per photo. Need to <a href="/coordinate-converter">convert DMS coordinates</a>?</li><li>Apply, check verification, download a ZIP.</li></ol>
<h2>Same location or different locations</h2>
<p>Both: one pin for the batch, different pins per selected group, or CSV import (filename, latitude, longitude, optional altitude/description) for per-photo precision, plus a CSV export log.</p>
<h2>Limits to know before you start</h2>
<p>No account, no daily cap and no imposed batch-size limit; the ceiling is device memory. HEIC is saved as JPG. Some apps do not read EXIF in PNG or WebP. Afterwards, <a href="/exif-viewer">verify GPS on your files</a>.</p>
<h2>Who uses batch geotagging</h2>
<p>Real estate (<a href="/blog/how-to-geotag-photos-for-real-estate">geotagging for real estate</a>), inspections and field reports, business photo sets (<a href="/blog/how-to-geotag-photos-for-google-business-profile">geotag photos for Google Business Profile</a>), travel archives.</p>
<h2>Batch geotaggers compared</h2>
<table><thead><tr><th></th><th>FreeGeoTagger</th><th>Geotagr</th><th>GeoTag.world</th><th>GeoImgr</th><th>Geo-Tag-It</th></tr></thead><tbody>
<tr><td>Free batch use</td><td>Yes, no daily cap</td><td>10 per day free</td><td>Credits</td><td>Free tier</td><td>Free tier</td></tr>
<tr><td>Paid price</td><td>Free</td><td>Pro $9/month</td><td>$3.99 per 50 credits</td><td>Pro about $9.90/month</td><td>Pro $5/month</td></tr>
<tr><td>Extras</td><td>ZIP, CSV import, HEIC to JPG</td><td>AI descriptions, Android app</td><td>GPS stamp, checker</td><td>Video, GBP posting, 100 files</td><td>GPX sync, CSV</td></tr></tbody></table>
<p>Prices from December 9, 2026 research. <a href="/blog/best-free-photo-geotagging-tools">Compare all geotagging tools</a>.</p>

`.trim();


// ── Rich homepage content (mirrors the in-app landing page sections) ──
const homeContentHtml = `
<h1>Geotag Photos Online – Free GeoTagger</h1>
<p>FreeGeoTagger is a free, privacy-first web application to <strong>add GPS coordinates to photos</strong> directly in your browser — no software to install, no account required, and zero file uploads. Upload a single photo or a whole batch, select a location on the interactive map or search any address worldwide, and download your images with verified GPS metadata embedded in standard EXIF headers.</p>
<p>Your photos never leave your device. All image parsing, EXIF metadata editing, and file downloads execute locally in your browser using modern client-side JavaScript. Your images are never transmitted to any server, keeping personal memories, client projects, and location details never uploaded.</p>

<h2>How to Geotag Photos in 3 Steps</h2>
<p>Adding GPS coordinates to any photo takes less than a minute:</p>
<ol>
<li><strong>Upload your photos</strong> — Drag and drop your JPG, PNG, WebP, or HEIC images into the dropzone, or click to browse files from your computer or phone. Files remain private on your device.</li>
<li><strong>Set the GPS location</strong> — Click the interactive map to position the pin, type an address or city into the search bar, or enter exact latitude and longitude in decimal degrees or DMS format.</li>
<li><strong>Download geotagged photos</strong> — Save individual images with verified EXIF GPS metadata, or download your entire batch organized in a convenient ZIP archive.</li>
</ol>

<h2>What GPS Data Is Added to Your Photos?</h2>
<p>When you geotag an image, standard geographic metadata is written into the file header according to the EXIF 2.32 specification. This ensures full compatibility with Google Photos, Apple Photos, Adobe Lightroom, Windows Explorer, macOS Preview, and GIS platforms.</p>
<p>The following technical metadata fields are embedded into each photo:</p>
<ul>
<li><strong>GPSLatitude &amp; GPSLatitudeRef</strong> — Degrees, minutes, and seconds stored as rational numbers, paired with a North (N) or South (S) hemisphere flag.</li>
<li><strong>GPSLongitude &amp; GPSLongitudeRef</strong> — Rational degrees, minutes, and seconds, paired with an East (E) or West (W) hemisphere flag.</li>
<li><strong>GPSAltitude &amp; GPSAltitudeRef</strong> — Elevation in meters above sea level stored as a rational fraction, with sea level reference flags.</li>
<li><strong>GPSDateStamp &amp; GPSTimeStamp</strong> — UTC date and time of the location fix in standard EXIF format.</li>
<li><strong>Keywords &amp; Description</strong> — Optional descriptive tags embedded into EXIF and IPTC fields for digital asset management.</li>
</ul>
<p>FreeGeoTagger writes this metadata without recompressing pixel coefficients. For JPEG, PNG, and WebP photos, pixel data remains unchanged down to the byte, ensuring <strong>zero loss of image quality</strong>.</p>

<h2>Supported File Formats &amp; Technical Processing Matrix</h2>
<p>FreeGeoTagger supports the primary image formats used by smartphones, digital cameras, and creative workflows:</p>
<table>
<thead>
<tr>
<th>Format</th>
<th>Extension</th>
<th>Metadata Method</th>
<th>Pixel Preservation</th>
<th>Compatibility</th>
</tr>
</thead>
<tbody>
<tr>
<td><strong>JPEG / JPG</strong></td>
<td>.jpg, .jpeg</td>
<td>APP1 Exif Segment</td>
<td>100% Lossless (DCT intact)</td>
<td>Universal (all OS &amp; apps)</td>
</tr>
<tr>
<td><strong>PNG</strong></td>
<td>.png</td>
<td>Binary eXIf Chunk + CRC32</td>
<td>100% Lossless (IDAT intact)</td>
<td>Modern viewers, GIS, web</td>
</tr>
<tr>
<td><strong>WebP</strong></td>
<td>.webp</td>
<td>RIFF Container + EXIF Chunk</td>
<td>100% Lossless (VP8 intact)</td>
<td>Browsers, Android, modern OS</td>
</tr>
<tr>
<td><strong>HEIC / HEIF</strong></td>
<td>.heic</td>
<td>Client-side JPEG Transcode</td>
<td>High Quality (0.95 factor)</td>
<td>Universal JPEG export</td>
</tr>
</tbody>
</table>
<p>Files up to 20MB are supported. Every photo is automatically re-read after metadata injection to verify coordinate precision before download.</p>

<h2>Batch Photo Geotagging — Process Multiple Images at Once</h2>
<p>When working with photos from an event, real estate shoot, job site, or vacation, tagging images one by one is inefficient. FreeGeoTagger includes a fast batch geotagging workflow:</p>
<ul>
<li><strong>Multi-File Queue</strong> — Add dozens of photos at once. Review thumbnails and quickly see which images already contain GPS coordinates.</li>
<li><strong>One-Click Location Apply</strong> — Place the map marker once and apply those coordinates across every queued photo simultaneously.</li>
<li><strong>Individual Adjustments</strong> — Click any photo in the queue to fine-tune its position independently when needed.</li>
<li><strong>Consolidated ZIP Download</strong> — Export all geotagged photos in a single ZIP file with original filenames preserved.</li>
</ul>

<h2>Why Choose FreeGeoTagger?</h2>
<p>Unlike other services that require subscriptions, force account creation, or upload private photos to remote cloud servers, FreeGeoTagger is built for speed, privacy, and simplicity.</p>
<table>
<thead>
<tr>
<th>Feature</th>
<th>FreeGeoTagger</th>
<th>Desktop Software (ExifTool / Lightroom)</th>
<th>Cloud Geotagging Sites</th>
</tr>
</thead>
<tbody>
<tr>
<td>Cost</td>
<td>100% Free Forever</td>
<td>Free (CLI) or $10–$50/mo</td>
<td>Freemium / Monthly fee</td>
</tr>
<tr>
<td>Account Required</td>
<td>No — Instant access</td>
<td>Varies by software</td>
<td>Yes (Mandatory signup)</td>
</tr>
<tr>
<td>File Privacy</td>
<td>100% In-Browser Local</td>
<td>Local on machine</td>
<td>Uploaded to third-party server</td>
</tr>
<tr>
<td>Software Installation</td>
<td>None (Runs in browser)</td>
<td>Requires installation</td>
<td>None</td>
</tr>
<tr>
<td>Interactive Map Picker</td>
<td>Yes (Leaflet + OSM)</td>
<td>Varies (None in CLI)</td>
<td>Sometimes</td>
</tr>
<tr>
<td>Batch Geotagging</td>
<td>Yes with ZIP export</td>
<td>Yes</td>
<td>Often paywalled</td>
</tr>
<tr>
<td>Mobile Support</td>
<td>Full Chrome/Safari support</td>
<td>Desktop only</td>
<td>Mobile-unfriendly</td>
</tr>
<tr>
<td>Quality Preservation</td>
<td>Zero re-compression</td>
<td>Lossless</td>
<td>Often re-compresses photos</td>
</tr>
</tbody>
</table>

<h2>Photo Geotagging vs. GPS Location Detection</h2>
<p>It is helpful to understand the difference between <em>geotagging a photo</em> and <em>finding GPS coordinates in an existing photo</em>:</p>
<ul>
<li><strong>Geotagging (This Tool)</strong> — Used when a photo lacks location metadata or has incorrect coordinates. You choose the location on the map or search an address, and FreeGeoTagger writes those coordinates into the image's EXIF data.</li>
<li><strong>GPS Location Detection (GPS Finder)</strong> — Used when a photo already contains GPS data and you want to see where it was taken. Our free <a href="/gps-finder">GPS Photo Finder</a> reads embedded EXIF data and plots the coordinates on a map without modifying the file.</li>
</ul>
<p>If you inspect an image in GPS Finder and find no location data, you can open FreeGeoTagger with one click to pin and add the coordinates.</p>

<h2>Photos Never Uploaded &amp; In-Browser Processing</h2>
<p>Photo location data is sensitive. An image can expose a home address, school, private property, or travel location. Sending photos to remote servers introduces unnecessary privacy risks.</p>
<p>FreeGeoTagger follows a strict <strong>zero-upload architecture</strong>:</p>
<ul>
<li><strong>Local File Handling</strong> — Images are loaded into memory using HTML5 FileReader and ArrayBuffer APIs.</li>
<li><strong>In-Memory Processing</strong> — Metadata is decoded and written directly in browser memory without network transfers.</li>
<li><strong>Local File Creation</strong> — Processed files and ZIP archives are generated locally via browser Object URLs.</li>
<li><strong>Offline Functionality</strong> — Once loaded, the metadata engine continues working even without an internet connection.</li>
<li><strong>Zero Retention</strong> — Closing or refreshing the browser tab clears all image data from memory immediately.</li>
</ul>

<h2>Common Real-World Use Cases</h2>
<p>Accurate GPS metadata is essential across many personal and commercial applications:</p>
<ul>
<li><strong>Real Estate Agents &amp; Appraisers</strong> — Ensure listing photos have accurate location tags for MLS feeds, virtual tours, and local discovery. Read our guide on <a href="/blog/how-to-geotag-photos-for-real-estate">geotagging photos for real estate</a>.</li>
<li><strong>Small Businesses &amp; Local SEO</strong> — Add business location coordinates to photos before uploading to Google Business Profile. Learn more in our tutorial on <a href="/blog/how-to-geotag-photos-for-google-business-profile">geotagging for Google Business Profile</a>.</li>
<li><strong>Landscape &amp; Travel Photographers</strong> — Catalog shoots by location, maintain accurate Lightroom archives, and map journeys. See our guide on <a href="/batch-geotag-photos">how to bulk geotag photos</a>.</li>
<li><strong>Surveyors &amp; Field Inspectors</strong> — Document job site progress, infrastructure inspections, and environmental samples with verified coordinates.</li>
<li><strong>Journalists &amp; Researchers</strong> — Provide transparent geographic context for documentary photography and reporting.</li>
<li><strong>Smartphone Users</strong> — Fix photos taken with location disabled or stripped by messaging apps. Walkthroughs available for <a href="/blog/how-to-add-gps-to-iphone-photos">iPhone photos</a> and <a href="/blog/how-to-geotag-photos-android">Android photos</a>.</li>
</ul>

<h2>Helpful Guides &amp; Geotagging Resources</h2>
<p>Browse our complete collection of photo geotagging tutorials and resources:</p>
<ul>
<li><a href="/gps-finder">GPS Photo Finder</a> — Extract and view existing GPS coordinates on an interactive map.</li>
<li><a href="/exif-viewer">EXIF Metadata Viewer</a> — Inspect camera settings, ISO, exposure, and GPS tags.</li>
<li><a href="/remove-gps-from-photo">Remove GPS from Photo</a> — Strip location coordinates with in-browser processing, photos never uploaded.</li>
<li><a href="/coordinate-converter">Coordinate Converter</a> — Convert between DD, DMS, and DDM map coordinates.</li>
<li><a href="/batch-geotag-photos">Batch Geotag Photos</a> — Advanced multi-location queues and CSV coordinate import.</li>
<li><a href="/batch-geotag-photos">How to Bulk Geotag Photos</a> — Efficient batch workflows for large photo collections.</li>
<li><a href="/blog/how-to-add-gps-to-iphone-photos">How to Geotag Photos on iPhone</a> — Guide for iPhone camera settings and photo transfers.</li>
<li><a href="/blog/how-to-geotag-photos-android">How to Geotag Photos on Android</a> — Step-by-step instructions for Android devices.</li>
<li><a href="/blog/what-is-exif-gps-metadata">What Is EXIF Data?</a> — Deep dive into EXIF tags, coordinate formats, and standards.</li>
<li><a href="/blog/how-to-remove-gps-data-from-photos">How to Remove GPS Data from Photos</a> — Strip location metadata before sharing photos publicly.</li>
<li><a href="/blog/how-to-fix-wrong-gps-location-on-photos">How to Fix Wrong GPS Location on Photos</a> — Correct drifting coordinates and misplaced map pins.</li>
<li><a href="/blog/best-free-photo-geotagging-tools">Best Geotagging Tools Compared (2026)</a> — Comparison of online, desktop, and CLI tools.</li>
<li><a href="/about">About FreeGeoTagger</a> — Learn about our mission and client-side processing technology.</li>
<li><a href="/privacy">Privacy Policy</a> — Review our complete data handling practices and privacy guarantees.</li>
</ul>

<h2>Frequently Asked Questions</h2>
${homeFaqs.map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`).join("\n")}

<h2>More free photo location tools</h2>
<ul>
<li><a href="/remove-gps-from-photo">Remove GPS from photos</a></li>
<li><a href="/batch-geotag-photos">Bulk geotag photos</a></li>
<li><a href="/exif-viewer">View EXIF data and GPS</a></li>
<li><a href="/gps-finder">Find where a photo was taken</a></li>
<li><a href="/coordinate-converter">Convert GPS coordinates</a></li>
<li><a href="/shutter-count-checker">Check camera shutter count</a></li>
<li><a href="/metadata-remover">Remove metadata from photos</a></li>
<li><a href="/exif-remover">Remove EXIF data</a></li>
<li><a href="/remove-metadata-from-video">Remove metadata from video</a></li>
<li><a href="/pdf-metadata-remover">Remove PDF metadata</a></li>
<li><a href="/add-timestamp-to-photo">Add timestamp to photo</a></li>
<li><a href="/geotagged-photos-sample">Geotagged photos sample</a></li>
<li><a href="/blog/how-to-geotag-photos-for-google-business-profile">Geotag photos for Google Business Profile</a></li>
<li><a href="/what-is-geotagging">What is geotagging?</a></li>
<li><a href="/blog/how-to-add-gps-to-iphone-photos">Geotag iPhone photos (HEIC)</a></li>
<li><a href="/blog/how-to-geotag-photos-android">Geotag photos on Android</a></li>
<li><a href="/blog/what-is-exif-gps-metadata">What is EXIF data?</a></li>
</ul>

`.trim();

// ── December 2026 tool pages (Ahrefs keyword research) ──────────────────────
const shutterCountFaqs: Array<{ q: string; a: string }> = [
  { q: "How do I check my camera's shutter count?", a: "Take a photo with the camera, copy the original JPG or RAW file without editing it, and drop it into the checker. If the camera stores an actuation count in its maker notes, it is read and shown instantly in your browser." },
  { q: "Which cameras store a shutter count in photo files?", a: "Nikon stores it plainly, Pentax and Ricoh GR store it encoded with the capture date and time, Sony stores it enciphered on most Alpha bodies, and Fujifilm stores an image count. Canon does not write an actuation count into files for most EOS models." },
  { q: "Why does my Canon photo show no shutter count?", a: "Because Canon does not write the count into JPEG or CR2 files on consumer EOS bodies. The IMG_1234 file number is a sequence counter, not an actuation count. Canon counts are read over USB with EOS Utility or a service tool." },
  { q: "Are my photos uploaded?", a: "No. The file is read in your browser and only the maker-note block is parsed. Nothing is uploaded to a server. The site does use Google Analytics and Adsterra advertising, which may set cookies." },
];

const metadataRemoverFaqs: Array<{ q: string; a: string }> = [
  { q: "How do I remove metadata from a photo?", a: "Drop the photo into the tool and click Remove metadata. EXIF, GPS, XMP and IPTC blocks are stripped in your browser and you download a clean copy. The original file on your device is not changed." },
  { q: "What metadata does this remove?", a: "For JPEG: the EXIF block (camera, date, GPS, maker notes), the XMP block, IPTC/Photoshop data and comments. For PNG: eXIf and text/time chunks. For WebP: EXIF and XMP chunks. The ICC colour profile is kept so colours do not shift." },
  { q: "Does removing metadata reduce photo quality?", a: "No. Metadata lives in header blocks separate from the pixel data, which is left byte-identical. HEIC files are converted locally and saved as JPG, which is a re-encode." },
  { q: "Are my photos uploaded?", a: "No. Files are processed in your browser and never uploaded to a server. The site uses Google Analytics and Adsterra advertising, which may set cookies." },
];

const exifRemoverFaqs: Array<{ q: string; a: string }> = [
  { q: "How do I remove EXIF data from a photo?", a: "Drop the photo into the tool and click Remove EXIF data. The EXIF block is deleted in your browser, the result is verified by reading the cleaned file back, and you download the clean copy." },
  { q: "What EXIF data gets removed?", a: "Everything in the EXIF block: GPS coordinates, date and time taken, camera and lens model, exposure settings, serial numbers and maker notes. The tool lists fields found before removal and the count afterwards." },
  { q: "Does removing EXIF data affect image quality?", a: "No for JPG, PNG and WebP: the EXIF block is deleted without touching pixel data. HEIC photos are converted locally and saved as JPG." },
  { q: "Can I remove only the GPS and keep the rest of the EXIF?", a: "Yes — use our Remove GPS tool, which strips only the location fields and keeps camera and date information." },
];

const videoMetadataFaqs: Array<{ q: string; a: string }> = [
  { q: "How do I remove location metadata from a video?", a: "Drop the MP4 or MOV file into the tool and click Remove video metadata. The user-data box that holds GPS coordinates, the metadata box and XMP are blanked in your browser, and you download the cleaned video." },
  { q: "Does this re-encode or compress my video?", a: "No. Metadata boxes are blanked in place, so audio and video streams are byte-identical and quality is untouched. The cleaned file is the same size as the original." },
  { q: "Which formats are supported?", a: "MP4 and MOV. MKV, AVI and WebM use different containers and are not supported here." },
  { q: "Are my videos uploaded?", a: "No. Processing happens in your browser. The site uses Google Analytics and Adsterra advertising, which may set cookies." },
];

const sampleFaqs: Array<{ q: string; a: string }> = [
  { q: "Are these sample geotagged photos free to use?", a: "Yes. The images were generated programmatically for this page and you may use them for testing tools, tutorials and demos. A credit to freegeotagger.com is appreciated but not required." },
  { q: "Do the samples contain real GPS EXIF data?", a: "Yes. Each JPG carries standard EXIF GPS latitude, longitude and altitude tags for its city. Open one in our EXIF viewer or GPS Finder to see the coordinates read back." },
  { q: "What can I test with geotagged sample photos?", a: "EXIF viewers, geotagging tools, photo-map apps, metadata removers, upload pipelines and any code that parses GPS tags, including southern and western hemisphere handling." },
];

const pdfMetadataFaqs: Array<{ q: string; a: string }> = [
  { q: "How do I remove metadata from a PDF?", a: "Drop the PDF into the tool and click Remove PDF metadata. Title, author, subject, keywords, creator, producer, dates, XMP stream and document ID are blanked in your browser." },
  { q: "Does this redact or hide the document content?", a: "No. This tool removes metadata only. Text, images, annotations, attachments and form fields are untouched. Sensitive content needs redaction software, not a metadata remover." },
  { q: "Will the cleaned PDF still open normally?", a: "Yes. Values are blanked in place at the same byte length, so the cross-reference table stays valid and the file size is unchanged." },
  { q: "Are my PDFs uploaded?", a: "No. Processing happens in your browser and files are never uploaded to a server." },
];

const timestampFaqs: Array<{ q: string; a: string }> = [
  { q: "How do I add a timestamp to a photo?", a: "Drop photos into the tool, choose the date format and corner, and click Add timestamp. Each photo is stamped with its EXIF date taken when available, or the date you pick. Nothing is uploaded." },
  { q: "How can I tell when a photo was taken?", a: "Check the EXIF DateTimeOriginal field in the original file. If the file came from a social app or messenger, the date is usually stripped and only the modified date remains, which is not reliable." },
  { q: "What if my photo has no EXIF date?", a: "The tool falls back to the date you select and says so in the result line, so a guessed date is never passed off as the capture date." },
  { q: "Are my photos uploaded?", a: "No. Stamping happens on a canvas in your browser and files are never uploaded to a server." },
];

function faqHtml(faqs: Array<{ q: string; a: string }>) {
  return `<h2>Frequently asked questions</h2>\n${faqs.map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`).join("\n")}`;
}

const routes: RouteMeta[] = [
  {
    path: "/gps-finder",
    file: "gps-finder.html",
    ogType: "website",
    h1: "Find Where a Photo Was Taken",
    contentHtml: `
<h1>Find Where a Photo Was Taken</h1>
<p>Use FreeGeoTagger's GPS Finder to read location metadata from photos directly in your browser. Upload a JPG, PNG, WebP, or HEIC image and instantly see the embedded GPS coordinates plotted on an interactive map — completely free and private.</p>
<p>Photos stay on your device. The tool checks EXIF GPS data locally and shows the location on a map when coordinates are available. Nothing is uploaded to a server.</p>

<h2>What Is GPS Finder?</h2>
<p>When you take a photo with location services enabled, your camera or phone stores latitude and longitude inside the image file's EXIF metadata. GPS Finder reads that data and shows you exactly where the photo was captured. If a photo has no embedded location, you can add one with the free <a href="/">FreeGeoTagger geotagging tool</a>.</p>

<h2>How GPS Finder Works</h2>
<ol>
<li><strong>Upload a photo</strong> — drag and drop or select a JPG, PNG, WebP, or HEIC file.</li>
<li><strong>Automatic extraction</strong> — the tool reads the EXIF GPS block locally in your browser.</li>
<li><strong>View &amp; use the location</strong> — see the coordinates on a map, copy them, or open the spot in Google Maps.</li>
</ol>
<p>Nothing is sent anywhere. The file is read from your own disk into memory, the EXIF block is parsed in JavaScript, and the coordinates are rendered on the map. You can confirm this by opening your browser's Network tab, or by disconnecting from the internet once the page has loaded — extraction still works, though the map tiles will stop refreshing.</p>

<h2>Why Use This GPS Finder?</h2>
<ul>
<li><strong>No upload, so no exposure.</strong> Checking where a photo was taken is often exactly the moment you do not want to hand it to a server.</li>
<li><strong>Free with no account</strong> — no sign-up, no account and no daily cap (up to 20 MB per photo), no watermarks.</li>
<li><strong>Reads all common formats</strong> — JPG, PNG, WebP and HEIC, with HEIC handled without a separate conversion step on your part.</li>
<li><strong>Shows the exact numbers</strong> — copy decimal coordinates directly, or open the position in Google Maps.</li>
<li><strong>Works on mobile</strong> — runs in Safari on iPhone and Chrome on Android.</li>
</ul>

<h2>Understanding GPS Metadata in Photos</h2>
<p>Location data is stored in a dedicated GPS sub-directory inside a photo's EXIF metadata. The essential fields are latitude and longitude, each paired with a reference field recording the hemisphere — north or south, east or west. Many cameras also record altitude, a UTC timestamp for the satellite fix, and a compass bearing describing which way the lens was pointing.</p>
<p>Accuracy depends entirely on the device that captured the image. A modern smartphone with a clear view of the sky is typically accurate to within about 5–10 metres. Indoors, underground, or between tall buildings, the fix degrades and a phone may fall back on a cached position from earlier — which is one of the most common reasons a photo appears in the wrong place.</p>
<p>If a photo turns out to have no coordinates at all, that is usually because location services were switched off for the camera, because the file came from a platform that strips metadata on upload, or because it is a screenshot rather than a camera photo. Any of those can be corrected by <a href="/">adding the location yourself</a>, and our guide on <a href="/blog/how-to-fix-wrong-gps-location-on-photos">fixing wrong photo GPS data</a> covers the causes in more detail.</p>

<h2>EXIF GPS Tag Technical Reference</h2>
<p>Under the EXIF 2.32 standard, GPS coordinates and capture telemetry are structured inside the GPS Info IFD (Image File Directory) using standard tag identifiers and data formats:</p>
<table>
<thead>
<tr>
<th>Tag ID</th>
<th>Tag Name</th>
<th>Format</th>
<th>Example Value</th>
<th>Description</th>
</tr>
</thead>
<tbody>
<tr>
<td>0x0001</td>
<td>GPSLatitudeRef</td>
<td>ASCII</td>
<td>'N' or 'S'</td>
<td>North or South latitude hemisphere reference</td>
</tr>
<tr>
<td>0x0002</td>
<td>GPSLatitude</td>
<td>Rational[3]</td>
<td>40/1, 46/1, 588/100 (40° 46' 5.88")</td>
<td>Degrees, minutes, and seconds of latitude</td>
</tr>
<tr>
<td>0x0003</td>
<td>GPSLongitudeRef</td>
<td>ASCII</td>
<td>'E' or 'W'</td>
<td>East or West longitude hemisphere reference</td>
</tr>
<tr>
<td>0x0004</td>
<td>GPSLongitude</td>
<td>Rational[3]</td>
<td>73/1, 58/1, 235/100 (73° 58' 2.35")</td>
<td>Degrees, minutes, and seconds of longitude</td>
</tr>
<tr>
<td>0x0005</td>
<td>GPSAltitudeRef</td>
<td>Byte</td>
<td>0 (Sea Level) or 1 (Below)</td>
<td>Sea level elevation reference flag</td>
</tr>
<tr>
<td>0x0006</td>
<td>GPSAltitude</td>
<td>Rational[1]</td>
<td>1540/10 (154.0 meters)</td>
<td>Elevation measurement in meters</td>
</tr>
<tr>
<td>0x0007</td>
<td>GPSTimeStamp</td>
<td>Rational[3]</td>
<td>14/1, 25/1, 30/1 (14:25:30 UTC)</td>
<td>Time of satellite fix in coordinated universal time</td>
</tr>
<tr>
<td>0x001D</td>
<td>GPSDateStamp</td>
<td>ASCII</td>
<td>2026:09:11</td>
<td>Calendar date of GNSS satellite fix</td>
</tr>
</tbody>
</table>

<h2>Troubleshooting: Why Does My Photo Have No GPS Data?</h2>
<p>If GPS Finder reports that no location was found, the most common technical causes include:</p>
<ol>
<li><strong>Social Media &amp; Messaging Stripping:</strong> Apps like WhatsApp, Facebook, Instagram, and Twitter strip EXIF metadata on upload to protect user privacy. Download original camera files directly instead.</li>
<li><strong>Camera Location Permissions Disabled:</strong> Location Services was switched off for the camera app during shooting in iOS Settings or Android App Permissions.</li>
<li><strong>Satellite Signal Obstruction:</strong> Indoors, basements, and urban canyons block direct satellite line-of-sight before a GNSS fix is acquired.</li>
<li><strong>Screenshots &amp; Exported Graphics:</strong> Screenshots, Canva graphics, and exported Photoshop files lack camera sensor telemetry.</li>
</ol>
<p>Need to add coordinates to a photo without GPS? Use the <a href="/">FreeGeoTagger geotagging tool</a> to pin its location accurately.</p>

<h2>Specifications &amp; Standards Compliance</h2>
<p>FreeGeoTagger adheres strictly to established international imaging and geospatial specifications:</p>
<ul>
<li><strong>EXIF 2.32 (CIPA DC-008-2012 / JEITA CP-3451D):</strong> Exchangeable Image File Format for Digital Still Cameras.</li>
<li><strong>W3C PNG Specification (ISO/IEC 15948):</strong> Section 11.3.5.3 standardized <code>eXIf</code> chunk parsing with CRC32 verification.</li>
<li><strong>WebP Container Specification:</strong> Google RIFF format with <code>VP8X</code> extended header and <code>EXIF</code> chunk encapsulation.</li>
<li><strong>OpenStreetMap &amp; Nominatim:</strong> Geospatial mapping and reverse geocoding licensed under the Open Database License (ODbL).</li>
</ul>
<p><small>Reviewed by FreeGeoTagger Technical Editorial Team. Tested with ExifTool 12.70, Chrome 128, Safari 17, and QGIS 3.34.</small></p>

<h2>Who Uses GPS Finder?</h2>
<ul>
<li><strong>Researchers</strong> — extract location data for field studies, documentation, and analysis.</li>
<li><strong>Photographers</strong> — confirm where images were captured and organize archives by location.</li>
<li><strong>Real estate &amp; insurance</strong> — verify that listing or claim photos carry the correct coordinates.</li>
<li><strong>Journalists</strong> — check the stated origin of an image against what its metadata actually says.</li>
<li><strong>Anyone sharing photos publicly</strong> — see what location a file would reveal before you post it. If you want it gone, follow our guide on <a href="/blog/how-to-remove-gps-data-from-photos">removing GPS data from photos</a>.</li>
<li><strong>Everyday users</strong> — find out where an old photo was taken.</li>
</ul>

<h2>Identify the Location from a Photo</h2>
<p>To identify the location from a photo, the file itself must still contain GPS EXIF data. Drop the original photo into the tool above: if coordinates are stored, they are read locally and plotted on the map with the exact latitude and longitude. This is the reliable way to answer "where was this photo taken?" — it reads what the camera recorded, rather than guessing from pixels. We do not use AI image recognition to guess locations, because a guessed place presented as fact would be misleading.</p>
<p>If the photo has no GPS data — common for screenshots, downloads and images passed through social or messaging apps, which strip metadata — no tool can recover the original coordinates from the file. Your options are to find the original camera file, check the photo library app that may have stored an inferred place separately, or add the location yourself with the <a href="/">geotagger</a> if you know where it was taken. The <a href="/exif-viewer">EXIF viewer</a> shows everything else the file still contains, such as date taken and camera model, which can help narrow it down.</p>

<h2>Frequently Asked Questions</h2>
${gpsFinderFaqs.map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`).join("\n")}
`.trim(),
    links: commonLinks,
    faqs: gpsFinderFaqs,
  },
  {
    path: "/exif-viewer",
    file: "exif-viewer.html",
    ogType: "website",
    h1: "EXIF Viewer – Check Photo Metadata and GPS Location",
    contentHtml: exifViewerContentHtml,
    links: commonLinks,
    faqs: exifViewerFaqs,
  },
  {
    path: "/remove-gps-from-photo",
    file: "remove-gps-from-photo.html",
    ogType: "website",
    h1: "Remove GPS Location from Photos",
    contentHtml: removeGpsContentHtml,
    links: commonLinks,
    faqs: removeGpsFaqs,
  },
  {
    path: "/coordinate-converter",
    file: "coordinate-converter.html",
    ogType: "website",
    h1: "GPS Coordinate Converter: DMS ⇄ Decimal Degrees",
    contentHtml: coordinateConverterContentHtml,
    links: commonLinks,
    faqs: coordinateConverterFaqs,
  },
  {
    path: "/batch-geotag-photos",
    file: "batch-geotag-photos.html",
    ogType: "website",
    h1: "Bulk Geotag Photos – Add GPS to Many Photos at Once",
    contentHtml: batchGeotagContentHtml,
    links: commonLinks,
    faqs: batchGeotagFaqs,
  },
  {
    path: "/what-is-geotagging",
    file: "what-is-geotagging.html",
    ogType: "article",
    h1: "What Is Geotagging?",
    sourceFile: `${PAGES_DIR}/what-is-geotagging.tsx`,
    links: commonLinks,
    faqs: [
      { q: "What does geotagged mean on a photo?", a: "It means the photo file contains GPS coordinates in its metadata, recording where the photo was taken. Map and photo apps can read those coordinates and show the photo on a map." },
      { q: "Can you geotag a photo after it was taken?", a: "Yes. The coordinates live in the file's EXIF metadata, which can be added or changed at any time. That is exactly what our free geotagger does in your browser." },
      { q: "Does geotagging photos help local SEO?", a: "Google has not said that photo GPS data is a ranking factor. Treat geotagging as organisation and consistency for your own photo library, not as a ranking tactic." },
      { q: "Can geotags be edited or removed?", a: "Yes, easily. EXIF is editable, which is why a geotag is not proof of where a photo was taken, and why you should check files before sharing them." },
      { q: "What is a geo tag on a photo?", a: "A geo tag is the location data stored in a photo's metadata: GPS latitude and longitude, usually with altitude and a timestamp. It records where the photo was taken, invisibly, inside the file itself." },
    ],
  },
  {
    path: "/blog",
    file: "blog.html",
    ogType: "website",
    h1: "Geotagging Guides",
    contentHtml: `<h1>Geotagging Guides</h1>
<p>
Welcome to the FreeGeoTagger Engineering &amp; Photography Knowledge Base. Here you will find authoritative, field-tested guides on geographic image metadata, EXIF 2.32 geodetic standards, smartphone camera configuration, real estate listing compliance, and local search optimization. Every tutorial is grounded in real-world technical realities rather than marketing myths.
</p>
<p>
Digital image files carry far more than just visual pixels. Hidden within standard JPEG, TIFF, PNG, WebP, and Apple HEIC files are EXIF (Exchangeable Image File Format) header blocks containing camera hardware settings, timestamps, lens optics, and geographic GPS tags. Whether you need to append missing coordinates, rectify inaccurate drift, bulk-tag commercial surveys, or completely sanitize private location tags before public syndication, our guides provide precise, step-by-step methodologies.
</p>

<h2>Curated Learning Clusters &amp; Technical Roadmaps</h2>
<p>
To help you find immediate, actionable solutions, our educational library is organized into four core topical clusters:
</p>

<h3>Cluster 1: Mobile Device Geotagging &amp; Operating System Quirks</h3>
<p>
Modern smartphones are the primary cameras used worldwide, yet mobile operating systems enforce aggressive sandbox restrictions, background power optimizations, and complex privacy permissions that frequently prevent location coordinates from being saved with photos.
</p>
<ul>
  <li>
    <strong><a href="/blog/how-to-add-gps-to-iphone-photos">How to Add GPS Location to iPhone Photos</a>:</strong> Overcoming iOS Safari sandbox limitations, resolving Apple HEIC container transcode hurdles, verifying Photos app metadata inspectors, and configuring iOS Location Services for consistent EXIF embedding.
  </li>
  <li>
    <strong><a href="/blog/how-to-geotag-photos-android">How to Geotag Photos on Android</a>:</strong> Managing Android camera permissions, understanding the difference between device GPS sensors and Google Photos cloud location history, and adding coordinates to downloaded Android photos without third-party app installations.
  </li>
</ul>

<h3>Cluster 2: Privacy Defense, Security &amp; Metadata Sanitization</h3>
<p>
Geographic coordinates embedded in digital photos represent an extraordinary personal security risk when shared indiscriminately. A single image posted to a forum, classified ad, or marketplace can reveal your home address, daily commute routes, or children's school locations down to within three meters of precision.
</p>
<ul>
  <li>
    <strong><a href="/blog/how-to-remove-gps-data-from-photos">How to Remove Location Data from Photos</a>:</strong> Comprehensive privacy tutorial detailing how to inspect photos for hidden location tags, strip latitude/longitude while retaining valuable camera exposure settings, or perform complete EXIF/IPTC/XMP data destruction.
  </li>
  <li>
    <strong><a href="/blog/best-free-photo-geotagging-tools">Best Geotagging Tools Compared (2026)</a>:</strong> An honest, technical evaluation of online browser tools, native desktop software (such as GeoSetter and Digikam), and powerful command-line utilities (ExifTool), compared across privacy, memory efficiency, and batch processing limits.
  </li>
</ul>

<h3>Cluster 3: Commercial Applications: Real Estate &amp; Local SEO</h3>
<p>
Geotagged photography has become standard practice across digital commerce, property syndication, and search engine marketing. However, misconceptions abound regarding how search crawlers and listing platforms treat metadata.
</p>
<ul>
  <li>
    <strong><a href="/blog/how-to-geotag-photos-for-google-business-profile">Geotagging Photos for Google Business Profile</a>:</strong> Demystifying local SEO myths. Learn why Google strips EXIF metadata during upload, how geographic photo signals actually influence local ranking factors through entity relevance, and how to properly optimize business photography.
  </li>
  <li>
    <strong><a href="/blog/how-to-geotag-photos-for-real-estate">How to Geotag Photos for Real Estate Listings</a>:</strong> Complying with Multiple Listing Service (MLS) syndication rules, populating interactive map portals (Zillow, Redfin, Realtor.com), and embedding authentic location coordinates into residential and commercial architectural shoots.
  </li>
</ul>

<h3>Cluster 4: Geodetic Standards, Metadata Engines &amp; High-Throughput Batch Workflows</h3>
<p>
For field surveyors, GIS analysts, civil contractors, and drone pilots, manual single-photo geotagging is hopelessly inefficient. Professional workflows demand standardized coordinate transformations and automated multi-file pairing.
</p>
<ul>
  <li>
    <strong><a href="/blog/what-is-exif-gps-metadata">What Is EXIF Data? A Complete Guide for Photographers</a>:</strong> Deep architectural exploration of the EXIF 2.32 standard, GPS IFD structures, unsigned rational coordinate arrays, hemisphere references (N/S/E/W), altitude reference datums, and the WGS84 geodetic system.
  </li>
  <li>
    <strong><a href="/batch-geotag-photos">How to Bulk Geotag Photos: Add GPS to Hundreds of Images at Once</a>:</strong> Step-by-step masterclass on high-speed batch geotagging. Covers group location assignment, CSV coordinate spreadsheet parsing, automated filename pairing, and memory-safe client-side compression.
  </li>
  <li>
    <strong><a href="/blog/how-to-fix-wrong-gps-location-on-photos">How to Fix a Wrong GPS Location on a Photo</a>:</strong> Diagnosing why smartphone and drone GPS locations drift, how urban canyons and multipath satellite interference distort coordinates, and how to rewrite inaccurate tags in seconds.
  </li>
</ul>

<h2>The FreeGeoTagger Zero-Upload Ecosystem</h2>
<p>
All tutorials on our blog are designed to integrate directly with our suite of free, browser-native geospatial tools. Because every calculation runs in client-side WebAssembly and JavaScript, your photos never leave your computer:
</p>
<ul>
  <li><strong><a href="/">Single Photo Geotagger</a>:</strong> Drop an image, search an address, position a pin on an interactive Leaflet map, and download your tagged photo with embedded EXIF headers.</li>
  <li><strong><a href="/gps-finder">GPS Photo Finder</a>:</strong> Reverse lookup utility to inspect whether an existing file contains GPS tags, view its coordinates, and plot the capture location on an interactive map.</li>
  <li><strong><a href="/exif-viewer">EXIF Metadata Viewer</a>:</strong> Forensic inspection tool for camera models, lens optics, ISO, shutter speed, f-number, white balance, and geodetic tags.</li>
  <li><strong><a href="/remove-gps-from-photo">Remove GPS from Photo</a>:</strong> Dual-mode privacy cleaner that strips GPS coordinates while preserving exposure settings, or scrubs all metadata blocks entirely.</li>
  <li><strong><a href="/coordinate-converter">Coordinate Converter</a>:</strong> Mathematical translator supporting Decimal Degrees (DD), Degrees Minutes Seconds (DMS), Degrees Decimal Minutes (DDM), and UTM.</li>
  <li><strong><a href="/batch-geotag-photos">Batch Geotag Photos</a>:</strong> Enterprise bulk geotagging workspace featuring CSV coordinate import, multi-selection group mapping, tokenized file renaming, and consolidated ZIP archives.</li>
</ul>

<h2>Frequently Asked Questions About Photo Geotagging</h2>

<h3>Does geotagging degrade image quality or compress pixels?</h3>
<p>
No. In standard formats like JPEG and TIFF, metadata is stored in dedicated header blocks preceding or following the image bitstream. When FreeGeoTagger updates or injects EXIF GPS tags, it performs binary surgery on the metadata segments without decoding or re-encoding the compressed pixel payload. The image retains 100% of its original sensor sharpness, resolution, and dynamic range.
</p>

<h3>Do social media platforms keep the GPS coordinates I add?</h3>
<p>
Generally, no. Major consumer platforms including WhatsApp, Instagram, Facebook, and Twitter/X deliberately strip all EXIF tags from uploaded photos as an automated privacy precaution for their users. If you need clients or collaborators to see embedded location tags, share photos via cloud storage links (Google Drive, Dropbox), direct email attachments, or ZIP archives rather than social networks.
</p>

<h3>What coordinate system does photo EXIF metadata use?</h3>
<p>
The international EXIF 2.32 specification requires coordinates to be referenced against the World Geodetic System 1984 (WGS84) ellipsoid datum. Coordinates are encoded as three pairs of unsigned rational numbers representing degrees, minutes, and seconds, accompanied by ASCII hemisphere reference characters ('N', 'S', 'E', 'W').
</p>

<h3>Can I geotag photos without an active internet connection?</h3>
<p>
Yes. Once FreeGeoTagger is loaded into your browser, all EXIF parsing, coordinate manipulation, and image generation algorithms operate entirely offline. If you cache map tiles or enter manual coordinates via latitude and longitude inputs, you can geotag files on offline field laptops with zero internet connectivity.
</p>`,
    links: blogLinks,
  },
  {
    path: "/blog/best-free-photo-geotagging-tools",
    file: "blog-best-free-photo-geotagging-tools.html",
    ogType: "article",
    h1: "Best Geotagging Tools Compared (2026)",
    sourceFile: `${BLOG_DIR}/best-free-photo-geotagging-tools.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/how-to-add-gps-to-iphone-photos",
    file: "blog-how-to-add-gps-to-iphone-photos.html",
    ogType: "article",
    h1: "How to Geotag Photos on iPhone",
    sourceFile: `${BLOG_DIR}/how-to-add-gps-to-iphone-photos.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/how-to-geotag-photos-android",
    file: "blog-how-to-geotag-photos-android.html",
    ogType: "article",
    h1: "How to Geotag Photos on Android",
    sourceFile: `${BLOG_DIR}/how-to-geotag-photos-android.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/how-to-geotag-photos-for-google-business-profile",
    file: "blog-how-to-geotag-photos-for-google-business-profile.html",
    ogType: "article",
    h1: "Geotagging Photos for Google Business Profile",
    sourceFile: `${BLOG_DIR}/how-to-geotag-photos-for-google-business-profile.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/how-to-geotag-photos-for-real-estate",
    file: "blog-how-to-geotag-photos-for-real-estate.html",
    ogType: "article",
    h1: "How to Geotag Real Estate Photos",
    sourceFile: `${BLOG_DIR}/how-to-geotag-photos-for-real-estate.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/what-is-exif-gps-metadata",
    file: "blog-what-is-exif-gps-metadata.html",
    ogType: "article",
    h1: "What Is EXIF Data?",
    sourceFile: `${BLOG_DIR}/what-is-exif-gps-metadata.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/how-to-remove-gps-data-from-photos",
    file: "blog-how-to-remove-gps-data-from-photos.html",
    ogType: "article",
    h1: "How to Remove Location Data from Photos",
    sourceFile: `${BLOG_DIR}/how-to-remove-gps-data-from-photos.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/how-to-fix-wrong-gps-location-on-photos",
    file: "blog-how-to-fix-wrong-gps-location-on-photos.html",
    ogType: "article",
    h1: "How to Fix a Wrong GPS Location on a Photo",
    sourceFile: `${BLOG_DIR}/how-to-fix-wrong-gps-location-on-photos.tsx`,
    links: commonLinks,
  },
  {
    path: "/privacy",
    file: "privacy.html",
    ogType: "article",
    h1: "Privacy Policy",
    sourceFile: `${PAGES_DIR}/privacy.tsx`,
    links: [...commonLinks, { href: "/cookies", label: "Cookie Policy" }, { href: "/terms", label: "Terms of Service" }],
  },
  {
    path: "/terms",
    file: "terms.html",
    ogType: "article",
    h1: "Terms of Service",
    sourceFile: `${PAGES_DIR}/terms.tsx`,
    links: [...commonLinks, { href: "/privacy", label: "Privacy Policy" }, { href: "/cookies", label: "Cookie Policy" }],
  },
  {
    path: "/cookies",
    file: "cookies.html",
    ogType: "article",
    h1: "Cookie Policy",
    sourceFile: `${PAGES_DIR}/cookies.tsx`,
    links: [...commonLinks, { href: "/privacy", label: "Privacy Policy" }, { href: "/terms", label: "Terms of Service" }],
  },
  {
    path: "/disclaimer",
    file: "disclaimer.html",
    ogType: "article",
    h1: "Disclaimer",
    sourceFile: `${PAGES_DIR}/disclaimer.tsx`,
    links: [...commonLinks, { href: "/terms", label: "Terms of Service" }, { href: "/privacy", label: "Privacy Policy" }],
  },
  {
    path: "/about",
    file: "about.html",
    ogType: "article",
    h1: "About FreeGeoTagger",
    sourceFile: `${PAGES_DIR}/about.tsx`,
    links: [
      ...commonLinks,
      { href: "/privacy", label: "Privacy Policy" },
      { href: "/contact", label: "Contact FreeGeoTagger" },
    ],
  },
  {
    path: "/contact",
    file: "contact.html",
    ogType: "article",
    h1: "Contact FreeGeoTagger",
    sourceFile: `${PAGES_DIR}/contact.tsx`,
    links: [
      ...commonLinks,
      { href: "/about", label: "About FreeGeoTagger" },
      { href: "/privacy", label: "Privacy Policy" },
    ],
  },
  {
    path: "/shutter-count-checker",
    file: "shutter-count-checker.html",
    ogType: "website",
    h1: "Camera Shutter Count Checker",
    contentHtml: `
<h1>Camera Shutter Count Checker</h1>
<p>Check a camera's shutter count from an original photo, read in your browser and never uploaded. Drop in a JPG or RAW file (NEF, ARW, PEF, DNG, RAF) straight from the camera: Nikon, Sony, Pentax, Ricoh and Fujifilm maker notes are decoded locally, and Canon's limits are explained honestly.</p>
<h2>How to check shutter count</h2>
<ol>
<li>Take a fresh photo with the camera.</li>
<li>Copy the original file from the card — do not re-save it in an editor or send it through a messaging app, which strips maker notes.</li>
<li>Drop it into the checker above. The count is read from the maker-note block inside the file.</li>
</ol>
<p>The shutter count is not part of standard EXIF. It lives in the maker notes, a private block each manufacturer formats differently — which is why some brands give a clean number, some encode it, and some do not store it in files at all. Inspect the rest of a file with our <a href="/exif-viewer">EXIF viewer</a>.</p>
<h2>Nikon, Canon and Sony shutter count</h2>
<p><strong>Nikon</strong> stores a plain ShutterCount value (maker-note tag 0x00A7), and many bodies also record a separate mechanical count; on mirrorless bodies the headline number can include electronic actuations. <strong>Canon</strong> does not write an actuation count into photo files for most EOS models — the IMG_1234 sequence number is not a shutter count, and Canon counts are read over USB with EOS Utility or a service tool. <strong>Sony</strong> Alpha bodies store the count enciphered in maker-note tag 0x9050 at a model-specific offset; we decode the generations with a verified offset and say so when a model is not verified, rather than guessing. Pentax and Ricoh GR encode the count against the capture date and time; Fujifilm stores an image count.</p>
<h2>Buying a used camera</h2>
<p>Ask the seller for a fresh original photo from the body and check it yourself. Compare the count with the model's rated shutter life, but treat the rating as a test figure, not an expiry date.</p>
${faqHtml(shutterCountFaqs)}
`.trim(),
    links: commonLinks,
    faqs: shutterCountFaqs,
  },
  {
    path: "/metadata-remover",
    file: "metadata-remover.html",
    ogType: "website",
    h1: "Metadata Remover – Remove Metadata from Photos",
    contentHtml: `
<h1>Metadata Remover – Remove Metadata from Photos</h1>
<p>Remove all metadata from photos in bulk — EXIF, GPS location, XMP and IPTC — in your browser, without re-encoding the pixels and without uploading anything. Free, no account, ZIP download for batches. HEIC files are saved as JPG.</p>
<h2>What metadata is hiding in your photos?</h2>
<p>A typical phone photo carries the GPS coordinates where it was taken, the exact date and time, camera and lens model, exposure settings and editing history. Marketplaces, forums and email attachments usually pass the file through untouched, so anyone who downloads it can read all of that with a free <a href="/exif-viewer">EXIF viewer</a>.</p>
<h2>How this metadata remover works</h2>
<p>Photo formats store metadata in labelled header blocks, separate from the compressed pixel data. This tool deletes those blocks — APP1 EXIF and XMP, APP13 IPTC and comments in JPEG; eXIf and text chunks in PNG; EXIF and XMP chunks in WebP — leaving pixel data byte-identical, then re-scans the cleaned file and reports the read-back result. The ICC colour profile is kept so colours do not shift. To strip only location, use <a href="/remove-gps-from-photo">remove GPS from photos</a>; for the field-by-field EXIF report, use the <a href="/exif-remover">EXIF remover</a>. Videos and PDFs have dedicated tools: <a href="/remove-metadata-from-video">video metadata remover</a> and <a href="/pdf-metadata-remover">PDF metadata remover</a>.</p>
${faqHtml(metadataRemoverFaqs)}
`.trim(),
    links: commonLinks,
    faqs: metadataRemoverFaqs,
  },
  {
    path: "/exif-remover",
    file: "exif-remover.html",
    ogType: "website",
    h1: "EXIF Remover – Remove EXIF Data from Photos",
    contentHtml: `
<h1>EXIF Remover – Remove EXIF Data from Photos</h1>
<p>Remove EXIF data from photos in your browser — GPS location, camera, date and maker notes — with a before/after field list and a verified-clean read-back for every file. Free, no account, nothing uploaded. HEIC files are saved as JPG.</p>
<h2>What is EXIF data, and why remove it?</h2>
<p>EXIF is the metadata standard cameras and phones write into every photo: when it was taken, with what camera and lens, at what settings — and, if location was on, the GPS coordinates of where you were standing. A single photo shared as an original file can reveal your home address to anyone who opens it in an <a href="/exif-viewer">EXIF viewer</a>.</p>
<h2>How the removal is verified</h2>
<h2>What an EXIF block typically contains</h2>
<p>Open a phone photo in an EXIF viewer and you will usually find dozens of fields: make and model, lens, focal length, aperture, shutter speed, ISO, flash state, the date and time to the second, image dimensions, orientation, software version, and — when location was on — latitude, longitude, altitude and the GPS timestamp. Camera bodies add maker notes with serial numbers and settings only the manufacturer documents. Individually most fields are harmless; together they identify the device, the moment and often the place. That combination is what removal is for.</p>
<p>Before removal the tool lists the EXIF fields it found; after removal it re-parses the cleaned file and reports the field count, which should read EXIF fields N to 0, plus a scan for remaining metadata blocks. Pixel data is not re-encoded for JPG, PNG or WebP. For bulk cleaning of every metadata type use the <a href="/metadata-remover">metadata remover</a>; to strip only location use <a href="/remove-gps-from-photo">remove GPS from photos</a>.</p>
${faqHtml(exifRemoverFaqs)}
`.trim(),
    links: commonLinks,
    faqs: exifRemoverFaqs,
  },
  {
    path: "/remove-metadata-from-video",
    file: "remove-metadata-from-video.html",
    ogType: "website",
    h1: "Remove Metadata from Video (MP4 & MOV)",
    contentHtml: `
<h1>Remove Metadata from Video (MP4 &amp; MOV)</h1>
<p>Strip GPS location, recording dates and XMP from MP4 and MOV videos in your browser — without re-encoding, so quality is untouched and the file never leaves your device. Free, no account.</p>
<h2>Your videos carry location too</h2>
<p>Phones embed GPS coordinates, recording time and device details into MP4 and MOV files. Share the original file and anyone can read exactly where and when it was recorded. For photos, use the <a href="/metadata-remover">metadata remover</a>.</p>
<h2>How removal works without re-encoding</h2>
<h2>What phone videos store</h2>
<p>A typical phone recording carries the GPS coordinates of the recording spot in a location tag, the creation time to the second, the device model, and sometimes a title or description added by the recording app. Editing apps add their own tags and XMP history. None of this is visible during playback, and platforms that serve the original file — email attachments, cloud-drive links, some messaging apps in document mode — pass it all through. The check is the same as for photos: if the original file is shared, its metadata is shared.</p>
<p>Location and tags live in the udta box, descriptive metadata in meta, and XMP in uuid boxes; timestamps sit in the mvhd, tkhd and mdhd headers. Cutting boxes out would shift every byte offset the file uses to find its frames, so the tool blanks them in place into standard free boxes and zeroes the timestamps. Streams stay byte-identical and the output is the same size as the input. A read-back scan confirms no metadata boxes remain. MP4/MOV only; MKV, AVI and WebM are rejected rather than half-processed.</p>
${faqHtml(videoMetadataFaqs)}
`.trim(),
    links: commonLinks,
    faqs: videoMetadataFaqs,
  },
  {
    path: "/geotagged-photos-sample",
    file: "geotagged-photos-sample.html",
    ogType: "website",
    h1: "Geotagged Photos Sample – Free Download",
    contentHtml: `
<h1>Geotagged Photos Sample – Free Download</h1>
<p>Free sample geotagged photos with real EXIF GPS coordinates — five cities across both hemispheres, generated images you can use for testing. Download individually or as a ZIP: <a href="/samples/geotagged-photos-sample.zip">geotagged-photos-sample.zip</a>.</p>
<h2>Sample coordinates</h2>
<table>
<thead><tr><th>Place</th><th>Latitude</th><th>Longitude</th><th>File</th></tr></thead>
<tbody>
<tr><td>New York City, USA</td><td>40.7128</td><td>-74.0060</td><td><a href="/samples/sample-geotagged-photo-new-york.jpg.txt" download="sample-geotagged-photo-new-york.jpg">sample-geotagged-photo-new-york.jpg</a></td></tr>
<tr><td>London, UK</td><td>51.5074</td><td>-0.1278</td><td><a href="/samples/sample-geotagged-photo-london.jpg.txt" download="sample-geotagged-photo-london.jpg">sample-geotagged-photo-london.jpg</a></td></tr>
<tr><td>Sydney, Australia</td><td>-33.8688</td><td>151.2093</td><td><a href="/samples/sample-geotagged-photo-sydney.jpg.txt" download="sample-geotagged-photo-sydney.jpg">sample-geotagged-photo-sydney.jpg</a></td></tr>
<tr><td>Tokyo, Japan</td><td>35.6762</td><td>139.6503</td><td><a href="/samples/sample-geotagged-photo-tokyo.jpg.txt" download="sample-geotagged-photo-tokyo.jpg">sample-geotagged-photo-tokyo.jpg</a></td></tr>
<tr><td>Cape Town, South Africa</td><td>-33.9249</td><td>18.4241</td><td><a href="/samples/sample-geotagged-photo-cape-town.jpg.txt" download="sample-geotagged-photo-cape-town.jpg">sample-geotagged-photo-cape-town.jpg</a></td></tr>
</tbody>
</table>
<h2>What to do with them</h2>
<h2>How the samples were made</h2>
<p>Each sample starts as a generated skyline illustration, so there is no photographer's copyright attached and the files can be redistributed freely. Standard EXIF GPS tags — latitude and longitude as degree/minute/second rationals with hemisphere references, plus altitude — are then written into the JPEG header, together with make, model, description and date fields, exactly as a phone camera would write them. The five cities were chosen to cover the cases parsers get wrong: northern and western hemispheres (New York, London), southern and eastern (Sydney), northern and eastern (Tokyo), and southern and western (Cape Town). Sign errors in GPS handling almost always come from hemisphere references, so a fixture set with only northern coordinates proves very little.</p>
<p>Because the coordinates are known and published in the table above, the samples also work as a regression test for your own pipeline: upload one to your app, read the location back, and compare against the table. If your upload flow is supposed to strip location for privacy, run a sample through it and check the result with our <a href="/exif-viewer">EXIF viewer</a> — if coordinates survive, the stripping is not working. The same check applies to our own tools: the <a href="/metadata-remover">metadata remover</a> and <a href="/remove-gps-from-photo">remove GPS</a> pages verify their output by reading it back, and these samples are the files we test with.</p>
<p>Open one in the <a href="/gps-finder">GPS Finder</a> to see its coordinates plotted on a map, or in the <a href="/exif-viewer">EXIF viewer</a> for the full tag list. Run one through the <a href="/metadata-remover">metadata remover</a> and verify the coordinates are gone, or re-tag one with the <a href="/">geotagger</a>. The images are generated illustrations, free to redistribute in tutorials and test suites; the EXIF GPS structure is the same standard structure a phone camera writes.</p>
${faqHtml(sampleFaqs)}
`.trim(),
    links: commonLinks,
    faqs: sampleFaqs,
  },
  {
    path: "/pdf-metadata-remover",
    file: "pdf-metadata-remover.html",
    ogType: "website",
    h1: "PDF Metadata Remover",
    contentHtml: `
<h1>PDF Metadata Remover</h1>
<p>Remove PDF metadata in your browser — title, author, dates, XMP and document ID — without touching the content and without uploading the file. Free, no account, batch supported.</p>
<h2>What your PDFs reveal</h2>
<p>Every PDF carries a document information dictionary: title, author name, creating software and timestamps. Many also carry an XMP metadata stream and a document ID that can link copies together.</p>
<h2>How it works</h2>
<h2>When to clean a PDF before sending</h2>
<p>CVs and cover letters often carry the author's full name, the word processor version and editing timestamps. Invoices and quotes can reveal internal file paths in the title field. Contracts and reports may carry a document ID that links every copy you sent to different recipients. None of that is visible on the page, which is exactly why it gets overlooked: document properties are checked by recipients who know where to look, and by automated systems that index them. Cleaning metadata before a PDF leaves your organisation is a thirty-second step that removes a whole class of accidental disclosure.</p>
<p>Batch cleaning works the same way for a folder of documents: drop in several PDFs, and each is processed locally and offered individually or as a ZIP, with a per-file report of what was blanked and the read-back result. Files with no metadata values are reported as already clean rather than silently passed through, so an empty report means the document genuinely had nothing to remove.</p>
<p>Values are blanked in place at exactly the same byte length, so internal cross-reference offsets stay valid and the file opens normally with empty document properties. A read-back scan confirms the fields are empty. Encrypted PDFs are rejected rather than corrupted. This removes metadata only — it does not redact content, annotations or attachments. For photos and videos see the <a href="/exif-remover">EXIF remover</a> and <a href="/remove-metadata-from-video">video metadata remover</a>.</p>
${faqHtml(pdfMetadataFaqs)}
`.trim(),
    links: commonLinks,
    faqs: pdfMetadataFaqs,
  },
  {
    path: "/add-timestamp-to-photo",
    file: "add-timestamp-to-photo.html",
    ogType: "website",
    h1: "Add Timestamp to Photo",
    contentHtml: `
<h1>Add Timestamp to Photo</h1>
<p>Add a date stamp to photos in bulk, using each photo's EXIF date taken when the file has one. Runs in your browser, nothing uploaded, ZIP download. HEIC photos are saved as JPG.</p>
<h2>How to tell when a photo was taken</h2>
<p>The reliable answer is the EXIF DateTimeOriginal field inside the original file. This tool reads that field for every photo and stamps it onto the copy; if a file has no EXIF date, the result line says the stamp used your chosen date instead. To inspect dates alongside camera and GPS data, use the <a href="/exif-viewer">EXIF viewer</a>. The file modified date is not reliable: copying, editing and downloading all change it.</p>
<h2>Why stamp a photo?</h2>
<h2>Choosing format and placement</h2>
<p>ISO format (2026-12-12) sorts correctly and reads the same in every country, which is why it is the default. US and EU slash formats are there for audiences who expect them, and the long form suits family albums and printed reports. Bottom-right is the classic camera-imprint position; top corners work better when the bottom of the frame carries detail you cannot cover, such as a document edge or a product label. The stamp scales with image width, so a batch of mixed sizes gets consistent-looking stamps, and a translucent backing keeps the text readable over bright skies and white walls.</p>
<p>Evidence and records where the date must be visible in the image itself, family archives that make sense years later, and listings or reports where a visible date survives screenshots and re-uploads. A burned-in stamp is only as honest as the date behind it — keep the original file with its metadata intact for anything contested.</p>
${faqHtml(timestampFaqs)}
`.trim(),
    links: commonLinks,
    faqs: timestampFaqs,
  },
  {
    path: "/blog/how-to-add-location-to-a-photo",
    file: "blog-how-to-add-location-to-a-photo.html",
    ogType: "article",
    h1: "How to Add Location to a Photo",
    sourceFile: `${BLOG_DIR}/how-to-add-location-to-a-photo.tsx`,
    links: commonLinks,
  },
  {
    path: "/blog/best-geotagging-apps",
    file: "blog-best-geotagging-apps.html",
    ogType: "article",
    h1: "Best Geotagging Apps for iPhone and Android",
    sourceFile: `${BLOG_DIR}/best-geotagging-apps.tsx`,
    links: commonLinks,
  },
];

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function replaceOrInsert(html: string, selector: RegExp, replacement: string) {
  if (selector.test(html)) return html.replace(selector, replacement);
  return html.replace("</head>", `  ${replacement}\n</head>`);
}

/** Expand the <KeyTakeaways/>, <BlogFigure/> and <BlogFaq/> components (see
 *  client/src/components/blog-extras.tsx) into static HTML using the shared data in
 *  client/src/lib/blog-content.ts. Without this the tags would survive into the
 *  prerendered output as literal, meaningless markup. */
function expandBlogExtras(jsx: string) {
  const tagRe = /<(KeyTakeaways|BlogFigure|BlogFaq)\s+slug="([^"]+)"\s*\/>/g;
  return jsx.replace(tagRe, (_match, tag: string, slug: string) => {
    const extras = BLOG_EXTRAS[slug];
    if (!extras) throw new Error(`<${tag}> references unknown blog slug "${slug}" — add it to client/src/lib/blog-content.ts`);

    if (tag === "KeyTakeaways") {
      const items = extras.takeaways.map((t) => `<li>${escapeHtml(t)}</li>`).join("\n");
      return `<aside class="key-takeaways">\n<h2>Key takeaways</h2>\n<ul>\n${items}\n</ul>\n</aside>

`;
    }

    if (tag === "BlogFigure") {
      const { src, alt, caption, width, height } = extras.image;
      return [
        "<figure>",
        `<img src="${src}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async" />`,
        `<figcaption>${escapeHtml(caption)}</figcaption>`,
        "</figure>",
      ].join("\n");
    }

    // BlogFaq
    const qa = extras.faqs
      .map((f) => `<h3>${escapeHtml(f.q)}</h3>\n<p>${escapeHtml(f.a)}</p>`)
      .join("\n");
    return `<section>\n<h2>Frequently asked questions</h2>\n${qa}\n</section>`;
  });
}

/** Convert a JSX fragment from a page's <article> into plain, crawlable HTML. */
function jsxToHtml(jsx: string) {
  return expandBlogExtras(jsx)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "") // JSX comments
    .replace(/<Adsterra\w+\s*\/>/g, "") // ad slots have no crawlable content
    .replace(/<Link\b[\s\S]*?href="([^"]*)"[\s\S]*?>/g, '<a href="$1">')
    .replace(/<\/Link>/g, "</a>")
    .replace(/\s+className="[^"]*"/g, "")
    .replace(/\s+data-testid="[^"]*"/g, "")
    // JSX string/whitespace expressions such as {" "} would otherwise be emitted
    // literally into the static HTML and show up as visible text to crawlers.
    .replace(/\{\s*["'`]([^"'`]*)["'`]\s*\}/g, "$1")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function articleFromSource(sourceFile: string) {
  const src = await readFile(path.resolve(sourceFile), "utf-8");
  let articleMatch = src.match(/<article\b[^>]*>([\s\S]*?)<\/article>/);
  if (!articleMatch) {
    // Blog guides built on the shared BlogPageLayout shell keep the article
    // body as the layout's children instead of a literal <article> element.
    articleMatch = src.match(/<BlogPageLayout\b[\s\S]*?>\s*([\s\S]*?)<\/BlogPageLayout>/);
  }
  if (!articleMatch) throw new Error(`No <article> found in ${sourceFile}`);
  const h1Match = src.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/) ?? src.match(/\bh1="([^"]+)"/);
  const introMatch = src.match(/<\/h1>\s*<p\b[^>]*>([\s\S]*?)<\/p>/);
  const h1 = h1Match ? jsxToHtml(h1Match[1]).replace(/\s+/g, " ").trim() : "";
  const intro = introMatch ? jsxToHtml(introMatch[1]).replace(/\s+/g, " ").trim() : "";
  const article = jsxToHtml(articleMatch[1]);
  return { h1, intro, article };
}

function faqSchema(route: RouteMeta) {
  // Blog posts take their FAQs from the shared blog-content module (same data that
  // renders the visible Q&A), everything else from the route's own `faqs`.
  const slug = route.path.replace("/blog/", "");
  const faqs = isBlogPost(route.path) ? BLOG_EXTRAS[slug]?.faqs : route.faqs;
  if (!faqs?.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/** Look up a route's canonical metadata, failing loudly rather than shipping a page
 *  with no title if SEO_CONFIG and the route table ever drift apart. */
function seoFor(route: RouteMeta) {
  const cfg = seoByPath.get(route.path);
  if (!cfg) throw new Error(`No SEO_CONFIG entry with canonical "${route.path}" — add one in client/src/lib/seo.ts`);
  return cfg;
}

function schemaFor(route: RouteMeta) {
  const pageUrl = `${SITE_URL}${route.path}`;
  const seo = seoFor(route);
  const schemas: object[] = [];

  if (isArticle(route.path)) {
    // Article rich results require author + datePublished; image and publisher are
    // strongly recommended. Omitting them makes the page ineligible entirely.
    const dates = POST_DATES[route.path];
    if (!dates) throw new Error(`No POST_DATES entry for blog post "${route.path}"`);
    const slug = route.path.replace("/blog/", "");
    const extras = BLOG_EXTRAS[slug];
    const img = extras?.image;

    schemas.push({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: route.h1,
      name: route.h1,
      url: pageUrl,
      description: seo.description,
      // Prefer the article's own lead image over the generic social card.
      image: img
        ? { "@type": "ImageObject", url: `${SITE_URL}${img.src}`, width: img.width, height: img.height, caption: img.caption }
        : { "@type": "ImageObject", url: OG_IMAGE, width: 1200, height: 630 },
      datePublished: dates.published,
      dateModified: dates.modified,
      author: AUTHOR,
      publisher: PUBLISHER,
      mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
      inLanguage: "en-US",
      isPartOf: { "@type": "WebSite", name: "FreeGeoTagger", url: SITE_URL },
      // Answer/voice engines use speakable to pick the passages worth reading aloud.
      speakable: {
        "@type": "SpeakableSpecification",
        cssSelector: [".key-takeaways", "h1"],
      },
      // Surfaces the article's own summary points as machine-readable statements.
      ...(extras?.takeaways.length ? { abstract: extras.takeaways.join(" ") } : {}),
    });
  } else {
    // Everything else (blog hub, tool pages, trust pages) is a WebPage — the legal
    // and about pages were previously mistyped as Article, which they are not.
    schemas.push({
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: route.h1,
      url: pageUrl,
      description: seo.description,
      inLanguage: "en-US",
      isPartOf: { "@type": "WebSite", name: "FreeGeoTagger", url: SITE_URL },
      publisher: PUBLISHER,
    });
  }

  // Tool pages are genuine web applications, not just documents.
  const TOOL_APP_NAMES: Record<string, string> = {
    "/gps-finder": "GPS Photo Finder",
    "/shutter-count-checker": "Camera Shutter Count Checker",
    "/metadata-remover": "Metadata Remover",
    "/exif-remover": "EXIF Remover",
    "/remove-metadata-from-video": "Video Metadata Remover",
    "/geotagged-photos-sample": "Geotagged Photos Sample",
    "/pdf-metadata-remover": "PDF Metadata Remover",
    "/add-timestamp-to-photo": "Add Timestamp to Photo",
  };
  if (route.path in TOOL_APP_NAMES) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: TOOL_APP_NAMES[route.path],
      applicationCategory: "PhotographyApplication",
      operatingSystem: "Web Browser",
      browserRequirements: "Chrome, Firefox, Safari, Edge",
      url: pageUrl,
      description: seo.description,
      image: OG_IMAGE,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD", availability: "https://schema.org/InStock" },
      featureList: [
        "Runs entirely in the browser — no uploads",
        "Free, no account",
      ],
      publisher: PUBLISHER,
    });
  }

  const crumbs: object[] = [{ "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` }];
  if (isBlogPost(route.path)) crumbs.push({ "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` });
  crumbs.push({ "@type": "ListItem", position: crumbs.length + 1, name: route.h1, item: pageUrl });

  schemas.push({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs,
  });

  const faq = faqSchema(route);
  if (faq) schemas.push(faq);
  return schemas;
}

const MAIN_OPEN =
  '<main id="static-seo-content" style="max-width: 820px; margin: 40px auto; padding: 0 20px; font-family: system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif; line-height: 1.65;">';

const LONG_DATE = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

/** Visible, crawlable author + date line for a blog post. Returns "" for non-posts. */
function bylineHtml(routePath: string) {
  const dates = POST_DATES[routePath];
  if (!dates) return "";
  const published = LONG_DATE.format(new Date(`${dates.published}T00:00:00Z`));
  const parts = [
    `<span>By <span rel="author">Jimmy Dickinson</span></span>`,
    `<span>Published <time datetime="${dates.published}">${published}</time></span>`,
  ];
  if (dates.modified !== dates.published) {
    const modified = LONG_DATE.format(new Date(`${dates.modified}T00:00:00Z`));
    parts.push(`<span>Updated <time datetime="${dates.modified}">${modified}</time></span>`);
  }
  return `<p class="byline">${parts.join(" &middot; ")}</p>`;
}

/** Three sibling articles for a blog post, chosen deterministically by rotating the
 *  blogLinks list. Without this, links flowed only hub -> spoke, leaving several posts
 *  with a single inbound internal link; spoke <-> spoke linking spreads authority and
 *  gives crawlers more paths into the newer articles. */
function siblingLinks(routePath: string) {
  const i = blogLinks.findIndex((l) => l.href === routePath);
  if (i < 0) return [];
  return [1, 2, 3].map((offset) => blogLinks[(i + offset) % blogLinks.length]);
}

async function buildStaticContent(route: RouteMeta) {
  const siblings = siblingLinks(route.path);
  const links = [...(route.links ?? commonLinks), ...siblings];
  const navHtml = [
    '<nav aria-label="Related pages"><ul>',
    ...links.map((link) => `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`),
    "</ul></nav>",
  ].join("\n");

  if (route.sourceFile) {
    const { h1, article } = await articleFromSource(route.sourceFile);
    // The React page renders a byline, but it sits outside the <article> element that
    // articleFromSource() extracts — so crawlers previously saw no author or date on
    // any post. Emit it here, with machine-readable <time> elements.
    return [
      MAIN_OPEN,
      `<h1>${h1 || escapeHtml(route.h1)}</h1>`,
      bylineHtml(route.path),
      article,
      navHtml,
      "</main>",
    ].filter(Boolean).join("\n");
  }

  if (route.contentHtml) {
    return [MAIN_OPEN, route.contentHtml, navHtml, "</main>"].join("\n");
  }

  return [
    MAIN_OPEN,
    `<h1>${escapeHtml(route.h1)}</h1>`,
    ...(route.body ?? []).map((text) => `<p>${escapeHtml(text)}</p>`),
    navHtml,
    "</main>",
  ].join("\n");
}

async function applyMeta(baseHtml: string, route: RouteMeta) {
  const fullUrl = `${SITE_URL}${route.path}`;
  const seo = seoFor(route);
  let html = baseHtml;

  html = html.replace(/<script type="application\/ld\+json"[\s\S]*?<\/script>\s*/g, "");
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(seo.title)}</title>`);
  html = replaceOrInsert(
    html,
    /<meta name="description"[^>]*>/,
    `<meta name="description" content="${escapeHtml(seo.description)}" />`,
  );
  html = replaceOrInsert(
    html,
    /<meta name="keywords"[^>]*>/,
    `<meta name="keywords" content="${escapeHtml(seo.keywords ?? "")}" />`,
  );
  html = replaceOrInsert(html, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${fullUrl}" />`);
  html = replaceOrInsert(html, /<meta property="og:type"[^>]*>/, `<meta property="og:type" content="${route.ogType}" />`);
  html = replaceOrInsert(html, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(seo.title)}" />`);
  html = replaceOrInsert(html, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(seo.description)}" />`);
  html = replaceOrInsert(html, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${fullUrl}" />`);
  html = replaceOrInsert(html, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`);
  html = replaceOrInsert(html, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`);

  const schemaScripts = schemaFor(route)
    .map((schema, index) => {
      const json = JSON.stringify(schema).replaceAll("</script", "<\\/script");
      return `  <script type="application/ld+json" data-schema="static-${route.file}-${index}">${json}</script>`;
    })
    .join("\n");
  html = html.replace("</head>", `${schemaScripts}\n</head>`);

  const content = await buildStaticContent(route);
  return html.replace('<div id="root"></div>', `<div id="root">\n${content}\n  </div>`);
}

/** Reset the root div and remove previously injected static content/schemas so runs are idempotent. */
function cleanBaseHtml(baseHtml: string) {
  return baseHtml
    .replace(/<div id="root">[\s\S]*?<\/div>/, '<div id="root"></div>')
    .replace(/\s*<script type="application\/ld\+json" data-schema="static-[^"]*">[\s\S]*?<\/script>/g, "");
}

function applyHome(cleanBase: string) {
  const content = [MAIN_OPEN, homeContentHtml, "</main>"].join("\n");
  const seo = SEO_CONFIG.home;
  // Keep the homepage's own meta in sync with SEO_CONFIG too, so index.html can never
  // drift from the validated values the way it did before.
  cleanBase = cleanBase.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(seo.title)}</title>`);
  cleanBase = replaceOrInsert(cleanBase, /<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(seo.description)}" />`);
  cleanBase = replaceOrInsert(cleanBase, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(seo.title)}" />`);
  cleanBase = replaceOrInsert(cleanBase, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(seo.description)}" />`);
  cleanBase = replaceOrInsert(cleanBase, /<meta name="twitter:title"[^>]*>/, `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`);
  cleanBase = replaceOrInsert(cleanBase, /<meta name="twitter:description"[^>]*>/, `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`);

  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeFaqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const json = JSON.stringify(faq).replaceAll("</script", "<\\/script");
  const faqScript = `  <script type="application/ld+json" data-schema="static-home-faq">${json}</script>`;
  let html = cleanBase.replace("</head>", `${faqScript}\n</head>`);
  return html.replace('<div id="root"></div>', `<div id="root">\n${content}\n  </div>`);
}

export async function generateSeoPages(publicDirInput?: string) {
  const publicDir = path.resolve(publicDirInput ?? path.join("dist", "public"));
  const seoDir = path.join(publicDir, "seo-routes");
  const indexPath = path.join(publicDir, "index.html");
  const baseHtml = await readFile(indexPath, "utf-8");
  const cleanBase = cleanBaseHtml(baseHtml);

  await mkdir(seoDir, { recursive: true });

  await Promise.all(
    routes.map(async (route) => {
      const html = await applyMeta(cleanBase, route);
      await writeFile(path.join(seoDir, route.file), html, "utf-8");
    }),
  );

  // Inject rich, crawlable content into the homepage itself.
  await writeFile(indexPath, applyHome(cleanBase), "utf-8");

  console.log(`generated ${routes.length} static SEO route pages + homepage content`);
}

// Allow running directly against an already-built folder:
//   tsx script/generate-seo-pages.ts freegeotagger-hostinger-static
const invokedDirectly = process.argv[1] && process.argv[1].endsWith("generate-seo-pages.ts");
if (invokedDirectly) {
  const target = process.argv[2];
  generateSeoPages(target).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
