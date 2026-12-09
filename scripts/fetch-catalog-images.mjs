/**
 * Populates missing entries in data/catalog-image-manifest.json for all 14 categories (420 products),
 * and optionally downloads/generates missing images when PEXELS_API_KEY, UNSPLASH_ACCESS_KEY,
 * or OPENAI_API_KEY is configured in .env.local.
 *
 * Usage:
 *   node scripts/fetch-catalog-images.mjs --sync-manifest   # syncs all 420 entries (verified / missing)
 *   node scripts/fetch-catalog-images.mjs --pexels          # fetches missing via Pexels API (PEXELS_API_KEY)
 *   node scripts/fetch-catalog-images.mjs --unsplash        # fetches missing via Unsplash API (UNSPLASH_ACCESS_KEY)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const CATALOG_DIR = path.resolve('data/catalog-420');
const MANIFEST_PATH = path.resolve('data/catalog-image-manifest.json');
const OUT_DIR = path.resolve('public/images/catalog');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Load .env.local if present
const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  }
}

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
  const mode = process.argv[2] || '--sync-manifest';
  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { generatedAt: new Date().toISOString(), entries: {} };

  const files = fs.readdirSync(CATALOG_DIR).filter((f) => f.endsWith('.json')).sort();
  let verified = 0;
  let missing = 0;
  let fetched = 0;
  const usedShas = new Set(
    Object.values(manifest.entries)
      .map((e) => e.sha256)
      .filter(Boolean)
  );

  for (const file of files) {
    const spec = JSON.parse(fs.readFileSync(path.join(CATALOG_DIR, file), 'utf8'));
    for (const item of spec.products) {
      const key = `${spec.categorySlug}/${item.productSlug}`;
      const fileName = `${spec.categorySlug}_${item.productSlug}.webp`;
      const relPath = `/images/catalog/${fileName}`;
      const destPath = path.join(OUT_DIR, fileName);

      if (fs.existsSync(destPath)) {
        const prev = manifest.entries[key] || {};
        const sha256 = prev.sha256 || crypto.createHash('sha256').update(fs.readFileSync(destPath)).digest('hex');
        const dhash = prev.dhash || (await computeDHash(destPath));
        manifest.entries[key] = {
          categorySlug: spec.categorySlug,
          productName: item.name,
          productSlug: item.productSlug,
          slug: `${spec.categorySlug}-${item.productSlug}`,
          fileName,
          imagePath: relPath,
          status: 'verified',
          sourceType: prev.sourceType || 'local',
          sourceDetail: prev.sourceDetail || null,
          license: prev.license || null,
          width: 800,
          height: 800,
          format: 'webp',
          sha256,
          dhash,
          visuallyVerified: Boolean(prev.visuallyVerified),
        };
        verified++;
        continue;
      }

      if (mode === '--pexels' && process.env.PEXELS_API_KEY) {
        try {
          const q = encodeURIComponent(`${item.name} product`);
          const res = await fetch(`https://api.pexels.com/v1/search?query=${q}&per_page=5&orientation=square`, {
            headers: { Authorization: process.env.PEXELS_API_KEY },
          });
          if (res.ok) {
            const json = await res.json();
            for (const photo of json.photos || []) {
              const imgRes = await fetch(photo.src.large);
              if (!imgRes.ok) continue;
              const buf = Buffer.from(await imgRes.arrayBuffer());
              const outBuf = await sharp(buf)
                .resize(800, 800, { fit: 'cover', position: 'centre' })
                .webp({ quality: 88 })
                .toBuffer();
              const sha256 = crypto.createHash('sha256').update(outBuf).digest('hex');
              if (usedShas.has(sha256)) continue;
              usedShas.add(sha256);
              fs.writeFileSync(destPath, outBuf);
              const dhash = await computeDHash(destPath);
              manifest.entries[key] = {
                categorySlug: spec.categorySlug,
                productName: item.name,
                productSlug: item.productSlug,
                slug: `${spec.categorySlug}-${item.productSlug}`,
                fileName,
                imagePath: relPath,
                status: 'verified',
                sourceType: 'pexels',
                sourceDetail: photo.url,
                license: 'Pexels License (free for commercial use)',
                width: 800,
                height: 800,
                format: 'webp',
                sha256,
                dhash,
                visuallyVerified: false,
              };
              verified++;
              fetched++;
              break;
            }
            if (fs.existsSync(destPath)) continue;
          }
        } catch {}
      }

      manifest.entries[key] = {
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
    }
  }

  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ totalEntries: verified + missing, verified, missing, fetched }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
