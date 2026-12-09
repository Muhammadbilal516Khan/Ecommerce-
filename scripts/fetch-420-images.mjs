/**
 * fetch-420-images.mjs
 *
 * Fills every `status: "missing"` entry in data/catalog-image-manifest.json
 * with a unique, properly licensed or AI-generated 800x800 WebP image saved as
 * public/images/catalog/<category-slug>_<product-slug>.webp.
 *
 * Supported providers (configure ONE in .env.local or environment):
 *   1. OPENAI_API_KEY       -> AI studio product photo (gpt-image-1 / dall-e-3)
 *   2. PEXELS_API_KEY       -> Free Pexels commercial-license photo search
 *   3. UNSPLASH_ACCESS_KEY  -> Free Unsplash commercial-license photo search
 *
 * Guarantees:
 * - Never overwrites existing verified images (idempotent).
 * - Rejects any exact (SHA-256) or near-duplicate (64-bit dHash <= 4) image.
 * - Updates data/catalog-image-manifest.json and re-runs seed-420-catalog.mjs.
 *
 * Usage:
 *   node scripts/fetch-420-images.mjs                 # all missing items
 *   node scripts/fetch-420-images.mjs health-wellness # single category
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

// Load .env.local if present
const envPath = path.resolve('.env.local');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.+)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
}

const MANIFEST_PATH = path.resolve('data/catalog-image-manifest.json');
const OUT_DIR = path.resolve('public/images/catalog');
fs.mkdirSync(OUT_DIR, { recursive: true });

const OPENAI_KEY = process.env.OPENAI_API_KEY || '';
const PEXELS_KEY = process.env.PEXELS_API_KEY || '';
const UNSPLASH_KEY = process.env.UNSPLASH_ACCESS_KEY || '';

if (!OPENAI_KEY && !PEXELS_KEY && !UNSPLASH_KEY) {
  console.error(
    'No image provider key configured. Set one of OPENAI_API_KEY, PEXELS_API_KEY, or UNSPLASH_ACCESS_KEY in .env.local and re-run.'
  );
  process.exit(1);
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

function hamming(a, b) {
  let xor = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let d = 0;
  while (xor > 0n) {
    d += Number(xor & 1n);
    xor >>= 1n;
  }
  return d;
}

async function fetchCandidateBuffer(entry, usedUrls) {
  if (OPENAI_KEY) {
    const prompt = `Clean studio e-commerce product photograph of ${entry.productName} (${entry.categorySlug.replace(/-/g, ' ')}), centered on a soft off-white background (#f7f5f0), soft ground shadow, realistic lighting, no text, no watermarks, single product only.`;
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${OPENAI_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_IMAGE_GENERATION_MODEL || 'gpt-image-1',
        prompt,
        size: '1024x1024',
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}`);
    const json = await res.json();
    const b64 = json.data?.[0]?.b64_json;
    const url = json.data?.[0]?.url;
    const buf = b64 ? Buffer.from(b64, 'base64') : Buffer.from(await (await fetch(url)).arrayBuffer());
    return {
      buf,
      sourceType: 'ai-generated',
      sourceDetail: 'OpenAI Images API (studio product photograph)',
      license: 'AI-generated (commercial use permitted)',
    };
  }

  if (PEXELS_KEY) {
    const q = encodeURIComponent(`${entry.productName} product`);
    const res = await fetch(`https://api.pexels.com/v1/search?query=${q}&per_page=8&orientation=square`, {
      headers: { Authorization: PEXELS_KEY },
    });
    if (!res.ok) throw new Error(`Pexels ${res.status}`);
    const json = await res.json();
    const photo = (json.photos || []).find((p) => p.url && !usedUrls.has(p.url));
    if (!photo) return null;
    const imgRes = await fetch(photo.src.large2x || photo.src.large);
    if (!imgRes.ok) return null;
    return {
      buf: Buffer.from(await imgRes.arrayBuffer()),
      sourceType: 'pexels',
      sourceDetail: photo.url,
      license: 'Pexels License (free for commercial use)',
    };
  }

  if (UNSPLASH_KEY) {
    const q = encodeURIComponent(`${entry.productName} product`);
    const res = await fetch(`https://api.unsplash.com/search/photos?query=${q}&per_page=8`, {
      headers: { Authorization: `Client-ID ${UNSPLASH_KEY}` },
    });
    if (!res.ok) throw new Error(`Unsplash ${res.status}`);
    const json = await res.json();
    const photo = (json.results || []).find((p) => p.links?.html && !usedUrls.has(p.links.html));
    if (!photo) return null;
    const imgRes = await fetch(`${photo.urls.raw}&w=900&h=900&fit=crop`);
    if (!imgRes.ok) return null;
    return {
      buf: Buffer.from(await imgRes.arrayBuffer()),
      sourceType: 'unsplash',
      sourceDetail: photo.links.html,
      license: 'Unsplash License (free for commercial use)',
    };
  }

  return null;
}

async function main() {
  const filterCat = process.argv[2] || '';
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

  const usedSha = new Set();
  const usedDhash = [];
  const usedUrls = new Set();

  for (const e of Object.values(manifest.entries)) {
    if (e.sha256) usedSha.add(e.sha256);
    if (e.dhash) usedDhash.push(e.dhash);
    if (e.sourceDetail) usedUrls.add(e.sourceDetail);
  }

  let fetched = 0;
  let skipped = 0;

  for (const [key, entry] of Object.entries(manifest.entries)) {
    if (entry.status === 'verified') continue;
    if (filterCat && entry.categorySlug !== filterCat) continue;

    try {
      const result = await fetchCandidateBuffer(entry, usedUrls);
      if (!result) {
        skipped++;
        continue;
      }

      const destPath = path.join(OUT_DIR, entry.fileName);
      await sharp(result.buf)
        .resize(800, 800, {
          fit: 'cover',
          position: 'centre',
          background: { r: 247, g: 245, b: 240, alpha: 1 },
        })
        .webp({ quality: 88 })
        .toFile(destPath);

      const sha256 = crypto.createHash('sha256').update(fs.readFileSync(destPath)).digest('hex');
      const dhash = await computeDHash(destPath);

      if (usedSha.has(sha256) || usedDhash.some((prev) => hamming(prev, dhash) <= 4)) {
        fs.unlinkSync(destPath);
        skipped++;
        continue;
      }

      usedSha.add(sha256);
      usedDhash.push(dhash);
      usedUrls.add(result.sourceDetail);

      manifest.entries[key] = {
        ...entry,
        imagePath: `/images/catalog/${entry.fileName}`,
        status: 'verified',
        sourceType: result.sourceType,
        sourceDetail: result.sourceDetail,
        license: result.license,
        width: 800,
        height: 800,
        format: 'webp',
        sha256,
        dhash,
        visuallyVerified: false, // Run visual contact-sheet review after fetch
      };
      fetched++;
      console.log(`✓ ${entry.fileName} (${result.sourceType})`);
    } catch (err) {
      console.error(`✗ ${entry.fileName}: ${err.message}`);
      skipped++;
    }
  }

  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`\nDone: fetched=${fetched}, skipped=${skipped}`);

  if (fetched > 0) {
    execFileSync(process.execPath, ['scripts/seed-420-catalog.mjs', filterCat || '--all'], {
      stdio: 'inherit',
    });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
