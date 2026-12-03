import { access, readdir, readFile, mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import exifr from "exifr";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rollsDirectory = path.join(root, "src", "content", "rolls");
const photosDirectory = path.join(root, "src", "data");
const outputDirectory = path.join(root, "public", "images", "processed");
const manifestPath = path.join(root, "src", "generated", "photo-manifest.json");
const requestedWidths = [480, 960, 1600, 2400];
const displayedPhotosPerRoll = 3;

const manifest = { photos: {} };

async function findRollFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return findRollFiles(entryPath);
      return entry.name.endsWith(".json") ? [entryPath] : [];
    }),
  );
  return nested.flat();
}

function formatExposure(value) {
  if (!value || !Number.isFinite(value)) return null;
  return value >= 1 ? `${value}s` : `1/${Math.round(1 / value)}s`;
}

function makeExifSummary(exif) {
  if (!exif) return {};
  const camera = [exif.Make, exif.Model].filter(Boolean).join(" ");
  const date = exif.DateTimeOriginal ?? exif.CreateDate;
  return {
    camera: camera || null,
    lens: exif.LensModel ?? null,
    focalLength: exif.FocalLength ? `${Math.round(exif.FocalLength)}mm` : null,
    aperture: exif.FNumber ? `f/${exif.FNumber}` : null,
    shutter: formatExposure(exif.ExposureTime),
    iso: exif.ISO ? `ISO ${exif.ISO}` : null,
    date: date instanceof Date ? date.toISOString().slice(0, 10) : null,
  };
}

async function processPhoto(roll, photo) {
  const inputPath = path.resolve(photosDirectory, photo.file);
  if (!inputPath.startsWith(`${photosDirectory}${path.sep}`)) {
    throw new Error(`Photo path escapes src/data: ${photo.file}`);
  }

  try {
    await access(inputPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    throw new Error(`Photo source not found: ${photo.file}. Add it to src/data before building.`);
  }

  const metadata = await sharp(inputPath).metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error(`Could not read image dimensions: ${photo.file}`);
  }

  let exif = null;
  if (metadata.format !== "svg") {
    try {
      exif = await exifr.parse(inputPath);
    } catch (error) {
      console.warn(`EXIF unavailable for ${photo.file}: ${error.message}`);
    }
  }

  const basename = path.parse(photo.file).name;
  const destination = path.join(outputDirectory, roll.slug);
  await mkdir(destination, { recursive: true });

  const widths = requestedWidths.filter((width) => width < metadata.width);
  widths.push(metadata.width);
  const uniqueWidths = [...new Set(widths)].sort((first, second) => first - second);
  const variants = { avif: [], webp: [] };

  for (const width of uniqueWidths) {
    const height = Math.round((metadata.height / metadata.width) * width);
    const baseName = `${basename}-${width}`;
    const outputBase = path.join(destination, baseName);
    const publicBase = `/images/processed/${roll.slug}/${baseName}`;

    await sharp(inputPath)
      .resize({ width, withoutEnlargement: true })
      .toColourspace("srgb")
      .avif({ quality: 62, effort: 5 })
      .toFile(`${outputBase}.avif`);
    await sharp(inputPath)
      .resize({ width, withoutEnlargement: true })
      .toColourspace("srgb")
      .webp({ quality: 78, effort: 5 })
      .toFile(`${outputBase}.webp`);

    variants.avif.push({ src: `${publicBase}.avif`, width, height });
    variants.webp.push({ src: `${publicBase}.webp`, width, height });
  }

  const placeholder = await sharp(inputPath)
    .resize({ width: 24, withoutEnlargement: true })
    .toColourspace("srgb")
    .webp({ quality: 35 })
    .toBuffer();

  manifest.photos[photo.file] = {
    width: metadata.width,
    height: metadata.height,
    placeholder: `data:image/webp;base64,${placeholder.toString("base64")}`,
    exif: makeExifSummary(exif),
    variants,
  };
}

await mkdir(rollsDirectory, { recursive: true });
await mkdir(photosDirectory, { recursive: true });
await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

const rollFiles = await findRollFiles(rollsDirectory);
for (const rollFile of rollFiles) {
  const roll = JSON.parse(await readFile(rollFile, "utf8"));
  for (const photo of roll.photos.slice(0, displayedPhotosPerRoll)) {
    await processPhoto(roll, photo);
  }
}

for (const file of ["Alip.png", "logo.png"]) {
  await processPhoto({ slug: "identity" }, { file });
}

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Processed ${Object.keys(manifest.photos).length} photos into responsive AVIF/WebP variants.`);
