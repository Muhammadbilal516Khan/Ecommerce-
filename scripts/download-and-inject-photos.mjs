/**
 * download-and-inject-photos.mjs
 *
 * Downloads 400 real Pexels JPEG product photos, saves them to
 * public/images/products/<category>/<productId>.jpg, verifies SHA-256
 * uniqueness, then wires every path into data/db.json.
 *
 * Run: node scripts/download-and-inject-photos.mjs
 * Idempotent — skips files that already exist on disk and in db.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { PHOTO_MAP } from './product-photo-map.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'db.json');
const IMG_ROOT = path.join(ROOT, 'public', 'images', 'products');

const DEPT_DIR = {
  'dept-beauty': 'beauty',
  'dept-baby-kids': 'baby-kids',
  'dept-sports-fitness': 'sports',
  'dept-books-stationery': 'books',
  'dept-toys-games': 'toys',
  'dept-automotive': 'automotive',
  'dept-pets': 'pets',
  'dept-jewelry': 'jewelry',
  'dept-office': 'office',
  'dept-travel': 'travel',
};

// Create all category dirs
Object.values(DEPT_DIR).forEach((d) => fs.mkdirSync(path.join(IMG_ROOT, d), { recursive: true }));

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const productMap = new Map(db.products.map((p) => [p.id, p]));

// Collect all existing image hashes to detect collisions
const knownHashes = new Set();
const imgDir = path.join(ROOT, 'public', 'images');
function scanHashes(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scanHashes(full);
    else {
      try {
        const h = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
        knownHashes.add(h);
      } catch {}
    }
  }
}
console.log('Scanning existing image hashes...');
scanHashes(imgDir);
console.log('Known hashes:', knownHashes.size);

async function downloadPhoto(pexelsId, destPath) {
  const url = `https://images.pexels.com/photos/${pexelsId}/pexels-photo-${pexelsId}.jpeg?auto=compress&cs=tinysrgb&w=800&h=800&fit=crop`;
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for pexels ID ${pexelsId}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 5000) throw new Error(`Too small (${buf.length}b) for pexels ID ${pexelsId}`);
  const hash = crypto.createHash('sha256').update(buf).digest('hex');
  if (knownHashes.has(hash)) throw new Error(`Duplicate hash detected for pexels ID ${pexelsId}`);
  knownHashes.add(hash);
  fs.writeFileSync(destPath, buf);
  return { size: buf.length, hash };
}

const results = { downloaded: 0, skipped: 0, failed: [], injected: 0 };

for (const [productId, pexelsId] of Object.entries(PHOTO_MAP)) {
  const product = productMap.get(productId);
  if (!product) { results.failed.push(`${productId}: product not in db`); continue; }

  const deptDir = DEPT_DIR[product.departmentId];
  if (!deptDir) { results.failed.push(`${productId}: unknown dept ${product.departmentId}`); continue; }

  const filename = `${productId}.jpg`;
  const destPath = path.join(IMG_ROOT, deptDir, filename);
  const imgUrl = `/images/products/${deptDir}/${filename}`;

  // Skip if file already exists
  if (fs.existsSync(destPath)) {
    results.skipped++;
  } else {
    try {
      const { size } = await downloadPhoto(pexelsId, destPath);
      console.log(`[DL] ${productId} <- pexels:${pexelsId} (${(size / 1024).toFixed(0)}KB)`);
      results.downloaded++;
    } catch (err) {
      console.error(`[ERR] ${productId}: ${err.message}`);
      results.failed.push(`${productId}: ${err.message}`);
      continue;
    }
  }

  // Wire into db
  product.thumbnail = imgUrl;
  product.images = [imgUrl];
  for (const v of product.variants || []) {
    v.images = [imgUrl];
  }
  results.injected++;
}

// Save db
fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');

// Write report
const report = {
  completedAt: new Date().toISOString(),
  downloaded: results.downloaded,
  skipped: results.skipped,
  injected: results.injected,
  failed: results.failed,
  failedCount: results.failed.length,
};
fs.writeFileSync(
  path.join(ROOT, 'data', 'photo-download-report.json'),
  JSON.stringify(report, null, 2), 'utf8'
);

console.log('\n════════════════════════════════════════');
console.log(`Downloaded : ${results.downloaded}`);
console.log(`Skipped    : ${results.skipped} (already on disk)`);
console.log(`Injected   : ${results.injected} products updated in db`);
console.log(`Failed     : ${results.failed.length}`);
if (results.failed.length) results.failed.slice(0, 20).forEach((f) => console.log(' -', f));
