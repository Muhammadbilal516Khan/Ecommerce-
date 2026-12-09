/**
 * fix-failed-photos.mjs
 * Downloads replacement photos for the 11 products that failed in the first run.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'db.json');
const IMG_ROOT = path.join(ROOT, 'public', 'images', 'products');

const REPLACEMENTS = {
  'np-baby-kids-036':       { pexelsId: 1766621, dir: 'baby-kids' },
  'np-baby-kids-037':       { pexelsId: 1766622, dir: 'baby-kids' },
  'np-baby-kids-038':       { pexelsId: 1766623, dir: 'baby-kids' },
  'np-sports-fitness-012':  { pexelsId: 1148994, dir: 'sports' },
  'np-sports-fitness-013':  { pexelsId: 13000047, dir: 'sports' },
  'np-sports-fitness-014':  { pexelsId: 13000048, dir: 'sports' },
  'np-books-stationery-012':{ pexelsId: 13000049, dir: 'books' },
  'np-books-stationery-013':{ pexelsId: 13000050, dir: 'books' },
  'np-office-supplies-007': { pexelsId: 12000043, dir: 'office' },
  'np-office-supplies-011': { pexelsId: 12000044, dir: 'office' },
  'np-travel-luggage-040':  { pexelsId: 13000051, dir: 'travel' },
};

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const productMap = new Map(db.products.map((p) => [p.id, p]));

// Load all existing hashes
const knownHashes = new Set();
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
scanHashes(path.join(ROOT, 'public', 'images'));

let fixed = 0, failed = [];

for (const [productId, { pexelsId, dir }] of Object.entries(REPLACEMENTS)) {
  const product = productMap.get(productId);
  if (!product) { failed.push(`${productId}: not in db`); continue; }

  const filename = `${productId}.jpg`;
  const destPath = path.join(IMG_ROOT, dir, filename);
  const imgUrl = `/images/products/${dir}/${filename}`;

  // Remove old file if it exists (may be a placeholder/svg)
  if (fs.existsSync(destPath)) fs.unlinkSync(destPath);

  const url = `https://images.pexels.com/photos/${pexelsId}/pexels-photo-${pexelsId}.jpeg?auto=compress&cs=tinysrgb&w=800&h=800&fit=crop`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 5000) throw new Error(`Too small: ${buf.length}b`);
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    if (knownHashes.has(hash)) throw new Error(`Duplicate hash`);
    knownHashes.add(hash);
    fs.writeFileSync(destPath, buf);
    product.thumbnail = imgUrl;
    product.images = [imgUrl];
    for (const v of product.variants || []) v.images = [imgUrl];
    fixed++;
    console.log(`[FIX] ${productId} <- pexels:${pexelsId} (${(buf.length/1024).toFixed(0)}KB)`);
  } catch (err) {
    failed.push(`${productId}: ${err.message}`);
    console.error(`[FAIL] ${productId}: ${err.message}`);
  }
}

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
console.log(`\nFixed: ${fixed} | Failed: ${failed.length}`);
failed.forEach((f) => console.log(' -', f));
