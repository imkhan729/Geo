export interface SEOConfig {
  title: string;
  description: string;
  canonical?: string;
  ogType?: string;
  keywords?: string;
  ogImage?: string;
  robots?: string;
}

export const SITE_URL = "https://freegeotagger.com";
export const SITE_LOGO_URL = "https://freegeotagger.com/favicon.png";
export const SITE_LOGO_WIDTH = 289;
export const SITE_LOGO_HEIGHT = 289;

/** Canonical Organization schema with validated logo dimensions */
export const ORGANIZATION_SCHEMA = {
  "@type": "Organization",
  "name": "FreeGeoTagger",
  "url": SITE_URL,
  "logo": {
    "@type": "ImageObject",
    "url": SITE_LOGO_URL,
    "width": SITE_LOGO_WIDTH,
    "height": SITE_LOGO_HEIGHT,
  },
  "founder": {
    "@type": "Person",
    "name": "Jimmy Dickinson",
    "url": `${SITE_URL}/about`,
    "homeLocation": {
      "@type": "Place",
      "name": "New York, USA",
    },
  },
  "sameAs": [
    "https://twitter.com/freegeotagger"
  ]
};

/** Canonical author (Person) schema used for article bylines */
export const AUTHOR_SCHEMA = {
  "@type": "Person",
  "name": "Jimmy Dickinson",
  "url": `${SITE_URL}/about`,
  "homeLocation": {
    "@type": "Place",
    "name": "New York, USA",
  },
  "sameAs": [
    "https://twitter.com/freegeotagger"
  ]
};

/** Canonical WebSite schema for Google Site Name recognition */
export const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "FreeGeoTagger",
  "alternateName": ["Free Geo Tagger", "GeoTagger"],
  "url": `${SITE_URL}/`
};

/** Inject or replace a named JSON-LD block in <head>.
 *  Removes ALL other JSON-LD scripts of the same @type (static or dynamic)
 *  to prevent "Duplicate field" errors in Google Search Console.
 */
export function injectPageSchema(id: string, schema: object) {
  // Remove existing schema with this ID first
  const existing = document.querySelector(`script[data-schema="${id}"]`);
  if (existing) existing.remove();

  // Remove every other JSON-LD script with the same @type, whether it has a
  // data-schema attribute or not (covers static blocks in index.html and
  // previously-injected schemas from other routes during client-side navigation)
  const schemaType = (schema as Record<string, unknown>)['@type'];
  if (schemaType) {
    document.querySelectorAll('script[type="application/ld+json"]').forEach(el => {
      if (el.getAttribute('data-schema') === id) return; // already removed above
      try {
        const parsed = JSON.parse(el.textContent || '');
        if (parsed['@type'] === schemaType) el.remove();
      } catch { /* ignore malformed JSON */ }
    });
  }

  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.setAttribute('data-schema', id);
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
}

export function updatePageSEO(config: SEOConfig) {
  const baseUrl = SITE_URL;
  // Titles in SEO_CONFIG are already length-tuned to Google's ~60-character render
  // limit (enforced by script/validate-meta.ts). Appending a brand suffix here would
  // push them over and cause SERP truncation, so use them verbatim.
  const fullTitle = config.title;

  document.title = fullTitle;
  
  const metaDescription = document.querySelector('meta[name="description"]');
  if (metaDescription) {
    metaDescription.setAttribute("content", config.description);
  }
  
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.setAttribute("content", fullTitle);
  }
  
  const ogDescription = document.querySelector('meta[property="og:description"]');
  if (ogDescription) {
    ogDescription.setAttribute("content", config.description);
  }
  
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl && config.canonical) {
    ogUrl.setAttribute("content", `${baseUrl}${config.canonical}`);
  }
  
  const ogType = document.querySelector('meta[property="og:type"]');
  if (ogType && config.ogType) {
    ogType.setAttribute("content", config.ogType);
  }

  if (config.ogImage) {
    const ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage) ogImage.setAttribute("content", config.ogImage);
    const twImage = document.querySelector('meta[name="twitter:image"]');
    if (twImage) twImage.setAttribute("content", config.ogImage);
  }

  if (config.robots) {
    const robots = document.querySelector('meta[name="robots"]');
    if (robots) robots.setAttribute("content", config.robots);
  }
  
  const twitterTitle = document.querySelector('meta[name="twitter:title"]');
  if (twitterTitle) {
    twitterTitle.setAttribute("content", fullTitle);
  }
  
  const twitterDescription = document.querySelector('meta[name="twitter:description"]');
  if (twitterDescription) {
    twitterDescription.setAttribute("content", config.description);
  }
  
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical && config.canonical) {
    canonical.setAttribute("href", `${baseUrl}${config.canonical}`);
  }

  if (config.keywords) {
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords) {
      metaKeywords.setAttribute("content", config.keywords);
    }
  }
}

/** Every page's canonical metadata. Single source of truth: the React runtime reads it
 *  via updatePageSEO(), and script/generate-seo-pages.ts imports it for the prerendered
 *  HTML, so the two can never drift. Titles are 50-60 chars and descriptions 140-160,
 *  enforced by script/validate-meta.ts which fails the build on violations. */
export const HOME_SEO_CONFIG: SEOConfig = {
  title: "GeoTagger – Geotag Photos Online Free (Batch, No Upload)",
  description: "Add or change GPS location in JPG, PNG, WebP and HEIC photos in your browser. Batch geotag, download as ZIP. Free, no account, photos never uploaded.",
  canonical: "/",
  ogType: "website",
  keywords: "free geotagger, geotag photos online free, geotag photos free, add gps to photos online, photo geotagging tool, embed gps in photos, free geotagging, batch geotagging, geotag jpeg online"
};

export const SEO_CONFIG = {
  home: HOME_SEO_CONFIG,
  gpsFinder: {
    title: "Find Where a Photo Was Taken – Photo Location Finder",
    description: "Read the GPS coordinates stored in a photo and see the spot on a map. Works only if the file still has location EXIF. Runs in your browser, no upload.",
    canonical: "/gps-finder",
    ogType: "website",
    keywords: "gps finder, extract gps from photo, find location of photo, photo gps extractor, read exif gps data, where was photo taken, image location finder, exif viewer online"
  },
  exifViewer: {
    title: "EXIF Viewer Online – Check Photo GPS & Metadata (No Upload)",
    description: "See a photo's EXIF data: GPS location on a map, camera, lens, settings and date taken. Runs in your browser, so your photo is never uploaded. Free.",
    canonical: "/exif-viewer",
    ogType: "website",
    keywords: "exif viewer, online exif viewer, view photo metadata, image exif reader, check exif data online, camera settings viewer, view photo gps exif, photo metadata viewer"
  },
  removeGps: {
    title: "Remove GPS Location from Photos Online – Free, No Upload",
    description: "Strip GPS coordinates from a JPG, PNG, WebP or HEIC photo in your browser, or strip all metadata instead. Never uploaded; HEIC files are saved as JPG.",
    canonical: "/remove-gps-from-photo",
    ogType: "website",
    keywords: "remove gps from photo, strip photo location, remove geotag online, delete gps metadata, photo privacy cleaner, strip exif location, remove gps data free"
  },
  coordinateConverter: {
    title: "GPS Coordinate Converter – DMS to Decimal Degrees & Back",
    description: "Convert GPS coordinates between decimal degrees, DMS and degrees-decimal-minutes (DDM), then geotag photos with them. Free and instant in your browser.",
    canonical: "/coordinate-converter",
    ogType: "website",
    keywords: "coordinate converter, gps coordinate converter, dd to dms, convert coordinates online, decimal degrees to dms, latitude longitude converter, geohash converter, photo coordinate tool"
  },
  batchGeotag: {
    title: "Bulk Geotag Photos Online Free – Add GPS to Many Photos",
    description: "Add GPS to many photos at once in your browser and download a ZIP, with CSV import for per-photo locations. JPG, PNG, WebP, HEIC saved as JPG. No account.",
    canonical: "/batch-geotag-photos",
    ogType: "website",
    keywords: "batch geotag photos, bulk photo geotagging, geotag multiple photos, csv photo geotag, bulk image gps tagger, add gps to multiple photos online, photo batch location editor"
  },
  privacy: {
    title: "Privacy Policy – How We Handle Your Photos and Data",
    description: "How FreeGeoTagger handles your data: photos processed locally in your browser, cookie use, advertising partners, and your GDPR and CCPA rights.",
    canonical: "/privacy",
    ogType: "article",
    keywords: "freegeotagger privacy policy, photo metadata privacy, exif data privacy, browser based photo processing"
  },
  terms: {
    title: "Terms of Service – Using the FreeGeoTagger Tools Free",
    description: "The terms for using FreeGeoTagger's free photo geotagging and GPS Finder tools, including acceptable use, disclaimers and limits of liability.",
    canonical: "/terms",
    ogType: "article",
    keywords: "freegeotagger terms of service, geotagging tool terms, acceptable use policy"
  },
  cookies: {
    title: "Cookie Policy – Cookies, Consent and How to Opt Out",
    description: "Which cookies FreeGeoTagger uses for analytics and Adsterra ads, how consent works for EEA and UK visitors, and how to control cookies in your browser.",
    canonical: "/cookies",
    ogType: "article",
    keywords: "freegeotagger cookie policy, consent mode v2, advertising cookies, analytics cookies control"
  },
  disclaimer: {
    title: "Disclaimer – Accuracy, Limits and Editorial Disclosures",
    description: "FreeGeoTagger's disclaimer: GPS metadata is editable and not proof of location, no search-ranking guarantees, and tool comparisons are editorial opinion.",
    canonical: "/disclaimer",
    ogType: "article",
    keywords: "freegeotagger disclaimer, geotag accuracy disclaimer, exif gps limitations"
  },
  about: {
    title: "About FreeGeoTagger – Free Browser Photo Geotagging Tool",
    description: "Learn who builds FreeGeoTagger, why it processes photos locally in your browser, and how the free geotagging and GPS Finder tools protect your photos.",
    canonical: "/about",
    ogType: "article",
    keywords: "about FreeGeoTagger, photo geotagging tool, free GPS photo metadata tool, private image geotagging"
  },
  contact: {
    title: "Contact FreeGeoTagger – Support and Site Questions",
    description: "Contact FreeGeoTagger with questions about photo geotagging, EXIF GPS data, privacy or site content. Email us and include the page URL in question.",
    canonical: "/contact",
    ogType: "article",
    keywords: "contact FreeGeoTagger, geotagging support, photo GPS metadata help, FreeGeoTagger email"
  },
  blog: {
    title: "Geotagging Guides: Add, Change & Remove Photo Location",
    description: "Step-by-step guides to geotag photos on iPhone and Android, fix wrong locations, remove GPS before sharing, read EXIF data and geotag for business.",
    canonical: "/blog",
    ogType: "website",
    keywords: "photo geotagging guide, exif gps tutorial, add gps to photos, geotag photos how to, geotagging tips for photographers"
  },
  blogRealEstate: {
    title: "Geotag Real Estate Photos: Add GPS to Listing Photos",
    description: "Add GPS coordinates to real estate listing photos in your browser, in bulk with a ZIP download. Keep property photo libraries consistent and easy to sort.",
    canonical: "/blog/how-to-geotag-photos-for-real-estate",
    ogType: "article",
    keywords: "geotag real estate photos, add gps to listing photos, real estate photo geotagging, MLS geotagged photos, property photo location"
  },
  blogExifGps: {
    title: "What Is EXIF Data? Photo Metadata and GPS Explained",
    description: "EXIF is the hidden data inside a photo: camera, settings, date taken and often GPS location. What it stores, how to view it and how to remove it.",
    canonical: "/blog/what-is-exif-gps-metadata",
    ogType: "article",
    keywords: "what is EXIF GPS metadata, EXIF GPS explained, how does photo GPS work, photo location metadata, GPS in JPEG"
  },
  blogIphone: {
    title: "How to Geotag iPhone Photos: Add or Change Location (HEIC)",
    description: "Add or change location on iPhone photos in the Photos app, or geotag many at once in your browser. Our tool saves HEIC photos as JPG, explained here.",
    canonical: "/blog/how-to-add-gps-to-iphone-photos",
    ogType: "article",
    keywords: "add gps to iphone photos, geotag iphone photos, add location to iphone photo, iphone photo missing location, ios photo gps"
  },
  blogGbp: {
    title: "Geotag Photos for Google Business Profile: What Works",
    description: "What geotagging can and can't do for a Google Business Profile, plus a free way to add GPS to business photos in bulk. Honest guide, no ranking promises.",
    canonical: "/blog/how-to-geotag-photos-for-google-business-profile",
    ogType: "article",
    keywords: "geotag photos google business profile, add gps to google business photos, google maps photo geotagging, local seo photo metadata, geotag business photos free, gbp photo optimization"
  },
  blogAndroid: {
    title: "How to Geotag Photos on Android: Add or Change Location",
    description: "Turn on location tags in your Android camera, fix missing or wrong GPS, and geotag photos in your browser with no app to install and no upload.",
    canonical: "/blog/how-to-geotag-photos-android",
    ogType: "article",
    keywords: "geotag photos android, add gps to android photos, android photo missing location, geotagging android photos free, add location to android photo, fix android photo no location"
  },
  blogBestTools: {
    title: "Best Geotagging Tools 2026: Free and Paid Compared",
    description: "Online and desktop geotagging tools compared on price, batch limits, upload vs in-browser processing and HEIC support. Includes our own tool, disclosed.",
    canonical: "/blog/best-free-photo-geotagging-tools",
    ogType: "article",
    keywords: "best photo geotagging tools, free geotagging software 2026, photo geotagging tool comparison, best free geotagging app, online geotagging tool, geotag photos free software"
  },
  blogRemoveGps: {
    title: "How to Remove Location from Photos on iPhone & Android",
    description: "Turn off location tags, strip GPS from existing photos on iPhone, Android, Windows and Mac, and check a file before you share it. Free, step by step.",
    canonical: "/blog/how-to-remove-gps-data-from-photos",
    ogType: "article",
    keywords: "remove gps data from photos, delete photo location data, strip exif gps, remove location from photo iphone, remove geotag android, photo privacy metadata"
  },
  blogFixWrongGps: {
    title: "Fix Wrong GPS Location on Photos – Change Photo Location",
    description: "Photo pinned to the wrong place? See why photo GPS goes wrong and how to correct the coordinates in your browser, free, with no upload and no account.",
    canonical: "/blog/how-to-fix-wrong-gps-location-on-photos",
    ogType: "article",
    keywords: "fix wrong gps location photo, change photo location data, edit photo gps coordinates, photo shows wrong location, correct exif gps, photo location wrong google photos"
  },
  whatIsGeotagging: {
    title: "What Is Geotagging? Geotag Meaning & How to Geotag Photos",
    description: "Geotagging adds GPS coordinates to a photo's metadata. What a geotag is, how it works, its privacy risks, and how to add, check or remove one for free.",
    canonical: "/what-is-geotagging",
    ogType: "article",
    keywords: "what is geotagging, geotag meaning, geotagging photos, geo tag, how to geotag photos, geotagging privacy"
  },
  shutterCount: {
    title: "Camera Shutter Count Checker Online – Free, No Upload",
    description: "Check a camera's shutter count from an original JPG or RAW file in your browser. Nikon, Sony, Pentax and Fujifilm maker notes read locally, never uploaded.",
    canonical: "/shutter-count-checker",
    ogType: "website",
    keywords: "camera shutter count, shutter count checker, check shutter count, nikon shutter count, canon shutter count, sony shutter count, shutter actuations"
  },
  metadataRemover: {
    title: "Metadata Remover Online – Remove Metadata from Photos",
    description: "Remove metadata from photos in bulk in your browser: EXIF, GPS, XMP and IPTC stripped without re-encoding. Free, no account, files never uploaded, ZIP out.",
    canonical: "/metadata-remover",
    ogType: "website",
    keywords: "metadata remover, remove metadata from photo, remove metadata online, photo metadata remover, metadata cleaner, clean metadata, strip metadata"
  },
  exifRemover: {
    title: "EXIF Remover Online – Remove EXIF Data from Photos Free",
    description: "Remove EXIF data from JPG, PNG, WebP and HEIC photos in your browser, with a before/after field list and verified-clean check. HEIC saved as JPG. Free.",
    canonical: "/exif-remover",
    ogType: "website",
    keywords: "exif remover, remove exif data, exif data remover, remove exif, strip exif data, exif cleaner, delete exif data from photo"
  },
  removeVideoMetadata: {
    title: "Remove Metadata from Video Online – MP4 & MOV, No Upload",
    description: "Strip GPS location, dates and XMP from MP4 and MOV videos in your browser without re-encoding, so quality is untouched. Free, no account, never uploaded.",
    canonical: "/remove-metadata-from-video",
    ogType: "website",
    keywords: "remove metadata from video, video metadata remover, remove location from video, strip video gps, mp4 metadata remover, mov metadata"
  },
  geotaggedSample: {
    title: "Geotagged Photos Sample – Free Download with Real GPS",
    description: "Download free sample geotagged photos with real EXIF GPS coordinates for testing geotagging tools, EXIF viewers and map apps. Five cities, JPG and ZIP.",
    canonical: "/geotagged-photos-sample",
    ogType: "website",
    keywords: "geotagged photos sample, sample geotagged photo, geotagged image example, gps photo sample download, exif gps test photo"
  },
  pdfMetadataRemover: {
    title: "PDF Metadata Remover Online – Strip Title & Author Free",
    description: "Remove PDF metadata in your browser: title, author, dates, XMP and document ID blanked without touching content. Free, no account, files never uploaded.",
    canonical: "/pdf-metadata-remover",
    ogType: "website",
    keywords: "pdf metadata remover, remove pdf metadata, strip pdf author, pdf metadata cleaner, remove title from pdf"
  },
  addTimestamp: {
    title: "Add Timestamp to Photo Online Free – Date Stamp Photos",
    description: "Add a date and time stamp to photos in your browser, in bulk, using each photo's EXIF date taken. Free, no account, photos never uploaded. ZIP download.",
    canonical: "/add-timestamp-to-photo",
    ogType: "website",
    keywords: "add timestamp to photo, timestamp photo, date stamp photo online, add date to photo, photo timestamp overlay, how to tell when a photo was taken"
  },
  blogAddLocation: {
    title: "How to Add Location to a Photo: iPhone, Android & Online",
    description: "Add location to a photo that has none: iPhone and Android steps, Google Photos limits, and a free browser tool to geotag any photo with no upload.",
    canonical: "/blog/how-to-add-location-to-a-photo",
    ogType: "article",
    keywords: "how to add location to a photo, how to geotag a photo, add location to photo online, add geotag to photo, photo missing location"
  },
  blogGeotaggingApps: {
    title: "Best Geotagging Apps 2026: iPhone & Android Camera Apps",
    description: "Geotagging apps for iPhone and Android compared: camera apps that stamp GPS on photos, offline options and free picks. Honest notes, no invented ratings.",
    canonical: "/blog/best-geotagging-apps",
    ogType: "article",
    keywords: "geotagging app, geotag app, geotagging app free, best gps camera app, geotag photos app iphone android"
  }
};
