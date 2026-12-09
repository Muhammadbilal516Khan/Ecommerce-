/**
 * restore-image-mappings.mjs
 *
 * Restores image mappings for ALL 611 products from
 * data/db.backup-before-image-fix.json (the last state in which every product
 * had complete image references), verifying every referenced file exists on
 * disk before writing. Non-image product data is left untouched.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const CUR = path.join(ROOT, 'data', 'db.json');
const BAK = path.join(ROOT, 'data', 'db.backup-before-image-fix.json');

const cur = JSON.parse(fs.readFileSync(CUR, 'utf8'));
const bak = JSON.parse(fs.readFileSync(BAK, 'utf8'));

const exists = (u) => {
  if (typeof u !== 'string' || !u) return false;
  if (/^https?:\/\//i.test(u)) return true;
  return fs.existsSync(path.join(ROOT, 'public', u.replace(/^\//, '')));
};

let restored = 0, stillMissing = [], fileIssues = [];
for (const bp of bak.products) {
  const cp = cur.products.find((p) => p.id === bp.id);
  if (!cp) continue;

  const badUrls = [];
  const collect = (arr) => (Array.isArray(arr) ? arr : []).filter((u) => {
    if (typeof u !== 'string' || !u) return false;
    if (!exists(u)) { badUrls.push(u); return false; }
    return true;
  });

  const thumbnail = (typeof bp.thumbnail === 'string' && exists(bp.thumbnail)) ? bp.thumbnail : cp.thumbnail;
  const images = collect(bp.images);
  const photos = collect(bp.photos);

  let changed = false;
  if (thumbnail && thumbnail !== cp.thumbnail) { cp.thumbnail = thumbnail; changed = true; }
  if (JSON.stringify(images) !== JSON.stringify(cp.images || [])) { cp.images = images; changed = true; }
  if (JSON.stringify(photos) !== JSON.stringify(cp.photos || [])) { cp.photos = photos; changed = true; }

  // variant images by variant id
  const bakVariants = new Map((bp.variants || []).map((v) => [v.id, v]));
  for (const cv of cp.variants || []) {
    const bv = bakVariants.get(cv.id);
    if (!bv) continue;
    const bImgs = collect(bv.images);
    if (JSON.stringify(bImgs) !== JSON.stringify(cv.images || [])) { cv.images = bImgs; changed = true; }
  }

  const hasAny = cp.thumbnail || (cp.images || []).length || cp.variants.some((v) => (v.images || []).length);
  if (!hasAny) stillMissing.push(`${cp.id} | ${cp.name}`);
  if (badUrls.length) fileIssues.push(`${cp.id}: ${badUrls.join(', ')}`);
  if (changed) restored += 1;
}

fs.writeFileSync(CUR, JSON.stringify(cur, null, 2), 'utf8');
console.log('Products with image mappings restored:', restored);
console.log('Backup refs pointing at missing files (skipped):', fileIssues.length);
fileIssues.slice(0, 20).forEach((f) => console.log(' -', f));
console.log('Products still without any image:', stillMissing.length);
stillMissing.slice(0, 20).forEach((m) => console.log(' -', m));
