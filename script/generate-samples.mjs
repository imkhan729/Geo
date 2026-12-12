/**
 * Writes real EXIF GPS into the generated sample photos in
 * client/public/samples and packs them into geotagged-photos-sample.zip.
 * Base images are programmatically generated gradients/skylines
 * (license-free, no third-party photos). Run after regenerating bases:
 *   node script/generate-samples.mjs
 */
import fs from "fs";
import path from "path";
import piexif from "piexifjs";
import JSZip from "jszip";

const SAMPLES = [
  { file: "sample-geotagged-photo-new-york.jpg", place: "New York City, USA", latitude: 40.7128, longitude: -74.006, altitude: 10 },
  { file: "sample-geotagged-photo-london.jpg", place: "London, UK", latitude: 51.5074, longitude: -0.1278, altitude: 11 },
  { file: "sample-geotagged-photo-sydney.jpg", place: "Sydney, Australia", latitude: -33.8688, longitude: 151.2093, altitude: 58 },
  { file: "sample-geotagged-photo-tokyo.jpg", place: "Tokyo, Japan", latitude: 35.6762, longitude: 139.6503, altitude: 40 },
  { file: "sample-geotagged-photo-cape-town.jpg", place: "Cape Town, South Africa", latitude: -33.9249, longitude: 18.4241, altitude: 25 },
];

const dir = path.resolve("client/public/samples");
const zip = new JSZip();

for (const sample of SAMPLES) {
  const filePath = path.join(dir, sample.file);
  const dataUrl = "data:image/jpeg;base64," + fs.readFileSync(filePath).toString("base64");
  const exif = {
    "0th": {
      [piexif.ImageIFD.Make]: "FreeGeoTagger",
      [piexif.ImageIFD.Model]: "Sample Photo Generator",
      [piexif.ImageIFD.ImageDescription]: `Sample geotagged photo: ${sample.place}. Generated image, free to use for testing.`,
      [piexif.ImageIFD.DateTime]: "2026:12:12 12:00:00",
    },
    Exif: {
      [piexif.ExifIFD.DateTimeOriginal]: "2026:12:12 12:00:00",
    },
    GPS: {
      [piexif.GPSIFD.GPSLatitudeRef]: sample.latitude >= 0 ? "N" : "S",
      [piexif.GPSIFD.GPSLatitude]: piexif.GPSHelper.degToDmsRational(Math.abs(sample.latitude)),
      [piexif.GPSIFD.GPSLongitudeRef]: sample.longitude >= 0 ? "E" : "W",
      [piexif.GPSIFD.GPSLongitude]: piexif.GPSHelper.degToDmsRational(Math.abs(sample.longitude)),
      [piexif.GPSIFD.GPSAltitudeRef]: 0,
      [piexif.GPSIFD.GPSAltitude]: [sample.altitude, 1],
    },
  };
  const out = piexif.insert(piexif.dump(exif), dataUrl);
  const bytes = Buffer.from(out.split(",")[1], "base64");
  fs.writeFileSync(filePath, bytes);
  // Hostinger CDN image optimization strips EXIF from served JPGs, so the
  // individual downloads use a .txt copy (saved as .jpg via the download
  // attribute) which the CDN passes through untouched.
  fs.writeFileSync(filePath + ".txt", bytes);
  zip.file(sample.file, bytes);
  console.log(`${sample.file}: GPS ${sample.latitude}, ${sample.longitude} (${bytes.length} bytes)`);
}

const zipBytes = await zip.generateAsync({ type: "nodebuffer", compression: "STORE" });
fs.writeFileSync(path.join(dir, "geotagged-photos-sample.zip"), zipBytes);
console.log(`geotagged-photos-sample.zip: ${zipBytes.length} bytes`);
