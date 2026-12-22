// Crop and resize the licensed photos in src/photos/ to responsive WebP + social JPEG in public/images/.
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { photos } from "./photos.mjs";

export const WIDTHS = [480, 800, 1200];
export const OUT = new URL("../public/images/", import.meta.url);
const SRC = new URL("./photos/", import.meta.url);

export async function buildImages() {
  await mkdir(OUT, { recursive: true });
  const manifest = {};
  for (const [name, { alt, position, author, source }] of Object.entries(photos)) {
    const file = fileURLToPath(new URL(`${name}.jpg`, SRC));
    const out = (suffix) => fileURLToPath(new URL(`${name}-${suffix}`, OUT));
    for (const w of WIDTHS) {
      await sharp(file).rotate().resize(w, Math.round((w * 2) / 3), { fit: "cover", position })
        .webp({ quality: 74, effort: 5 }).toFile(out(`${w}.webp`));
    }
    await sharp(file).rotate().resize(1200, 630, { fit: "cover", position }).jpeg({ quality: 80, mozjpeg: true }).toFile(out("og.jpg"));
    manifest[name] = { alt, author, source, width: 1200, height: 800, widths: WIDTHS };
  }
  await writeFile(new URL("manifest.json", OUT), JSON.stringify(manifest, null, 2));
  return manifest;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const m = await buildImages();
  console.log(`Generated ${Object.keys(m).length} photos x ${WIDTHS.length} widths`);
}
