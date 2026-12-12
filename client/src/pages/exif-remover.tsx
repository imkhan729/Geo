import { Link } from "wouter";
import { ToolPageLayout, BatchTool } from "@/components/tool-page";
import { SEO_CONFIG } from "@/lib/seo";
import { stripPhotoFile } from "@/lib/strip-photo";

const FAQS = [
  { q: "How do I remove EXIF data from a photo?", a: "Drop the photo into the tool above and click Remove EXIF data. The EXIF block — camera, date, GPS and maker notes — is deleted in your browser, the result is verified by reading the cleaned file back, and you download the clean copy." },
  { q: "What EXIF data gets removed?", a: "Everything in the EXIF block: GPS coordinates, date and time taken, camera and lens model, exposure settings, serial numbers and maker notes. The tool lists the fields it found before removal and the count afterwards (which should be zero)." },
  { q: "Does removing EXIF data affect image quality?", a: "No for JPG, PNG and WebP: the EXIF block is deleted without touching the pixel data, so nothing is re-encoded. HEIC photos are converted locally and saved as JPG, which is a re-encode — the original HEIC on your device is unchanged." },
  { q: "EXIF remover or metadata remover — what's the difference?", a: "This page is EXIF-focused, with a before/after field list per photo. The metadata remover is the bulk tool for every metadata type at once (EXIF, XMP, IPTC, comments). Both delete the same EXIF block; pick based on whether you want the detailed field report or the fastest batch clean." },
  { q: "Can I remove only the GPS and keep the rest of the EXIF?", a: "Yes — use our Remove GPS tool, which strips only the location fields and keeps camera and date information." },
  { q: "Are my photos uploaded?", a: "No. Processing happens in your browser; files are never uploaded to a server. The site uses Google Analytics and Adsterra advertising, which may set cookies." },
];

export default function ExifRemover() {
  return (
    <ToolPageLayout
      seo={SEO_CONFIG.exifRemover}
      schemaId="exif-remover"
      appName="EXIF Remover"
      h1="EXIF Remover – Remove EXIF Data from Photos"
      intro={<>Remove EXIF data from photos in your browser — GPS location, camera, date and maker notes — with a before/after field list and a verified-clean read-back for every file. Free, no account, nothing uploaded. HEIC files are saved as JPG.</>}
      faqs={FAQS}
      tool={
        <BatchTool
          toolId="exif_remover"
          accept=".jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp"
          dropLabel="Drop photos here, or click to choose"
          dropHint="JPG, PNG, WebP or HEIC (saved as JPG). Batch supported, ZIP download."
          processLabel="Remove EXIF data"
          process={(file) => stripPhotoFile(file, "no-exif")}
        />
      }
    >
      <h2>What is EXIF data, and why remove it?</h2>
      <p>EXIF is the metadata standard cameras and phones write into every photo: when it was taken, with what camera and lens, at what settings — and, if location was on, the GPS coordinates of where you were standing. That is gold for organising your own library and a privacy leak in a file you share. A single photo posted to a forum or sent as an email attachment can reveal your home address to anyone who opens it in an <Link href="/exif-viewer">EXIF viewer</Link>. Our guide on <Link href="/blog/what-is-exif-gps-metadata">what EXIF data is</Link> explains the structure in detail.</p>

      <h2>How the removal is verified</h2>
      <p>Most "EXIF removers" ask you to trust them. This one shows its work: before removal it lists the EXIF fields it found in each photo; after removal it re-parses the cleaned file and reports the field count, which should read <strong>EXIF fields N → 0</strong>, plus a scan for any remaining metadata blocks. If anything survives, the result says so instead of claiming success.</p>
      <p>The pixel data is not re-encoded for JPG, PNG or WebP — the EXIF header block is deleted and the image bytes are left exactly as they were, so quality is unchanged. HEIC is converted in your browser and saved as JPG.</p>

      <h2>Which remover do you need?</h2>
      <ul>
        <li><strong>Only the location is sensitive</strong> (keep camera/date): <Link href="/remove-gps-from-photo">remove GPS from photos</Link>.</li>
        <li><strong>Everything must go, in bulk</strong> (EXIF + XMP + IPTC + comments): <Link href="/metadata-remover">metadata remover</Link>.</li>
        <li><strong>You want the field-by-field report</strong>: this page.</li>
        <li><strong>Video or PDF instead of a photo</strong>: <Link href="/remove-metadata-from-video">video metadata remover</Link> or <Link href="/pdf-metadata-remover">PDF metadata remover</Link>.</li>
      </ul>
      <p>Keep the original file for your archive and share the cleaned copy. And check the picture itself before posting — a street sign or house number in frame reveals as much as any GPS tag.</p>
    </ToolPageLayout>
  );
}
