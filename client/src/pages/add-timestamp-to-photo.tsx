import { useState } from "react";
import { Link } from "wouter";
import { ToolPageLayout, BatchTool } from "@/components/tool-page";
import { SEO_CONFIG } from "@/lib/seo";
import {
  readDateTaken, parseExifDate, formatTimestamp, timestampOrigin,
  TimestampFormat, TimestampPosition, detectImageFormat,
} from "@/lib/new-tools-utils";

const FAQS = [
  { q: "How do I add a timestamp to a photo?", a: "Drop photos into the tool above, choose the date format and corner, and click Add timestamp. Each photo is stamped with its EXIF date taken when available, or the date you pick. Everything runs in your browser; nothing is uploaded." },
  { q: "How can I tell when a photo was taken?", a: "Check the EXIF DateTimeOriginal field in the original file — this tool reads it for the stamp, and our EXIF viewer shows it along with camera and GPS data. If the file came from a social app or messenger, the date is usually stripped and only the file's modified date remains, which is not reliable." },
  { q: "Does the timestamp change the photo's EXIF date?", a: "No. The stamp is drawn onto the pixels of the downloaded copy, like a camera date imprint. The EXIF block of the copy is not rewritten with a new date, and your original file is unchanged." },
  { q: "What if my photo has no EXIF date?", a: "The tool falls back to the date you select in the controls (today by default) and says so in the result line for that file, so a guessed date is never passed off as the capture date." },
  { q: "Does stamping reduce quality?", a: "The stamped copy is re-encoded as JPG (or PNG) because pixels change — that is unavoidable for a visible stamp. Quality is kept high (92% JPEG), and HEIC photos are converted locally and saved as JPG." },
  { q: "Are my photos uploaded?", a: "No. Stamping happens on a canvas in your browser and files are never uploaded to a server. The site uses Google Analytics and Adsterra advertising, which may set cookies." },
];

async function stampPhoto(
  file: File,
  opts: { format: TimestampFormat; position: TimestampPosition; withTime: boolean; fallback: Date },
) {
  const lower = file.name.toLowerCase();
  let blob: Blob = file;
  let bytes = new Uint8Array(await file.arrayBuffer());
  let converted = false;
  if (lower.endsWith(".heic") || lower.endsWith(".heif") || detectImageFormat(bytes) === "heic") {
    const { convertHeicToJpeg } = await import("@/lib/geotag-utils");
    blob = await convertHeicToJpeg(file);
    bytes = new Uint8Array(await blob.arrayBuffer());
    converted = true;
  }
  const exifDate = parseExifDate(readDateTaken(bytes));
  const date = exifDate ?? opts.fallback;
  const text = formatTimestamp(date, opts.format, opts.withTime);

  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  ctx.drawImage(bitmap, 0, 0);
  const fontSize = Math.max(18, Math.round(bitmap.width * 0.032));
  ctx.font = `bold ${fontSize}px Arial, Helvetica, sans-serif`;
  const textW = ctx.measureText(text).width;
  const margin = Math.round(fontSize * 0.7);
  const { x, y } = timestampOrigin(bitmap.width, bitmap.height, textW, fontSize, opts.position, margin);
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  const pad = Math.round(fontSize * 0.35);
  ctx.fillRect(x - pad, y - pad, textW + pad * 2, fontSize + pad * 2);
  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "top";
  ctx.fillText(text, x, y);

  const outBlob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not render the stamped photo."))), "image/jpeg", 0.92),
  );
  const base = file.name.replace(/\.[^.]+$/, "");
  return {
    name: `${base}-timestamped.jpg`,
    blob: outBlob,
    detail: `Stamped "${text}" (${exifDate ? "EXIF date taken" : "your chosen date — no EXIF date in file"})${converted ? " · HEIC saved as JPG" : ""}`,
  };
}

export default function AddTimestampToPhoto() {
  const [format, setFormat] = useState<TimestampFormat>("iso");
  const [position, setPosition] = useState<TimestampPosition>("bottom-right");
  const [withTime, setWithTime] = useState(true);
  const [fallback, setFallback] = useState(() => new Date().toISOString().slice(0, 10));

  const selectClass = "rounded-lg border border-border bg-background px-3 py-2 text-sm";
  return (
    <ToolPageLayout
      seo={SEO_CONFIG.addTimestamp}
      schemaId="add-timestamp"
      appName="Add Timestamp to Photo"
      h1="Add Timestamp to Photo"
      intro={<>Add a date stamp to photos in bulk, using each photo's EXIF date taken when the file has one. Runs in your browser, nothing uploaded, ZIP download. HEIC photos are saved as JPG.</>}
      faqs={FAQS}
      tool={
        <BatchTool
          toolId="add_timestamp"
          accept=".jpg,.jpeg,.png,.webp,.heic,.heif,image/jpeg,image/png,image/webp"
          dropLabel="Drop photos here, or click to choose"
          dropHint="JPG, PNG, WebP or HEIC (saved as JPG). Batch supported."
          processLabel="Add timestamp"
          processKey={`${format}|${position}|${withTime}|${fallback}`}
          process={(file) =>
            stampPhoto(file, {
              format, position, withTime,
              fallback: new Date(`${fallback}T12:00:00`),
            })
          }
          extraControls={
            <div className="flex flex-wrap gap-3 items-end">
              <label className="text-sm">
                <span className="block text-muted-foreground mb-1">Date format</span>
                <select className={selectClass} value={format} onChange={(e) => setFormat(e.target.value as TimestampFormat)}>
                  <option value="iso">2026-12-12</option>
                  <option value="us">12/12/2026 (US)</option>
                  <option value="eu">12/12/2026 (EU)</option>
                  <option value="long">December 12, 2026</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="block text-muted-foreground mb-1">Position</span>
                <select className={selectClass} value={position} onChange={(e) => setPosition(e.target.value as TimestampPosition)}>
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                  <option value="top-right">Top right</option>
                  <option value="top-left">Top left</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="block text-muted-foreground mb-1">Fallback date (no EXIF)</span>
                <input type="date" className={selectClass} value={fallback} onChange={(e) => setFallback(e.target.value)} />
              </label>
              <label className="text-sm flex items-center gap-2 pb-2">
                <input type="checkbox" checked={withTime} onChange={(e) => setWithTime(e.target.checked)} />
                Include time
              </label>
            </div>
          }
        />
      }
    >
      <h2>How to tell when a photo was taken</h2>
      <p>The reliable answer is the EXIF <strong>DateTimeOriginal</strong> field inside the original file — the moment the shutter fired, recorded by the camera. This tool reads that field for every photo and stamps it onto the copy; if a file has no EXIF date, the result line says the stamp used your chosen date instead, so nothing is passed off as a capture date. To inspect dates alongside camera and GPS data, use the <Link href="/exif-viewer">EXIF viewer</Link>. Beware the file's "modified" date in your file manager: copying, editing and downloading all change it, and photos from social apps and messengers usually arrive with EXIF stripped entirely.</p>

      <h2>Why stamp a photo?</h2>
      <ul>
        <li><strong>Evidence and records</strong> — rentals, deliveries, site inspections and insurance photos where the date must be visible in the image itself, not just in metadata a platform can strip.</li>
        <li><strong>Family archives</strong> — prints and albums that make sense years later without opening file properties.</li>
        <li><strong>Listings and reports</strong> — a visible date that survives screenshots and re-uploads.</li>
      </ul>
      <p>A burned-in stamp is only as honest as the date behind it. EXIF dates can be edited, and the fallback date is whatever you pick — for anything contested, keep the original file with its metadata intact and share the stamped copy alongside it. If you also need the location in the file, <Link href="/">geotag the photo</Link> first, then stamp the copy.</p>
    </ToolPageLayout>
  );
}
