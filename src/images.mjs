// Crop and resize the licensed photos in src/photos/ to responsive WebP + social JPEG in public/images/.
import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { photos } from "./photos.mjs";

export const WIDTHS = [480, 800, 1200];
export const OUT = new URL("../public/images/", import.meta.url);
const SRC = new URL("./photos/", import.meta.url);

export async function buildImages() {
  await mkdir(OUT, { recursive: true });
  for (const f of await readdir(OUT)) if (/\.(webp|jpg)$/.test(f)) await rm(new URL(f, OUT));
  const manifest = {};
  for (const [name, { alt, position, author, source }] of Object.entries(photos)) {
    const file = fileURLToPath(new URL(`${name}.jpg`, SRC));
    // File names include a hash of the photo and crop, so a changed photo gets a new URL and browsers never show an old cached copy.
    const version = createHash("sha256").update(await readFile(file)).update(JSON.stringify([position, 74, 80])).digest("hex").slice(0, 8);
    const base = `${name}-${version}`;
    const out = (suffix) => fileURLToPath(new URL(`${base}-${suffix}`, OUT));
    for (const w of WIDTHS) {
      await sharp(file).rotate().resize(w, Math.round((w * 2) / 3), { fit: "cover", position })
        .webp({ quality: 74, effort: 5 }).toFile(out(`${w}.webp`));
    }
    await sharp(file).rotate().resize(1200, 630, { fit: "cover", position }).jpeg({ quality: 80, mozjpeg: true }).toFile(out("og.jpg"));
    manifest[name] = { base, alt, author, source, width: 1200, height: 800, widths: WIDTHS };
  }
  await writeFile(new URL("manifest.json", OUT), JSON.stringify(manifest, null, 2));
  return manifest;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const m = await buildImages();
  console.log(`Generated ${Object.keys(m).length} photos x ${WIDTHS.length} widths`);
}
