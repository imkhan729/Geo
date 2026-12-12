/**
 * Functional tests for the December 2026 tool engines
 * (client/src/lib/new-tools-utils.ts) using synthetic files built
 * byte-by-byte, plus read-back of the generated sample photos.
 * Run: npx tsx script/test-new-tools.ts
 */
import fs from "fs";
// @ts-expect-error piexifjs ships no types
import piexif from "piexifjs";
import path from "path";
import {
  readShutterCount, stripImageMetadata, scanImageMetadata,
  stripVideoMetadata, scanVideoMetadata, stripPdfMetadata, scanPdfMetadata,
  readDateTaken, parseExifDate, formatTimestamp, timestampOrigin,
  SAMPLE_PHOTOS, asciiBytes, concat,
} from "../client/src/lib/new-tools-utils";

let passed = 0;
let failed = 0;
const assert = (cond: boolean, name: string) => {
  if (cond) { console.log("  ✓ " + name); passed++; }
  else { console.error("  ✗ FAIL: " + name); failed++; }
};

// ── TIFF builder (little-endian) ─────────────────────────────────────────────
type Entry = { tag: number; type: number; count: number; value: Uint8Array };
const TYPE_SIZES: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 7: 1 };
function buildIfd(entries: Entry[], ifdOffset: number, dataStart: number): { ifd: Uint8Array; data: Uint8Array } {
  const ifd = new Uint8Array(2 + entries.length * 12 + 4);
  const view = new DataView(ifd.buffer);
  view.setUint16(0, entries.length, true);
  const dataParts: Uint8Array[] = [];
  let dataCursor = dataStart;
  entries.forEach((entry, i) => {
    const e = 2 + i * 12;
    view.setUint16(e, entry.tag, true);
    view.setUint16(e + 2, entry.type, true);
    view.setUint32(e + 4, entry.count, true);
    if (entry.value.length <= 4) {
      ifd.set(entry.value, e + 8);
    } else {
      view.setUint32(e + 8, dataCursor, true);
      dataParts.push(entry.value);
      dataCursor += entry.value.length;
      if (dataCursor % 2) { dataParts.push(new Uint8Array([0])); dataCursor++; }
    }
  });
  void ifdOffset;
  return { ifd, data: concat(dataParts) };
}
const asciiEntry = (tag: number, text: string): Entry => ({
  tag, type: 2, count: text.length + 1, value: concat([asciiBytes(text), new Uint8Array([0])]),
});
const longEntry = (tag: number, value: number): Entry => {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, value, true);
  return { tag, type: 4, count: 1, value: b };
};
const shortEntry = (tag: number, value: number): Entry => {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, value, true);
  return { tag, type: 3, count: 1, value: b };
};
const undefEntry = (tag: number, value: Uint8Array): Entry => ({ tag, type: 7, count: value.length, value });

/** JPEG wrapping a TIFF with Make/Model + ExifIFD MakerNote. */
function jpegWithMakerNote(make: string, model: string, makerNote: Uint8Array): Uint8Array {
  // Layout: TIFF header(8) IFD0, IFD0 data, ExifIFD, ExifIFD data (maker note)
  const ifd0Entries: Entry[] = [asciiEntry(0x010f, make), asciiEntry(0x0110, model), longEntry(0x8769, 0)];
  const ifd0Size = 2 + ifd0Entries.length * 12 + 4;
  const ifd0DataSize = ifd0Entries.reduce((sum, e) => sum + (e.value.length > 4 ? e.value.length + (e.value.length % 2) : 0), 0);
  const exifIfdOffset = 8 + ifd0Size + ifd0DataSize;
  ifd0Entries[2] = longEntry(0x8769, exifIfdOffset);
  const ifd0 = buildIfd(ifd0Entries, 8, 8 + ifd0Size);
  const exifEntries: Entry[] = [undefEntry(0x927c, makerNote)];
  const exifIfdSize = 2 + 12 + 4;
  const exif = buildIfd(exifEntries, exifIfdOffset, exifIfdOffset + exifIfdSize);
  const header = new Uint8Array(8);
  header.set(asciiBytes("II"), 0);
  const hv = new DataView(header.buffer);
  hv.setUint16(2, 42, true);
  hv.setUint32(4, 8, true);
  const tiff = concat([header, ifd0.ifd, ifd0.data, exif.ifd, exif.data]);
  const app1Len = 2 + 6 + tiff.length;
  const app1 = new Uint8Array(2 + app1Len);
  app1[0] = 0xff; app1[1] = 0xe1;
  app1[2] = (app1Len >> 8) & 0xff; app1[3] = app1Len & 0xff;
  app1.set(asciiBytes("Exif\0\0"), 4);
  app1.set(tiff, 10);
  return concat([new Uint8Array([0xff, 0xd8]), app1, new Uint8Array([0xff, 0xd9])]);
}

console.log("\n🧪 New tool engines\n");

// ── Nikon ──
{
  const innerEntries = [longEntry(0x00a7, 48213), longEntry(0x0037, 40000), longEntry(0x00a5, 49000)];
  const innerIfdSize = 2 + innerEntries.length * 12 + 4;
  const inner = buildIfd(innerEntries, 8, 8 + innerIfdSize);
  const innerHeader = new Uint8Array(8);
  innerHeader.set(asciiBytes("II"), 0);
  const ihv = new DataView(innerHeader.buffer);
  ihv.setUint16(2, 42, true);
  ihv.setUint32(4, 8, true);
  const makerNote = concat([asciiBytes("Nikon\0\x02\x00\x00\x00"), innerHeader, inner.ifd, inner.data]);
  const result = readShutterCount(jpegWithMakerNote("NIKON CORPORATION", "NIKON Z 6", makerNote));
  assert(result.shutterCount === 48213, `Nikon shutter count 48213 (got ${result.shutterCount})`);
  assert(result.mechanicalShutterCount === 40000, "Nikon mechanical count");
  assert(result.imageCount === 49000, "Nikon image count");
}

// ── Sony (enciphered 0x9050, A7 III offset 0x3a) ──
{
  const plain = new Uint8Array(0x60);
  new DataView(plain.buffer).setUint32(0x3a, 12345, true);
  const encrypted = Uint8Array.from(plain, (b) => (b < 249 ? (b * b * b) % 249 : b));
  // Sony maker note: raw IFD, value offsets relative to outer TIFF base.
  // Our builder places the maker note at a known offset only via the ExifIFD;
  // instead emulate by building the IFD with the block inline-sized > 4 and
  // patching: simpler to test through a TIFF whose maker note IFD entry
  // points into the maker note itself is wrong for Sony, so build manually:
  // TIFF: header(8) IFD0(3 entries) data, ExifIFD(1 entry) then maker note.
  const make = "SONY", model = "ILCE-7M3";
  const ifd0Entries: Entry[] = [asciiEntry(0x010f, make), asciiEntry(0x0110, model), longEntry(0x8769, 0)];
  const ifd0Size = 2 + 3 * 12 + 4;
  const ifd0DataSize = ifd0Entries.reduce((s, e) => s + (e.value.length > 4 ? e.value.length + (e.value.length % 2) : 0), 0);
  const exifOffset = 8 + ifd0Size + ifd0DataSize;
  ifd0Entries[2] = longEntry(0x8769, exifOffset);
  const ifd0 = buildIfd(ifd0Entries, 8, 8 + ifd0Size);
  const makerNoteOffset = exifOffset + (2 + 12 + 4);
  // Maker-note IFD: one entry 0x9050, value after the IFD.
  const blockOffset = makerNoteOffset + 2 + 12 + 4;
  const mnIfd = new Uint8Array(2 + 12 + 4);
  const mv = new DataView(mnIfd.buffer);
  mv.setUint16(0, 1, true);
  mv.setUint16(2, 0x9050, true);
  mv.setUint16(4, 7, true);
  mv.setUint32(6, encrypted.length, true);
  mv.setUint32(10, blockOffset, true); // relative to TIFF base (Sony style)
  const makerNote = concat([mnIfd, encrypted]);
  const exif = buildIfd([undefEntry(0x927c, makerNote)], exifOffset, makerNoteOffset);
  const header = new Uint8Array(8);
  header.set(asciiBytes("II"), 0);
  const hv = new DataView(header.buffer);
  hv.setUint16(2, 42, true);
  hv.setUint32(4, 8, true);
  const tiff = concat([header, ifd0.ifd, ifd0.data, exif.ifd, exif.data]);
  const app1Len = 2 + 6 + tiff.length;
  const app1 = new Uint8Array(2 + app1Len);
  app1[0] = 0xff; app1[1] = 0xe1;
  app1[2] = (app1Len >> 8) & 0xff; app1[3] = app1Len & 0xff;
  app1.set(asciiBytes("Exif\0\0"), 4);
  app1.set(tiff, 10);
  const jpeg = concat([new Uint8Array([0xff, 0xd8]), app1, new Uint8Array([0xff, 0xd9])]);
  const result = readShutterCount(jpeg);
  assert(result.shutterCount === 12345, `Sony shutter count 12345 (got ${result.shutterCount}: ${result.note})`);
}

// ── Pentax (known vector: raw F426ED8D, date 07D80302, time 0C0117 → 1648) ──
{
  const entries = [
    undefEntry(0x0006, new Uint8Array([0x07, 0xd8, 0x03, 0x02])),
    undefEntry(0x0007, new Uint8Array([0x0c, 0x01, 0x17])),
    undefEntry(0x005d, new Uint8Array([0xf4, 0x26, 0xed, 0x8d])),
  ];
  const headerLen = 10; // "PENTAX \0" + "II"
  const ifdSize = 2 + entries.length * 12 + 4;
  const built = buildIfd(entries, headerLen, headerLen + ifdSize);
  const makerNote = concat([asciiBytes("PENTAX \0II"), built.ifd, built.data]);
  const result = readShutterCount(jpegWithMakerNote("PENTAX", "PENTAX K10D", makerNote));
  assert(result.shutterCount === 1648, `Pentax shutter count 1648 (got ${result.shutterCount})`);
}

// ── Fujifilm ──
{
  const entries = [shortEntry(0x1438, 0x8000 | 5000)];
  const built = buildIfd(entries, 12, 12 + 2 + 12 + 4);
  const offset = new Uint8Array(4);
  new DataView(offset.buffer).setUint32(0, 12, true);
  const makerNote = concat([asciiBytes("FUJIFILM"), offset, built.ifd, built.data]);
  const result = readShutterCount(jpegWithMakerNote("FUJIFILM", "X-T4", makerNote));
  assert(result.shutterCount === 5000, `Fujifilm image count 5000 (got ${result.shutterCount})`);
}

// ── Canon: honest no-count ──
{
  const built = buildIfd([shortEntry(0x0001, 1)], 0, 18);
  const makerNote = concat([built.ifd, built.data]);
  const result = readShutterCount(jpegWithMakerNote("Canon", "Canon EOS R6", makerNote));
  assert(result.shutterCount === null && /Canon does not store/.test(result.note), "Canon honest no-count note");
}

// ── Sample photos: GPS read-back + strip ──
{
  for (const sample of SAMPLE_PHOTOS) {
    const bytes = new Uint8Array(fs.readFileSync(path.resolve("client/public/samples", sample.file)));
    const dataUrl = "data:image/jpeg;base64," + Buffer.from(bytes).toString("base64");
    const exif = piexif.load(dataUrl);
    const lat = piexif.GPSHelper.dmsRationalToDeg(exif.GPS[piexif.GPSIFD.GPSLatitude], exif.GPS[piexif.GPSIFD.GPSLatitudeRef]);
    const lng = piexif.GPSHelper.dmsRationalToDeg(exif.GPS[piexif.GPSIFD.GPSLongitude], exif.GPS[piexif.GPSIFD.GPSLongitudeRef]);
    assert(Math.abs(lat - sample.latitude) < 0.001 && Math.abs(lng - sample.longitude) < 0.001,
      `${sample.file} GPS read-back ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    assert(readDateTaken(bytes) === "2026:12:12 12:00:00", `${sample.file} date taken`);
    const stripped = stripImageMetadata(bytes);
    assert(stripped.verifiedClean && scanImageMetadata(stripped.bytes).length === 0,
      `${sample.file} metadata strip verified (${stripped.removed.join(", ")})`);
    assert(stripped.bytes.length < bytes.length, `${sample.file} stripped smaller`);
  }
  const zip = fs.readFileSync(path.resolve("client/public/samples/geotagged-photos-sample.zip"));
  assert(zip.length > 100000 && zip[0] === 0x50 && zip[1] === 0x4b, "sample ZIP exists");
}

// ── PNG / WebP strip ──
{
  const chunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(12 + data.length);
    new DataView(out.buffer).setUint32(0, data.length, false);
    out.set(asciiBytes(type), 4);
    out.set(data, 8);
    return out;
  };
  const png = concat([
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", new Uint8Array(13)),
    chunk("tEXt", asciiBytes("Author\0Secret")),
    chunk("eXIf", new Uint8Array([0x49, 0x49, 0x2a, 0x00])),
    chunk("IDAT", new Uint8Array([1, 2, 3])),
    chunk("IEND", new Uint8Array(0)),
  ]);
  const strippedPng = stripImageMetadata(png);
  assert(strippedPng.verifiedClean && !Buffer.from(strippedPng.bytes).includes("Secret"), "PNG metadata stripped");

  const riffChunk = (type: string, data: Uint8Array) => {
    const padded = data.length + (data.length % 2);
    const out = new Uint8Array(8 + padded);
    out.set(asciiBytes(type), 0);
    new DataView(out.buffer).setUint32(4, data.length, true);
    out.set(data, 8);
    return out;
  };
  const vp8x = new Uint8Array(10);
  vp8x[0] = 0x0c; // EXIF + XMP flags
  const webpBody = concat([riffChunk("VP8X", vp8x), riffChunk("EXIF", asciiBytes("gpsdata")), riffChunk("XMP ", asciiBytes("<x/>")), riffChunk("VP8L", new Uint8Array([9, 9]))]);
  const webp = concat([asciiBytes("RIFF"), new Uint8Array(4), asciiBytes("WEBP"), webpBody]);
  new DataView(webp.buffer).setUint32(4, 4 + webpBody.length, true);
  const strippedWebp = stripImageMetadata(webp);
  assert(strippedWebp.verifiedClean && !Buffer.from(strippedWebp.bytes).includes("gpsdata"), "WebP metadata stripped");
  assert((strippedWebp.bytes[20] & 0x0c) === 0, "WebP VP8X flags cleared");
}

// ── Video strip ──
{
  const box = (type: string, payload: Uint8Array) => {
    const out = new Uint8Array(8 + payload.length);
    new DataView(out.buffer).setUint32(0, out.length, false);
    out.set(asciiBytes(type), 4);
    out.set(payload, 8);
    return out;
  };
  const mvhd = new Uint8Array(32);
  mvhd[7] = 1; // creation time nonzero
  const mp4 = concat([
    box("ftyp", asciiBytes("isom0000isom")),
    box("moov", concat([
      box("mvhd", mvhd),
      box("udta", concat([box("©xyz", asciiBytes("+40.7128-074.0060/"))])),
      box("meta", asciiBytes("title-secret")),
    ])),
    box("mdat", new Uint8Array([1, 2, 3, 4, 5])),
  ]);
  const result = stripVideoMetadata(mp4);
  assert(result.verifiedClean && scanVideoMetadata(result.bytes).length === 0, "MP4 metadata boxes blanked");
  assert(result.bytes.length === mp4.length, "MP4 size unchanged (no re-encode)");
  assert(!Buffer.from(result.bytes).includes("40.7128"), "MP4 GPS string gone");
  assert(Buffer.from(result.bytes).includes("mdat"), "MP4 mdat intact");
}

// ── PDF strip ──
{
  const pdfText = `%PDF-1.7
1 0 obj<</Type/Catalog/Pages 2 0 R/Metadata 3 0 R>>endobj
3 0 obj<</Type/Metadata/Subtype/XML/Length 60>>stream
<x:xmpmeta><dc:creator>Secret Author</dc:creator></x:xmpmeta>
endstream endobj
4 0 obj<</Title (Secret Title)/Author (Jane Doe)/Producer (Test)>>endobj
trailer<</Root 1 0 R/Info 4 0 R/ID [<0123456789ABCDEF><FEDCBA9876543210>]>>
%%EOF`;
  const pdf = asciiBytes(pdfText);
  const result = stripPdfMetadata(pdf);
  const outText = Buffer.from(result.bytes).toString("latin1");
  assert(result.verifiedClean && scanPdfMetadata(result.bytes).length === 0, "PDF metadata blanked");
  assert(result.bytes.length === pdf.length, "PDF size unchanged");
  assert(!outText.includes("Secret") && !outText.includes("Jane Doe"), "PDF secrets gone");
  assert(outText.includes("/Type/Catalog"), "PDF content intact");
  let threw = false;
  try { stripPdfMetadata(asciiBytes("%PDF-1.7 trailer<</Encrypt 5 0 R>>")); } catch { threw = true; }
  assert(threw, "Encrypted PDF rejected");
}

// ── Timestamp helpers ──
{
  const date = parseExifDate("2026:12:12 20:15:00");
  assert(date !== null && formatTimestamp(date, "iso", true) === "2026-12-12 20:15", "timestamp ISO format");
  assert(date !== null && formatTimestamp(date, "us", false) === "12/12/2026", "timestamp US format");
  const origin = timestampOrigin(1200, 800, 200, 40, "bottom-right", 20);
  assert(origin.x === 980 && origin.y === 740, "timestamp origin bottom-right");
}

console.log(`\ntest-new-tools: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
