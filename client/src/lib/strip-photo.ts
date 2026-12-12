import { stripImageMetadata, detectImageFormat } from "./new-tools-utils";
import { extractExifData } from "./exif-utils";
import type { ProcessedFile } from "@/components/tool-page";

const MIME: Record<string, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const EXT: Record<string, string> = { jpeg: "jpg", png: "png", webp: "webp" };

/**
 * Strip all metadata blocks from one photo, with a before/after field
 * count from the EXIF parser and a read-back verification scan.
 * HEIC is converted locally first and saved as JPG (stated on-page).
 */
export async function stripPhotoFile(file: File, suffix: string): Promise<ProcessedFile> {
  const lower = file.name.toLowerCase();
  let bytes = new Uint8Array(await file.arrayBuffer());
  let convertedFromHeic = false;
  if (lower.endsWith(".heic") || lower.endsWith(".heif") || detectImageFormat(bytes) === "heic") {
    const { convertHeicToJpeg } = await import("./geotag-utils");
    const jpeg = await convertHeicToJpeg(file);
    bytes = new Uint8Array(await jpeg.arrayBuffer());
    convertedFromHeic = true;
  }
  const format = detectImageFormat(bytes);
  if (format === "unknown" || format === "heic") {
    throw new Error("Unsupported format — use JPG, PNG, WebP or HEIC.");
  }

  const before = await extractExifData(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, file.name).catch(() => null);
  const beforeCount = before?.rawTagsList.length ?? 0;
  const fieldsBefore = (before?.rawTagsList ?? []).slice(0, 6).map((t) => t.name);

  const stripped = stripImageMetadata(bytes);
  const after = await extractExifData(
    stripped.bytes.buffer.slice(stripped.bytes.byteOffset, stripped.bytes.byteOffset + stripped.bytes.byteLength) as ArrayBuffer,
    file.name,
  ).catch(() => null);
  const afterCount = after?.rawTagsList.length ?? 0;
  const verified = stripped.verifiedClean && afterCount === 0;

  const base = file.name.replace(/\.[^.]+$/, "");
  const detailParts = [
    stripped.removed.length > 0 ? `Removed: ${stripped.removed.join(", ")}` : "No metadata blocks found — file already clean",
    `EXIF fields ${beforeCount} → ${afterCount}`,
    ...(fieldsBefore.length > 0 ? [`was: ${fieldsBefore.join(", ")}${beforeCount > 6 ? "…" : ""}`] : []),
    ...(convertedFromHeic ? ["HEIC converted and saved as JPG"] : []),
    "pixels not re-encoded",
  ];

  return {
    name: `${base}-${suffix}.${EXT[format]}`,
    blob: new Blob([stripped.bytes.buffer.slice(stripped.bytes.byteOffset, stripped.bytes.byteOffset + stripped.bytes.byteLength) as ArrayBuffer], { type: MIME[format] }),
    detail: detailParts.join(" · "),
    verified,
  };
}
