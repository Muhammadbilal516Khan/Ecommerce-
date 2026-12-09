/**
 * update-image-map.mjs
 * Rebuilds data/product-image-map.json with verified:true entries for all 400
 * new products that now have real JPEG files on disk.
 * Does NOT touch entries for the original 211 products.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'db.json');
const MAP_PATH = path.join(ROOT, 'data', 'product-image-map.json');
const PUB = path.join(ROOT, 'public');

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
let map = {};
try { map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8')); } catch {}

let updated = 0, skipped = 0, noFile = 0;

for (const product of db.products) {
  if (!product.id.startsWith('np-')) continue; // only new products

  const thumb = product.thumbnail;
  if (!thumb || !thumb.match(/\.(jpg|jpeg|png|webp)$/i)) { noFile++; continue; }

  const filePath = path.join(PUB, thumb.replace(/^\//, ''));
  if (!fs.existsSync(filePath)) { noFile++; continue; }

  const sha256 = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
  const variants = product.variants || [];
  const galleryImages = [...new Set([
    thumb,
    ...(product.images || []),
    ...variants.flatMap((v) => v.images || []),
  ].filter(Boolean))];

  map[product.id] = {
    productId: product.id,
    productName: product.name,
    departmentId: product.departmentId,
    categoryId: product.categoryId,
    primaryImage: thumb,
    galleryImages,
    variantImages: Object.fromEntries(variants.map((v) => [v.id, v.images || [thumb]])),
    sha256,
    verified: true,
  };
  updated++;
}

fs.writeFileSync(MAP_PATH, JSON.stringify(map, null, 2) + '\n', 'utf8');
console.log('Map entries updated:', updated, '| skipped (no file):', noFile);

// Verify: count verified new entries
const verifiedNew = Object.values(map).filter((m) =>
  m.productId.startsWith('np-') && m.verified && m.primaryImage
).length;
console.log('Verified new products in map:', verifiedNew);
