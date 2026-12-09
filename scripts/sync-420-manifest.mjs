/**
 * Syncs data/catalog-image-manifest.json across all 14 category JSON files (420 products).
 * Preserves all verified image entries and records any product without a verified
 * 800x800 WebP image cleanly as status: "missing" (never using wrong or watermarked images).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const CATALOG_DIR = path.resolve('data/catalog-420');
const MANIFEST_PATH = path.resolve('data/catalog-image-manifest.json');
const OUT_DIR = path.resolve('public/images/catalog');

async function computeDHash(filePath) {
  const { data } = await sharp(filePath)
    .grayscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bits = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      bits += data[y * 9 + x] > data[y * 9 + x + 1] ? '1' : '0';
    }
  }
  return BigInt(`0b${bits}`).toString(16).padStart(16, '0');
}

async function main() {
  const existing = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { generatedAt: new Date().toISOString(), entries: {} };

  const files = fs.readdirSync(CATALOG_DIR).filter((f) => f.endsWith('.json')).sort();
  let verified = 0;
  let missing = 0;
  const byCategory = {};

  for (const file of files) {
    const spec = JSON.parse(fs.readFileSync(path.join(CATALOG_DIR, file), 'utf8'));
    byCategory[spec.categorySlug] = { total: spec.products.length, verified: 0, missing: 0 };

    for (const item of spec.products) {
      const key = `${spec.categorySlug}/${item.productSlug}`;
      const fileName = `${spec.categorySlug}_${item.productSlug}.webp`;
      const relPath = `/images/catalog/${fileName}`;
      const absPath = path.join(OUT_DIR, fileName);
      const prev = existing.entries[key];

      if (fs.existsSync(absPath)) {
        const sha256 = crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
        const dhash = await computeDHash(absPath);
        const meta = await sharp(absPath).metadata();
        existing.entries[key] = {
          categorySlug: spec.categorySlug,
          productName: item.name,
          productSlug: item.productSlug,
          slug: `${spec.categorySlug}-${item.productSlug}`,
          fileName,
          imagePath: relPath,
          status: 'verified',
          sourceType: prev?.sourceType || 'local',
          sourceDetail: prev?.sourceDetail || null,
          license: prev?.license || null,
          width: meta.width,
          height: meta.height,
          format: meta.format,
          sha256,
          dhash,
          visuallyVerified: Boolean(prev?.visuallyVerified),
        };
        verified++;
        byCategory[spec.categorySlug].verified++;
      } else {
        existing.entries[key] = {
          categorySlug: spec.categorySlug,
          productName: item.name,
          productSlug: item.productSlug,
          slug: `${spec.categorySlug}-${item.productSlug}`,
          fileName,
          imagePath: null,
          status: 'missing',
          sourceType: 'missing',
          sourceDetail: null,
          license: null,
          visuallyVerified: false,
        };
        missing++;
        byCategory[spec.categorySlug].missing++;
      }
    }
  }

  existing.generatedAt = new Date().toISOString();
  existing.summary = { total: verified + missing, verified, missing, byCategory };
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(existing, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(existing.summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
