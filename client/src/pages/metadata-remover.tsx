import { Link } from "wouter";
import { ToolPageLayout, BatchTool } from "@/components/tool-page";
import { SEO_CONFIG } from "@/lib/seo";
import { stripPhotoFile } from "@/lib/strip-photo";

const FAQS = [
  { q: "How do I remove metadata from a photo?", a: "Drop the photo into the tool above and click Remove metadata. EXIF, GPS, XMP and IPTC blocks are stripped in your browser and you download a clean copy. The original file on your device is not changed." },
  { q: "What metadata does this remove?", a: "For JPEG: the EXIF block (camera, date, GPS, maker notes), the XMP block, IPTC/Photoshop data and comments. For PNG: eXIf and text/time chunks. For WebP: EXIF and XMP chunks. The ICC colour profile is kept on purpose so colours do not shift." },
  { q: "Does removing metadata reduce photo quality?", a: "No. Metadata lives in header blocks separate from the pixel data. We remove those blocks without decoding or re-encoding the image, so the pixels are byte-identical. HEIC files are the exception: they are converted locally and saved as JPG, which is a re-encode." },
  { q: "Metadata remover vs EXIF remover vs Remove GPS — which do I need?", a: "This page removes every metadata block in bulk. The EXIF remover focuses on the EXIF block with a field-by-field before/after list. Remove GPS strips only the location and keeps camera settings. If you are sharing publicly and want everything gone, use this page." },
  { q: "Are my photos uploaded?", a: "No. Files are processed in your browser and never uploaded to a server. The site uses Google Analytics and Adsterra advertising, which may set cookies; analytics never receives file names, contents or coordinates." },
  { q: "Can metadata be recovered after removal?", a: "Not from the cleaned copy — the blocks are deleted, not hidden. Anyone with your original file still has the metadata, so share the cleaned copy, not the original." },
];

export default function MetadataRemover() {
  return (
    <ToolPageLayout
      seo={SEO_CONFIG.metadataRemover}
      schemaId="metadata-remover"
      appName="Metadata Remover"
      h1="Metadata Remover – Remove Metadata from Photos"
      intro={<>Remove <strong>all</strong> metadata from photos in bulk — EXIF, GPS location, XMP and IPTC — in your browser, without re-encoding the pixels and without uploading anything. Free, no account, ZIP download for batches.</>}
      faqs={FAQS}
      tool={
        <BatchTool
          toolId="metadata_remover"
          accept=".jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp"
          dropLabel="Drop photos here, or click to choose"
          dropHint="JPG, PNG, WebP or HEIC (saved as JPG). Batch supported. Files never leave your device."
          processLabel="Remove metadata"
          process={(file) => stripPhotoFile(file, "no-metadata")}
        />
      }
    >
      <h2>What metadata is hiding in your photos?</h2>
      <p>A typical phone photo carries far more than pixels: the GPS coordinates where it was taken, the exact date and time, camera and lens model, exposure settings, sometimes a device serial number, and editing history in XMP. Marketplaces, forums and email attachments usually pass the file through untouched, so anyone who downloads it can read all of that with a free <Link href="/exif-viewer">EXIF viewer</Link>. Social apps strip metadata on upload; most other sharing routes do not.</p>

      <h2>How this metadata remover works</h2>
      <p>Photo formats store metadata in labelled header blocks, separate from the compressed pixel data. This tool deletes those blocks — APP1 EXIF and XMP, APP13 IPTC and comments in JPEG; eXIf and text chunks in PNG; EXIF and XMP chunks in WebP — and leaves the pixel data byte-identical, so there is no quality loss and no re-compression. Afterwards it re-scans the cleaned file and reports the read-back result for every photo, so "removed" is verified, not assumed.</p>
      <p>One deliberate exception: the ICC colour profile is kept. Removing it can shift colours in wide-gamut photos, and a colour profile contains no personal data. If you need the location gone but want to keep camera settings, use <Link href="/remove-gps-from-photo">remove GPS from photos</Link> instead; if you want the field-by-field EXIF view, use the <Link href="/exif-remover">EXIF remover</Link>. For videos and PDFs there are dedicated tools: <Link href="/remove-metadata-from-video">remove metadata from video</Link> and <Link href="/pdf-metadata-remover">PDF metadata remover</Link>.</p>

      <h2>When to strip metadata</h2>
      <ul>
        <li><strong>Selling or listing photos</strong> — marketplace downloads keep GPS; a listing photo can reveal your home address.</li>
        <li><strong>Sharing children's or home photos</strong> outside closed family groups.</li>
        <li><strong>Work documents and screenshots</strong> that carry author, software and timestamps.</li>
        <li><strong>Before publishing</strong> anywhere that serves the original file.</li>
      </ul>
      <p>Keep your originals. Metadata is useful for your own library — sorting by place and date, proving when a photo was taken — so clean the copy you share, not the archive. And remember a cleaned photo can still reveal location visually: street signs, landmarks and reflections are in the pixels, not the metadata.</p>
    </ToolPageLayout>
  );
}
