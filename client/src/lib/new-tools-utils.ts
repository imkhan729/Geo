/**
 * Pure byte-level engines for the December 2026 tool pages:
 * shutter-count checker, metadata remover, EXIF remover,
 * video metadata remover, PDF metadata remover, timestamp tool.
 *
 * Everything here runs on Uint8Array so the exact same code is exercised
 * by script/test-new-tools.ts in Node and by the browser pages.
 * No uploads anywhere: callers read files locally.
 */

// ─────────────────────────────────────────────────────────────────────────────
// Shared helpers
// ─────────────────────────────────────────────────────────────────────────────

export function ascii(bytes: Uint8Array, start: number, length: number): string {
  let out = "";
  for (let i = 0; i < length && start + i < bytes.length; i++) {
    out += String.fromCharCode(bytes[start + i]);
  }
  return out;
}

export function startsWithAscii(bytes: Uint8Array, start: number, text: string): boolean {
  return ascii(bytes, start, text.length) === text;
}

export type ImageFormat = "jpeg" | "png" | "webp" | "heic" | "unknown";

export function detectImageFormat(bytes: Uint8Array): ImageFormat {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(bytes, 1, 3) === "PNG") return "png";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "webp";
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp" && /heic|heix|hevc|mif1|msf1/.test(ascii(bytes, 8, 4))) return "heic";
  return "unknown";
}

// ─────────────────────────────────────────────────────────────────────────────
// TIFF / EXIF parsing (for shutter count + date-taken)
// ─────────────────────────────────────────────────────────────────────────────

const TYPE_SIZES: Record<number, number> = {
  1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 13: 4,
};

export interface TiffEntry {
  tag: number;
  type: number;
  count: number;
  /** Offset of the value bytes inside the TIFF block. */
  valueOffset: number;
  /** Raw value bytes (count * typeSize), already dereferenced. */
  raw: Uint8Array;
}

export class TiffReader {
  readonly littleEndian: boolean;
  constructor(
    readonly bytes: Uint8Array,
    readonly base: number, // offset of TIFF header inside bytes
  ) {
    const order = ascii(bytes, base, 2);
    if (order !== "II" && order !== "MM") throw new Error("Not a TIFF block");
    this.littleEndian = order === "II";
    if (this.u16(base + 2) !== 42) throw new Error("Bad TIFF magic");
  }

  u16(off: number): number {
    const b = this.bytes;
    return this.littleEndian ? b[off] | (b[off + 1] << 8) : (b[off] << 8) | b[off + 1];
  }

  u32(off: number): number {
    const b = this.bytes;
    return this.littleEndian
      ? (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0
      : ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0;
  }

  firstIfdOffset(): number {
    return this.u32(this.base + 4);
  }

  /** Read an IFD at `offset` relative to the TIFF base. */
  readIfd(offset: number): TiffEntry[] {
    const abs = this.base + offset;
    if (abs + 2 > this.bytes.length) return [];
    const count = this.u16(abs);
    const entries: TiffEntry[] = [];
    for (let i = 0; i < count; i++) {
      const e = abs + 2 + i * 12;
      if (e + 12 > this.bytes.length) break;
      const tag = this.u16(e);
      const type = this.u16(e + 2);
      const cnt = this.u32(e + 4);
      const size = (TYPE_SIZES[type] ?? 1) * cnt;
      const valueOffset = size <= 4 ? e + 8 : this.base + this.u32(e + 8);
      const raw = this.bytes.slice(valueOffset, valueOffset + size);
      entries.push({ tag, type, count: cnt, valueOffset, raw });
    }
    return entries;
  }

  entryNumber(entry: TiffEntry): number | null {
    if (entry.raw.length === 0) return null;
    const view = new DataView(entry.raw.buffer, entry.raw.byteOffset, entry.raw.byteLength);
    switch (entry.type) {
      case 1: case 6: case 7: return entry.raw[0];
      case 3: return view.getUint16(0, this.littleEndian);
      case 8: return view.getInt16(0, this.littleEndian);
      case 4: case 13: return view.getUint32(0, this.littleEndian);
      case 9: return view.getInt32(0, this.littleEndian);
      default: return null;
    }
  }

  entryString(entry: TiffEntry): string {
    return ascii(entry.raw, 0, entry.raw.length).replace(/\0.*$/, "").trim();
  }
}

/** Locate the EXIF TIFF block inside a JPEG. Returns offset or -1. */
export function findJpegExifTiff(bytes: Uint8Array): number {
  if (detectImageFormat(bytes) !== "jpeg") return -1;
  let pos = 2;
  while (pos + 4 <= bytes.length) {
    if (bytes[pos] !== 0xff) return -1;
    const marker = bytes[pos + 1];
    if (marker === 0xda || marker === 0xd9) break; // SOS / EOI
    const len = (bytes[pos + 2] << 8) | bytes[pos + 3];
    if (marker === 0xe1 && startsWithAscii(bytes, pos + 4, "Exif\0\0")) {
      return pos + 4 + 6;
    }
    pos += 2 + len;
  }
  return -1;
}

/** TIFF block for JPEG (APP1 Exif) or a bare TIFF/RAW file (NEF/ARW/PEF/DNG/CR2…). */
export function findTiffBase(bytes: Uint8Array): number {
  const jpeg = findJpegExifTiff(bytes);
  if (jpeg >= 0) return jpeg;
  const order = ascii(bytes, 0, 2);
  if ((order === "II" || order === "MM") && bytes.length > 8) {
    const magic = order === "II" ? bytes[2] | (bytes[3] << 8) : (bytes[2] << 8) | bytes[3];
    // 42 = TIFF; CR2 uses 42 too; RW2 uses 0x55 — not supported.
    if (magic === 42) return 0;
  }
  return -1;
}

// ─────────────────────────────────────────────────────────────────────────────
// Shutter count
// ─────────────────────────────────────────────────────────────────────────────

export interface ShutterCountResult {
  make: string | null;
  model: string | null;
  /** Actuation count when the file genuinely stores one, else null. */
  shutterCount: number | null;
  mechanicalShutterCount: number | null;
  imageCount: number | null;
  /** How the number was obtained, or why there is none. Honest, user-facing. */
  note: string;
  /** True when a MakerNote block exists at all. */
  hasMakerNote: boolean;
}

function sonyDecrypt(block: Uint8Array): Uint8Array {
  // Sony enciphers tag 0x9050 with c = (b^3) % 249 for b < 249; bytes
  // 249–255 pass through unchanged. Cubing is a bijection mod 249, so
  // build the inverse table once.
  const inverse = new Uint8Array(256);
  for (let b = 0; b < 249; b++) inverse[(b * b * b) % 249] = b;
  for (let b = 249; b < 256; b++) inverse[b] = b;
  const out = new Uint8Array(block.length);
  for (let i = 0; i < block.length; i++) out[i] = inverse[block[i]];
  return out;
}

/** Sony count offset inside decrypted 0x9050 depends on the model generation. */
function sonyCountOffset(model: string): number | null {
  const m = model.toUpperCase();
  if (/ILCE-6700|ILCE-7CM2|ILCE-7CR|ILCE-1M2|ILCE-7M5|ILCE-7RM6|ILME-FX2/.test(m)) return 0x000a;
  if (/ILCE-7RM2|ILCE-7SM2|ILCE-7M3|ILCE-7RM3|ILCE-7M4|ILCE-7RM4|ILCE-7RM5|ILCE-7SM3|ILCE-9|ILCE-1\b|ILCE-6100|ILCE-6300|ILCE-6400|ILCE-6500|ILCE-6600|ILCE-7C\b|ZV-E10(?!M2)/.test(m)) return 0x003a;
  if (/ILCE-7\b|ILCE-7R\b|ILCE-7S\b|ILCE-7M2|SLT-|NEX-/.test(m)) return 0x0032;
  return null;
}

export function readShutterCount(bytes: Uint8Array): ShutterCountResult {
  const result: ShutterCountResult = {
    make: null, model: null, shutterCount: null,
    mechanicalShutterCount: null, imageCount: null,
    note: "", hasMakerNote: false,
  };
  const base = findTiffBase(bytes);
  if (base < 0) {
    result.note = "No EXIF block found. Shutter count lives in the camera's maker notes, so use an original JPG or RAW file straight from the camera — edited or re-shared copies usually have it stripped.";
    return result;
  }
  let tiff: TiffReader;
  try {
    tiff = new TiffReader(bytes, base);
  } catch {
    result.note = "The EXIF block in this file could not be parsed.";
    return result;
  }
  const ifd0 = tiff.readIfd(tiff.firstIfdOffset());
  const find = (entries: TiffEntry[], tag: number) => entries.find((e) => e.tag === tag);
  const makeEntry = find(ifd0, 0x010f);
  const modelEntry = find(ifd0, 0x0110);
  result.make = makeEntry ? tiff.entryString(makeEntry) : null;
  result.model = modelEntry ? tiff.entryString(modelEntry) : null;

  const exifPtr = find(ifd0, 0x8769);
  const exifIfd = exifPtr ? tiff.readIfd(tiff.entryNumber(exifPtr) ?? 0) : [];
  const makerNote = find(exifIfd, 0x927c);
  if (!makerNote || makerNote.raw.length < 4) {
    result.note = "This file has EXIF data but no maker notes, so no shutter count is stored in it. That is normal for edited exports and photos passed through messaging or social apps.";
    return result;
  }
  result.hasMakerNote = true;
  const mn = makerNote.raw;
  const mnAbs = makerNote.valueOffset;
  const make = (result.make ?? "").toLowerCase();

  const readMakerIfd = (headerBytes: number, endian: "II" | "MM" | null, offsetBase: number) => {
    // Build a TiffReader over a synthetic header placed at the maker-note IFD.
    // Instead, parse manually: entry count then 12-byte entries.
    const start = mnAbs + headerBytes;
    const le = endian ? endian === "II" : tiff.littleEndian;
    const u16 = (off: number) => (le ? bytes[off] | (bytes[off + 1] << 8) : (bytes[off] << 8) | bytes[off + 1]);
    const u32 = (off: number) =>
      le
        ? (bytes[off] | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) >>> 0
        : ((bytes[off] << 24) | (bytes[off + 1] << 16) | (bytes[off + 2] << 8) | bytes[off + 3]) >>> 0;
    if (start + 2 > bytes.length) return { map: new Map<number, TiffEntry>(), le, u16, u32 };
    const count = u16(start);
    const map = new Map<number, TiffEntry>();
    for (let i = 0; i < count; i++) {
      const e = start + 2 + i * 12;
      if (e + 12 > bytes.length) break;
      const tag = u16(e);
      const type = u16(e + 2);
      const cnt = u32(e + 4);
      const size = (TYPE_SIZES[type] ?? 1) * cnt;
      const valueOffset = size <= 4 ? e + 8 : offsetBase + u32(e + 8);
      map.set(tag, { tag, type, count: cnt, valueOffset, raw: bytes.slice(valueOffset, valueOffset + size) });
    }
    return { map, le, u16, u32 };
  };

  const num = (entry: TiffEntry | undefined, le: boolean): number | null => {
    if (!entry || entry.raw.length === 0) return null;
    const view = new DataView(entry.raw.buffer, entry.raw.byteOffset, entry.raw.byteLength);
    if (entry.type === 3 && entry.raw.length >= 2) return view.getUint16(0, le);
    if (entry.type === 4 && entry.raw.length >= 4) return view.getUint32(0, le);
    if (entry.type === 9 && entry.raw.length >= 4) return view.getInt32(0, le);
    if (entry.raw.length >= 4) return view.getUint32(0, le);
    if (entry.raw.length >= 2) return view.getUint16(0, le);
    return entry.raw[0];
  };

  try {
    if (make.includes("nikon") || startsWithAscii(mn, 0, "Nikon")) {
      // "Nikon\0" + 2 version bytes + 2 reserved, then an embedded TIFF
      // header at +10; IFD offsets are relative to that header.
      const inner = new TiffReader(bytes, mnAbs + 10);
      const entries = inner.readIfd(inner.firstIfdOffset());
      const get = (tag: number) => {
        const e = entries.find((x) => x.tag === tag);
        return e ? inner.entryNumber(e) : null;
      };
      result.shutterCount = get(0x00a7);
      result.mechanicalShutterCount = get(0x0037);
      result.imageCount = get(0x00a5);
      result.note = result.shutterCount !== null
        ? "Read from the Nikon maker-note ShutterCount tag (0x00A7). On bodies with electronic shutter this includes electronic actuations."
        : "Nikon maker notes found, but no ShutterCount tag (0x00A7) is present in this file.";
      return result;
    }

    if (make.includes("sony")) {
      // Sony maker note is a raw IFD; value offsets are relative to the
      // outer TIFF base.
      const parsed = readMakerIfd(0, "II", base);
      const block = parsed.map.get(0x9050);
      if (!block) {
        result.note = "Sony maker notes found, but the encrypted counter block (tag 0x9050) is not present. Compact DSC/RX models do not expose a count in their files.";
        return result;
      }
      const offset = sonyCountOffset(result.model ?? "");
      if (offset === null) {
        result.note = `Sony stores the count enciphered in tag 0x9050 at a model-specific offset, and we don't have a verified offset for "${result.model ?? "this model"}", so we won't guess a number.`;
        return result;
      }
      const plain = sonyDecrypt(block.raw);
      if (offset + 4 > plain.length) {
        result.note = "The Sony counter block is shorter than expected for this model, so no count could be read.";
        return result;
      }
      const view = new DataView(plain.buffer, plain.byteOffset, plain.byteLength);
      result.shutterCount = view.getUint32(offset, true);
      result.note = "Decoded from Sony's enciphered maker-note block (tag 0x9050) using the offset for this model generation.";
      return result;
    }

    if (make.includes("pentax") || make.includes("ricoh") || startsWithAscii(mn, 0, "PENTAX") || startsWithAscii(mn, 0, "AOC")) {
      // Header: "PENTAX \0" (8) or "AOC\0" (4), then 2 endianness bytes.
      const header = startsWithAscii(mn, 0, "PENTAX") ? 8 : 4;
      const endian = ascii(mn, header, 2) === "MM" ? "MM" : "II";
      const parsed = readMakerIfd(header + 2, endian, mnAbs);
      const date = parsed.map.get(0x0006)?.raw;
      const time = parsed.map.get(0x0007)?.raw;
      const rawCount = parsed.map.get(0x005d)?.raw;
      if (!date || !time || !rawCount || rawCount.length < 4) {
        result.note = "Pentax/Ricoh maker notes found, but the ShutterCount tag (0x005D) or its date/time key is missing.";
        return result;
      }
      const be32 = (b: Uint8Array) => ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
      const timePadded = new Uint8Array([time[0] ?? 0, time[1] ?? 0, time[2] ?? 0, 0]);
      result.shutterCount = (be32(rawCount) ^ be32(date) ^ ((0xffffffff - be32(timePadded)) >>> 0)) >>> 0;
      result.note = "Decoded from the Pentax/Ricoh ShutterCount tag (0x005D). Note: servicing can reset it, and Live View/video actuations are not included.";
      return result;
    }

    if (make.includes("fujifilm") || startsWithAscii(mn, 0, "FUJIFILM")) {
      // "FUJIFILM" + 4-byte little-endian offset to the IFD, relative to
      // the maker-note start. Offsets inside are also maker-note relative.
      const ifdOffset = mn.length >= 12
        ? (mn[8] | (mn[9] << 8) | (mn[10] << 16) | (mn[11] << 24)) >>> 0
        : 12;
      const parsed = readMakerIfd(ifdOffset, "II", mnAbs);
      const entry = parsed.map.get(0x1438);
      const value = num(entry, true);
      if (value !== null) {
        result.imageCount = value & 0x7fff;
        result.shutterCount = result.imageCount;
        result.note = "Read from the Fujifilm ImageCount tag (0x1438). Some generations store only 15 bits, so counts above 32,767 can wrap.";
      } else {
        result.note = "Fujifilm maker notes found, but no ImageCount tag (0x1438) is present in this file.";
      }
      return result;
    }

    if (make.includes("canon")) {
      // Canon does not write an actuation count into JPEG/CR2 files for
      // consumer EOS bodies (only old 1D-series FileInfo, tag 0x0093).
      const parsed = readMakerIfd(0, null, mnAbs);
      const fileInfo = parsed.map.get(0x0093);
      if (fileInfo && fileInfo.raw.length >= 6 && /EOS-1D|EOS 1D/i.test(result.model ?? "")) {
        const view = new DataView(fileInfo.raw.buffer, fileInfo.raw.byteOffset, fileInfo.raw.byteLength);
        result.shutterCount = view.getUint32(2, tiff.littleEndian);
        result.note = "Read from the Canon 1D-series FileInfo block (maker-note tag 0x0093).";
        return result;
      }
      result.note = "Canon does not store a shutter actuation count in photo files for most EOS models, so there is no number to read here. The file-number sequence (IMG_1234) is not a shutter count. Canon counts are read over USB with EOS Utility or a service tool.";
      return result;
    }
  } catch {
    result.note = "The maker notes in this file could not be decoded safely, so no count is shown rather than a guessed one.";
    return result;
  }

  result.note = `Maker notes are present${result.make ? ` (${result.make})` : ""}, but this brand does not store a shutter count we can decode from the file.`;
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Image metadata stripping (metadata remover + EXIF remover)
// ─────────────────────────────────────────────────────────────────────────────

export interface StripResult {
  bytes: Uint8Array;
  format: ImageFormat;
  /** Human-readable blocks that were removed, e.g. "EXIF (APP1)". */
  removed: string[];
  /** True when a read-back scan finds no remaining metadata blocks. */
  verifiedClean: boolean;
}

const JPEG_METADATA_SEGMENTS: Record<number, string> = {
  0xe1: "EXIF/XMP (APP1)",
  0xed: "IPTC/Photoshop (APP13)",
  0xfe: "Comment (COM)",
};

/**
 * Strip metadata segments without re-encoding pixels.
 * - JPEG: drop APP1 (EXIF + XMP), APP13 (IPTC), COM. APP0/JFIF and the
 *   APP2 ICC colour profile are kept so colours do not shift.
 * - PNG: drop eXIf, tEXt, iTXt, zTXt, tIME. Colour chunks are kept.
 * - WebP: drop EXIF and XMP chunks, clear the VP8X feature flags.
 */
export function stripImageMetadata(input: Uint8Array): StripResult {
  const format = detectImageFormat(input);
  const removed: string[] = [];
  let out: Uint8Array;

  if (format === "jpeg") {
    const parts: Uint8Array[] = [input.slice(0, 2)];
    let pos = 2;
    while (pos + 4 <= input.length) {
      if (input[pos] !== 0xff) break;
      const marker = input[pos + 1];
      if (marker === 0xda) { parts.push(input.slice(pos)); pos = input.length; break; } // SOS: rest is scan data
      if (marker === 0xd9) { parts.push(input.slice(pos, pos + 2)); pos += 2; break; }
      const len = (input[pos + 2] << 8) | input[pos + 3];
      const segment = input.slice(pos, pos + 2 + len);
      if (marker in JPEG_METADATA_SEGMENTS) {
        const label = marker === 0xe1
          ? (startsWithAscii(input, pos + 4, "Exif\0\0") ? "EXIF (APP1)" : "XMP (APP1)")
          : JPEG_METADATA_SEGMENTS[marker];
        if (!removed.includes(label)) removed.push(label);
      } else {
        parts.push(segment);
      }
      pos += 2 + len;
    }
    if (pos < input.length) parts.push(input.slice(pos));
    out = concat(parts);
  } else if (format === "png") {
    const drop = new Set(["eXIf", "tEXt", "iTXt", "zTXt", "tIME"]);
    const parts: Uint8Array[] = [input.slice(0, 8)];
    let pos = 8;
    while (pos + 12 <= input.length) {
      const len = readBe32(input, pos);
      const type = ascii(input, pos + 4, 4);
      const chunk = input.slice(pos, pos + 12 + len);
      if (drop.has(type)) {
        const label = type === "eXIf" ? "EXIF (eXIf)" : `Text/time chunk (${type})`;
        if (!removed.includes(label)) removed.push(label);
      } else {
        parts.push(chunk);
      }
      pos += 12 + len;
      if (type === "IEND") break;
    }
    out = concat(parts);
  } else if (format === "webp") {
    const parts: Uint8Array[] = [];
    let pos = 12;
    let vp8xIndex = -1;
    while (pos + 8 <= input.length) {
      const type = ascii(input, pos, 4);
      const len = readLe32(input, pos + 4);
      const padded = len + (len % 2);
      const chunk = input.slice(pos, pos + 8 + padded);
      if (type === "EXIF" || type === "XMP ") {
        const label = type === "EXIF" ? "EXIF chunk" : "XMP chunk";
        if (!removed.includes(label)) removed.push(label);
      } else {
        if (type === "VP8X") vp8xIndex = parts.length;
        parts.push(chunk);
      }
      pos += 8 + padded;
    }
    if (vp8xIndex >= 0) {
      const vp8x = parts[vp8xIndex].slice();
      // VP8X flags byte: bit 3 = EXIF, bit 2 = XMP. Clear both.
      vp8x[8] &= ~0x0c;
      parts[vp8xIndex] = vp8x;
    }
    const body = concat(parts);
    const header = new Uint8Array(12);
    header.set(asciiBytes("RIFF"), 0);
    writeLe32(header, 4, 4 + body.length);
    header.set(asciiBytes("WEBP"), 8);
    out = concat([header, body]);
  } else {
    throw new Error("Unsupported image format for metadata stripping");
  }

  return { bytes: out, format, removed, verifiedClean: scanImageMetadata(out).length === 0 };
}

/** List metadata blocks still present (used for read-back verification). */
export function scanImageMetadata(bytes: Uint8Array): string[] {
  const found: string[] = [];
  const format = detectImageFormat(bytes);
  if (format === "jpeg") {
    let pos = 2;
    while (pos + 4 <= bytes.length && bytes[pos] === 0xff) {
      const marker = bytes[pos + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const len = (bytes[pos + 2] << 8) | bytes[pos + 3];
      if (marker in JPEG_METADATA_SEGMENTS) found.push(JPEG_METADATA_SEGMENTS[marker]);
      pos += 2 + len;
    }
  } else if (format === "png") {
    let pos = 8;
    while (pos + 12 <= bytes.length) {
      const len = readBe32(bytes, pos);
      const type = ascii(bytes, pos + 4, 4);
      if (["eXIf", "tEXt", "iTXt", "zTXt", "tIME"].includes(type)) found.push(type);
      pos += 12 + len;
      if (type === "IEND") break;
    }
  } else if (format === "webp") {
    let pos = 12;
    while (pos + 8 <= bytes.length) {
      const type = ascii(bytes, pos, 4);
      const len = readLe32(bytes, pos + 4);
      if (type === "EXIF" || type === "XMP ") found.push(type.trim());
      pos += 8 + len + (len % 2);
    }
  }
  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// Video metadata stripping (MP4 / MOV, no re-encode)
// ─────────────────────────────────────────────────────────────────────────────

export interface VideoStripResult {
  bytes: Uint8Array;
  removed: string[];
  verifiedClean: boolean;
}

const VIDEO_METADATA_BOXES = new Set(["udta", "meta", "uuid", "XMP_"]);

/**
 * Blank metadata boxes in place: the box type becomes `free` and its
 * payload is zeroed, so every offset in the file stays valid and the
 * audio/video streams are byte-identical (no re-encode, same file size).
 * Creation/modification times in mvhd/tkhd/mdhd are zeroed too.
 */
export function stripVideoMetadata(input: Uint8Array): VideoStripResult {
  if (input.length < 12 || ascii(input, 4, 4) !== "ftyp") {
    throw new Error("Not an MP4/MOV file (no ftyp box)");
  }
  const out = input.slice();
  const removed: string[] = [];

  const walk = (start: number, end: number, depth: number) => {
    let pos = start;
    while (pos + 8 <= end) {
      let size = readBe32(out, pos);
      const type = ascii(out, pos + 4, 4);
      let header = 8;
      if (size === 1) { size = Number(readBe64(out, pos + 8)); header = 16; }
      else if (size === 0) { size = end - pos; }
      if (size < header || pos + size > end + 8) break;
      const boxEnd = Math.min(pos + size, end);

      if (VIDEO_METADATA_BOXES.has(type) && depth > 0) {
        // Only inside moov/trak — a top-level uuid can be structural.
        out.set(asciiBytes("free"), pos + 4);
        out.fill(0, pos + header, boxEnd);
        const label = type === "udta" ? "User data incl. GPS (udta)"
          : type === "meta" ? "Metadata box (meta)"
          : type === "uuid" ? "XMP/uuid box" : "XMP box";
        if (!removed.includes(label)) removed.push(label);
      } else if (type === "mvhd" || type === "tkhd" || type === "mdhd") {
        const version = out[pos + header];
        const timeBytes = version === 1 ? 16 : 8;
        const before = out.slice(pos + header + 4, pos + header + 4 + timeBytes);
        if (before.some((b) => b !== 0)) {
          out.fill(0, pos + header + 4, pos + header + 4 + timeBytes);
          if (!removed.includes("Creation/modification times")) removed.push("Creation/modification times");
        }
      } else if (["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf"].includes(type)) {
        walk(pos + header, boxEnd, depth + 1);
      }
      pos += size;
    }
  };
  walk(0, out.length, 0);

  return { bytes: out, removed, verifiedClean: scanVideoMetadata(out).length === 0 };
}

export function scanVideoMetadata(bytes: Uint8Array): string[] {
  const found: string[] = [];
  const walk = (start: number, end: number, depth: number) => {
    let pos = start;
    while (pos + 8 <= end) {
      let size = readBe32(bytes, pos);
      const type = ascii(bytes, pos + 4, 4);
      let header = 8;
      if (size === 1) { size = Number(readBe64(bytes, pos + 8)); header = 16; }
      else if (size === 0) { size = end - pos; }
      if (size < header || pos + size > end + 8) break;
      if (VIDEO_METADATA_BOXES.has(type) && depth > 0) found.push(type);
      else if (["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf"].includes(type)) {
        walk(pos + header, Math.min(pos + size, end), depth + 1);
      }
      pos += size;
    }
  };
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp") walk(0, bytes.length, 0);
  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF metadata stripping (blank in place, same file size)
// ─────────────────────────────────────────────────────────────────────────────

export interface PdfStripResult {
  bytes: Uint8Array;
  removed: string[];
  verifiedClean: boolean;
}

const PDF_INFO_KEYS = ["Title", "Author", "Subject", "Keywords", "Creator", "Producer", "CreationDate", "ModDate", "Trapped"];

/**
 * Blank the document-info dictionary values and the XMP metadata stream
 * in place (same byte length, so the xref table stays valid). Content,
 * annotations and attachments are NOT touched — this removes metadata,
 * it does not redact the document.
 */
export function stripPdfMetadata(input: Uint8Array): PdfStripResult {
  if (!startsWithAscii(input, 0, "%PDF-")) throw new Error("Not a PDF file");
  const text = latin1(input);
  if (/\/Encrypt\b/.test(text)) {
    throw new Error("This PDF is encrypted/password-protected, so its metadata cannot be blanked safely here.");
  }
  const out = input.slice();
  const removed: string[] = [];

  const blankRange = (start: number, end: number) => {
    for (let i = start; i < end; i++) {
      if (out[i] !== 0x0a && out[i] !== 0x0d) out[i] = 0x20;
    }
  };

  // 1) Info dictionary string values: /Title ( ... ) and /Title <FEFF...>
  for (const key of PDF_INFO_KEYS) {
    const re = new RegExp(`/${key}\\s*(\\((?:\\\\.|[^\\\\()])*\\)|<[0-9A-Fa-f\\s]*>)`, "g");
    let match: RegExpExecArray | null;
    while ((match = re.exec(text)) !== null) {
      const value = match[1];
      const valueStart = match.index + match[0].length - value.length;
      const inner = value.slice(1, -1);
      if (inner.trim().length > 0) {
        blankRange(valueStart + 1, valueStart + value.length - 1);
        const label = `Document ${key}`;
        if (!removed.includes(label)) removed.push(label);
      }
    }
  }

  // 2) XMP metadata stream: /Type /Metadata ... stream ... endstream
  const metaRe = /\/Type\s*\/Metadata\b[\s\S]*?stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let metaMatch: RegExpExecArray | null;
  while ((metaMatch = metaRe.exec(text)) !== null) {
    const streamStart = metaMatch.index + metaMatch[0].indexOf(metaMatch[1]);
    if (metaMatch[1].trim().length > 0) {
      blankRange(streamStart, streamStart + metaMatch[1].length);
      if (!removed.includes("XMP metadata stream")) removed.push("XMP metadata stream");
    }
  }

  // 3) Trailer /ID [<...><...>]
  const idRe = /\/ID\s*\[\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\]/g;
  let idMatch: RegExpExecArray | null;
  while ((idMatch = idRe.exec(text)) !== null) {
    if (/[1-9A-Fa-f]/.test(idMatch[1] + idMatch[2])) {
      const start = idMatch.index + idMatch[0].indexOf("<");
      for (let i = start; i < idMatch.index + idMatch[0].length; i++) {
        const c = String.fromCharCode(out[i]);
        if (/[0-9A-Fa-f]/.test(c)) out[i] = 0x30; // '0'
      }
      if (!removed.includes("Document ID")) removed.push("Document ID");
    }
  }

  return { bytes: out, removed, verifiedClean: scanPdfMetadata(out).length === 0 };
}

export function scanPdfMetadata(bytes: Uint8Array): string[] {
  const text = latin1(bytes);
  const found: string[] = [];
  for (const key of PDF_INFO_KEYS) {
    const re = new RegExp(`/${key}\\s*(\\((?:\\\\.|[^\\\\()])*\\)|<[0-9A-Fa-f\\s]*>)`);
    const match = re.exec(text);
    if (match && match[1].slice(1, -1).trim().length > 0) found.push(key);
  }
  const meta = /\/Type\s*\/Metadata\b[\s\S]*?stream\r?\n([\s\S]*?)\r?\nendstream/.exec(text);
  if (meta && meta[1].trim().length > 0) found.push("XMP");
  return found;
}

// ─────────────────────────────────────────────────────────────────────────────
// Date taken + timestamp formatting
// ─────────────────────────────────────────────────────────────────────────────

/** Read EXIF DateTimeOriginal (or DateTime) from JPEG/TIFF bytes. */
export function readDateTaken(bytes: Uint8Array): string | null {
  const base = findTiffBase(bytes);
  if (base < 0) return null;
  try {
    const tiff = new TiffReader(bytes, base);
    const ifd0 = tiff.readIfd(tiff.firstIfdOffset());
    const exifPtr = ifd0.find((e) => e.tag === 0x8769);
    if (exifPtr) {
      const exifIfd = tiff.readIfd(tiff.entryNumber(exifPtr) ?? 0);
      const original = exifIfd.find((e) => e.tag === 0x9003);
      if (original) {
        const value = tiff.entryString(original);
        if (value) return value;
      }
    }
    const modified = ifd0.find((e) => e.tag === 0x0132);
    return modified ? tiff.entryString(modified) || null : null;
  } catch {
    return null;
  }
}

/** "2026:12:12 20:15:00" (EXIF) → Date, or null. */
export function parseExifDate(value: string | null): Date | null {
  if (!value) return null;
  const m = value.match(/(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return null;
  const date = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
  return Number.isNaN(date.getTime()) ? null : date;
}

export type TimestampFormat = "iso" | "us" | "eu" | "long";

export function formatTimestamp(date: Date, format: TimestampFormat, withTime: boolean): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const y = date.getFullYear();
  const mo = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  let day: string;
  switch (format) {
    case "us": day = `${mo}/${d}/${y}`; break;
    case "eu": day = `${d}/${mo}/${y}`; break;
    case "long":
      day = date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
      break;
    default: day = `${y}-${mo}-${d}`;
  }
  return withTime ? `${day} ${time}` : day;
}

export type TimestampPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left";

/** Top-left corner for a text block of textW×textH inside a W×H image. */
export function timestampOrigin(
  width: number, height: number, textW: number, textH: number,
  position: TimestampPosition, margin: number,
): { x: number; y: number } {
  const right = position.endsWith("right");
  const bottom = position.startsWith("bottom");
  return {
    x: right ? Math.max(margin, width - margin - textW) : margin,
    y: bottom ? Math.max(margin, height - margin - textH) : margin,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sample geotagged photos (generated into client/public/samples)
// ─────────────────────────────────────────────────────────────────────────────

export interface SamplePhoto {
  file: string;
  place: string;
  latitude: number;
  longitude: number;
  altitude: number;
}

export const SAMPLE_PHOTOS: SamplePhoto[] = [
  { file: "sample-geotagged-photo-new-york.jpg", place: "New York City, USA", latitude: 40.7128, longitude: -74.006, altitude: 10 },
  { file: "sample-geotagged-photo-london.jpg", place: "London, UK", latitude: 51.5074, longitude: -0.1278, altitude: 11 },
  { file: "sample-geotagged-photo-sydney.jpg", place: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093, altitude: 58 },
  { file: "sample-geotagged-photo-tokyo.jpg", place: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503, altitude: 40 },
  { file: "sample-geotagged-photo-cape-town.jpg", place: "Cape Town, South Africa", latitude: -33.9249, longitude: 18.4241, altitude: 25 },
];

// ─────────────────────────────────────────────────────────────────────────────
// Byte helpers
// ─────────────────────────────────────────────────────────────────────────────

export function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const part of parts) { out.set(part, pos); pos += part.length; }
  return out;
}

export function asciiBytes(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out;
}

export function latin1(bytes: Uint8Array): string {
  let out = "";
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return out;
}

export function readBe32(bytes: Uint8Array, off: number): number {
  return ((bytes[off] << 24) | (bytes[off + 1] << 16) | (bytes[off + 2] << 8) | bytes[off + 3]) >>> 0;
}

export function readLe32(bytes: Uint8Array, off: number): number {
  return (bytes[off] | (bytes[off + 1] << 8) | (bytes[off + 2] << 16) | (bytes[off + 3] << 24)) >>> 0;
}

function readBe64(bytes: Uint8Array, off: number): bigint {
  return (BigInt(readBe32(bytes, off)) << BigInt(32)) | BigInt(readBe32(bytes, off + 4));
}

function writeLe32(bytes: Uint8Array, off: number, value: number) {
  bytes[off] = value & 0xff;
  bytes[off + 1] = (value >> 8) & 0xff;
  bytes[off + 2] = (value >> 16) & 0xff;
  bytes[off + 3] = (value >> 24) & 0xff;
}
