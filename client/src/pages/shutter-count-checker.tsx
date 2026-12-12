import { useState } from "react";
import { Link } from "wouter";
import { ToolPageLayout, FileDrop } from "@/components/tool-page";
import { SEO_CONFIG } from "@/lib/seo";
import { readShutterCount, ShutterCountResult } from "@/lib/new-tools-utils";
import { trackEvent, trackFilesAdded, trackToolError } from "@/lib/analytics";

const FAQS = [
  { q: "How do I check my camera's shutter count?", a: "Take a photo with the camera, copy the original JPG or RAW file to your computer or phone without editing it, and drop it into the checker above. If the camera stores an actuation count in its maker notes, it is read and shown instantly in your browser." },
  { q: "Which cameras store a shutter count in photo files?", a: "Nikon stores it plainly (maker-note tag 0x00A7), Pentax and Ricoh GR store it encoded with the capture date and time, Sony stores it enciphered on most Alpha bodies, and Fujifilm stores an image count. Canon does not write an actuation count into files for most EOS models." },
  { q: "Why does my Canon photo show no shutter count?", a: "Because Canon does not write the count into JPEG or CR2 files on consumer EOS bodies. The IMG_1234 file number is a sequence counter, not an actuation count. Canon counts are read over USB with EOS Utility or a service tool." },
  { q: "Is the shutter count the same as the number of photos taken?", a: "Not exactly. Depending on the brand it can include electronic-shutter actuations, exclude Live View or video actuations, or wrap at a limit. It is best treated as an odometer reading for comparing used bodies, not an exact photo tally." },
  { q: "Are my photos uploaded?", a: "No. The file is read in your browser and only the maker-note block is parsed. Nothing is uploaded to a server. The site does use Google Analytics and Adsterra advertising, which may set cookies." },
  { q: "What shutter count is too high for a used camera?", a: "It depends on the model class. Entry-level DSLRs are often rated around 100,000 actuations, enthusiast bodies around 150,000–200,000, and pro bodies 300,000 or more. Ratings are manufacturer test figures, not a hard expiry — a well-kept body can pass its rating, and a neglected one can fail before it." },
];

interface Row { name: string; result: ShutterCountResult }

export default function ShutterCountChecker() {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);

  const onFiles = async (files: File[]) => {
    trackFilesAdded("shutter_count_checker", files);
    setBusy(true);
    const out: Row[] = [];
    let found = 0;
    for (const file of files) {
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const result = readShutterCount(bytes);
        if (result.shutterCount !== null) found++;
        out.push({ name: file.name, result });
      } catch {
        out.push({
          name: file.name,
          result: { make: null, model: null, shutterCount: null, mechanicalShutterCount: null, imageCount: null, hasMakerNote: false, note: "This file could not be read." },
        });
      }
    }
    setRows(out);
    setBusy(false);
    trackEvent("tool_complete", { tool: "shutter_count_checker", file_count: files.length, success_count: found, fail_count: files.length - found });
    if (found === 0) trackToolError("shutter_count_checker", "no_count_found", files.length);
  };

  return (
    <ToolPageLayout
      seo={SEO_CONFIG.shutterCount}
      schemaId="shutter-count"
      appName="Camera Shutter Count Checker"
      h1="Camera Shutter Count Checker"
      intro={<>Check a camera's shutter count from an original photo — the file is read in your browser and never uploaded. Works with Nikon, Sony, Pentax, Ricoh and Fujifilm files that store the count; Canon's limits are explained honestly below.</>}
      faqs={FAQS}
      tool={
        <div className="space-y-4">
          <FileDrop
            accept=".jpg,.jpeg,.nef,.arw,.pef,.dng,.raf,.cr2,.orf,.tif,.tiff,image/jpeg"
            multiple
            label="Drop original camera photos here, or click to choose"
            hint="JPG or RAW (NEF, ARW, PEF, DNG, RAF) straight from the camera. Edited or re-shared copies usually have the count stripped."
            onFiles={onFiles}
          />
          {busy && <p className="text-sm text-muted-foreground">Reading maker notes…</p>}
          {rows.map(({ name, result }) => (
            <div key={name} className="rounded-lg border border-border p-4">
              <p className="font-medium text-sm truncate">{name}</p>
              <p className="text-sm text-muted-foreground">
                {[result.make, result.model].filter(Boolean).join(" ") || "Camera not identified"}
              </p>
              {result.shutterCount !== null ? (
                <p className="mt-2 text-3xl font-extrabold tracking-tight">
                  {result.shutterCount.toLocaleString("en-US")}
                  <span className="ml-2 text-sm font-medium text-muted-foreground">shutter actuations</span>
                </p>
              ) : (
                <p className="mt-2 text-lg font-bold">No shutter count stored in this file</p>
              )}
              {result.mechanicalShutterCount !== null && (
                <p className="text-sm text-muted-foreground">Mechanical actuations: {result.mechanicalShutterCount.toLocaleString("en-US")}</p>
              )}
              {result.imageCount !== null && result.imageCount !== result.shutterCount && (
                <p className="text-sm text-muted-foreground">Image count: {result.imageCount.toLocaleString("en-US")}</p>
              )}
              <p className="mt-2 text-sm text-muted-foreground">{result.note}</p>
            </div>
          ))}
        </div>
      }
    >
      <h2>How to check shutter count</h2>
      <ol>
        <li>Take a fresh photo with the camera (any settings, JPG is fine).</li>
        <li>Copy the <strong>original file</strong> from the card — do not open and re-save it in an editor, and do not send it through WhatsApp or social apps, which strip maker notes.</li>
        <li>Drop it into the checker above. The count is read from the maker-note block inside the file, locally in your browser.</li>
      </ol>
      <p>The shutter count is not part of standard EXIF. It lives in the <em>maker notes</em>, a private block each manufacturer formats differently — which is why some brands give a clean number, some encode it, and some do not store it in files at all. You can inspect the rest of a file's metadata with our <Link href="/exif-viewer">EXIF viewer</Link>.</p>

      <h2>Nikon shutter count</h2>
      <p>Nikon is the straightforward case: the maker notes carry a plain <strong>ShutterCount</strong> value (tag 0x00A7), and many bodies also record a separate mechanical count. On mirrorless Z bodies the headline number can include electronic-shutter actuations, which cause no mechanical wear — if a mechanical count is present, we show it alongside.</p>

      <h2>Canon shutter count</h2>
      <p>Canon is the disappointing case. For most EOS bodies — Rebel, xxD, 5D/6D/7D and the EOS R line's JPEGs — Canon does not write an actuation count into the photo file, so no website can read one from a photo. The <code>IMG_1234</code> sequence number is not a shutter count and resets with cards and folders. To get a Canon count, connect the camera over USB and use Canon EOS Utility or a dedicated service tool. Old 1D-series bodies are the exception; their FileInfo block is read above when present.</p>

      <h2>Sony shutter count</h2>
      <p>Sony Alpha bodies store the count inside an enciphered maker-note block (tag 0x9050), at an offset that changes between model generations. We decode it for the generations with a verified offset (A7 III/IV, A9, A1, A6x00 series, A7C, ZV-E10 and the newest A6700/A7C II generation among others) and say so plainly when a model's offset is not verified, rather than guessing. Sony's compact DSC/RX cameras do not expose a count in their files.</p>

      <h2>Pentax, Ricoh and Fujifilm</h2>
      <p>Pentax DSLRs and Ricoh GR III/IV store the count encoded against the capture date and time; we decode it the same way desktop tools do. Note that servicing can reset it and Live View/video actuations are excluded. Fujifilm stores an image count in its maker notes; some generations keep only 15 bits, so very high counts can wrap past 32,767.</p>

      <h2>Buying a used camera: reading the number</h2>
      <p>Ask the seller for a fresh original photo from the body and check it yourself — a screenshot of someone else's checker proves nothing. Compare the count with the model's rated shutter life, but treat the rating as a test figure, not an expiry date. A low count on a body with a worn mount, dead pixels or a tired battery is still a worn camera; a high count on a pro body that was serviced can be the better buy.</p>
    </ToolPageLayout>
  );
}
