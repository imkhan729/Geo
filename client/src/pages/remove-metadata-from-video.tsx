import { Link } from "wouter";
import { ToolPageLayout, BatchTool } from "@/components/tool-page";
import { SEO_CONFIG } from "@/lib/seo";
import { stripVideoMetadata } from "@/lib/new-tools-utils";

const FAQS = [
  { q: "How do I remove location metadata from a video?", a: "Drop the MP4 or MOV file into the tool above and click Remove video metadata. The user-data box that holds GPS coordinates, the metadata box and XMP are blanked in your browser, and you download the cleaned video. Nothing is uploaded." },
  { q: "Does this re-encode or compress my video?", a: "No. The metadata boxes are blanked in place, so the audio and video streams are byte-identical and quality is untouched. The cleaned file is the same size as the original, because the emptied boxes become free space rather than being cut out." },
  { q: "Which formats are supported?", a: "MP4 and MOV (the ISO-BMFF family), which covers most phone and camera recordings. MKV, AVI and WebM use different containers and are not supported here." },
  { q: "What metadata is removed from the video?", a: "The udta box (which holds GPS location, title and similar tags), the meta box, XMP/uuid boxes, and the creation/modification timestamps in the movie, track and media headers. A read-back scan verifies no metadata boxes remain." },
  { q: "Will the cleaned video still play everywhere?", a: "Yes. Blanking boxes into standard free boxes keeps the file structure valid, and no stream data changes. Players simply see no location, title or dates." },
  { q: "Are my videos uploaded?", a: "No. Processing happens in your browser, so even large recordings never leave your device — though very large files are limited by your device's memory. The site uses Google Analytics and Adsterra advertising, which may set cookies." },
];

export default function RemoveMetadataFromVideo() {
  return (
    <ToolPageLayout
      seo={SEO_CONFIG.removeVideoMetadata}
      schemaId="remove-video-metadata"
      appName="Video Metadata Remover"
      h1="Remove Metadata from Video (MP4 & MOV)"
      intro={<>Strip GPS location, recording dates and XMP from MP4 and MOV videos in your browser — <strong>without re-encoding</strong>, so quality is untouched and the file never leaves your device. Free, no account.</>}
      faqs={FAQS}
      tool={
        <BatchTool
          toolId="video_metadata_remover"
          accept=".mp4,.mov,.m4v,video/mp4,video/quicktime"
          dropLabel="Drop MP4 or MOV videos here, or click to choose"
          dropHint="Processed locally — large files are limited by device memory. Same file size out, streams untouched."
          processLabel="Remove video metadata"
          process={async (file) => {
            const bytes = new Uint8Array(await file.arrayBuffer());
            const result = stripVideoMetadata(bytes);
            const base = file.name.replace(/\.[^.]+$/, "");
            const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
            return {
              name: `${base}-no-metadata.${ext}`,
              blob: new Blob([result.bytes.buffer.slice(result.bytes.byteOffset, result.bytes.byteOffset + result.bytes.byteLength) as ArrayBuffer], { type: file.type || "video/mp4" }),
              detail: result.removed.length > 0
                ? `Removed: ${result.removed.join(", ")} · no re-encode, same size`
                : "No metadata boxes found — file already clean",
              verified: result.verifiedClean,
            };
          }}
        />
      }
    >
      <h2>Your videos carry location too</h2>
      <p>Phones embed GPS coordinates, recording time and device details into MP4 and MOV files, in metadata boxes alongside the audio and video streams. Share the original file — by email, cloud link or a platform that serves originals — and anyone can read exactly where and when it was recorded. It is the video equivalent of photo EXIF, and it deserves the same check before sharing. For photos, use the <Link href="/metadata-remover">metadata remover</Link> or <Link href="/remove-gps-from-photo">remove GPS from photos</Link>.</p>

      <h2>How removal works without re-encoding</h2>
      <p>An MP4 file is a series of labelled boxes. Location and tags live in the <code>udta</code> box, descriptive metadata in <code>meta</code>, and XMP in <code>uuid</code> boxes; creation and modification times sit in the <code>mvhd</code>, <code>tkhd</code> and <code>mdhd</code> headers. Cutting boxes out would shift every byte offset the file uses to find its frames, so instead this tool blanks them in place: the box becomes a standard <code>free</code> box with zeroed contents, timestamps are zeroed, and the streams stay byte-identical. The output is the same size as the input — that is expected, and it is why playback and quality are unaffected. A read-back scan then confirms no metadata boxes remain.</p>

      <h2>Limits, stated plainly</h2>
      <ul>
        <li>MP4/MOV only. MKV, AVI and WebM are different containers and are rejected rather than half-processed.</li>
        <li>Very large recordings are limited by your device's memory, since the file is processed locally.</li>
        <li>This removes container metadata. It cannot remove location clues visible in the footage itself, burned-in timestamps, or audio that names a place.</li>
        <li>Keep the original for your archive; share the cleaned copy.</li>
      </ul>
    </ToolPageLayout>
  );
}
