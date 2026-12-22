// Rasterize original SVG illustrations to responsive WebP files in public/images/.
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import art from "./illustrations.mjs";

export const WIDTHS = [480, 800, 1200];
export const OUT = new URL("../public/images/", import.meta.url);

export async function buildImages() {
  await mkdir(OUT, { recursive: true });
  const manifest = {};
  for (const [name, { svg, alt }] of Object.entries(art)) {
    const buf = Buffer.from(svg);
    for (const w of WIDTHS) {
      await sharp(buf, { density: 96 * (w / 1200) * 1.0 })
        .resize(w, Math.round((w * 2) / 3))
        .webp({ quality: 78, effort: 5 })
        .toFile(new URL(`${name}-${w}.webp`, OUT).pathname);
    }
    // Open Graph / social card version (JPEG for widest compatibility)
    await sharp(buf).resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 82, mozjpeg: true })
      .toFile(new URL(`${name}-og.jpg`, OUT).pathname);
    manifest[name] = { alt, width: 1200, height: 800, widths: WIDTHS };
  }
  await writeFile(new URL("manifest.json", OUT), JSON.stringify(manifest, null, 2));
  return manifest;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const m = await buildImages();
  console.log(`Generated ${Object.keys(m).length} illustrations x ${WIDTHS.length} widths`);
}
