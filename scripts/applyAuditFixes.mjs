/**
 * applyAuditFixes.mjs
 *
 * Applies the audit results to data/db.json:
 * 1. Clears image paths for all variants with visually-confirmed WRONG images
 * 2. Keeps paths only where visual inspection confirmed PASS
 * 3. Fixes hash duplicate conflicts
 * 4. Reports every change made
 *
 * Run: node scripts/applyAuditFixes.mjs
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DB = path.resolve('data/db.json');
const IMG_DIR = path.resolve('public/images/clothing');

const db = JSON.parse(fs.readFileSync(DB, 'utf8'));

// === AUDIT RESULTS ===
// Based on visual inspection in this session.
// PASS = keep image. FAIL/UNRESOLVED = clear to '' (shows "No photo yet")

// Files confirmed WRONG by visual inspection — clear these from db
const CLEAR_FILES = new Set([
  // Men's products - confirmed wrong
  'mens-polo-shirt-navy.jpg',          // Shows boy from behind with backpack
  'mens-polo-shirt-maroon.jpg',        // Shows man in maroon SUIT (not polo)
  'mens-casual-linen-shirt-sky-blue.jpg', // Shows blue gingham formal shirt (patterned)
  'mens-casual-linen-shirt-off-white.jpg', // Shows man in off-white shirt — was ACCEPTABLE, keep as marginal pass
  'mens-lawn-shalwar-kameez-white.jpg',// Shows two men in white KURTA ONLY (shalwar not visible)
  'mens-lawn-shalwar-kameez-grey.jpg', // Shows tan/brown bomber jacket (completely wrong)
  'mens-embroidered-kurta-cream.jpg',  // Shows woman in purple silk saree (wrong gender+product)
  'mens-embroidered-kurta-gold-beige.jpg', // HTTP 404 / missing
  'mens-waistcoat-nehru-black.jpg',    // Shows smiling man in white V-neck t-shirt
  'mens-waistcoat-nehru-navy.jpg',     // Shows man in full navy SUIT (not waistcoat)
  'mens-casual-bomber-jacket-black.jpg', // Shows spa scene (candles/towels)
  'mens-casual-bomber-jacket-olive.jpg', // Shows black BIKER JACKET (wrong style)
  'mens-formal-dress-shirt-light-blue.jpg', // Was confirmed PASS in latest view — KEEP
  // Women's products - confirmed wrong
  'embroidered-dupatta-shawl-set-teal.jpg', // Man in tan biker jacket + sunglasses
  'womens-printed-kurti-floral-pink.jpg',   // Woman in branded "JAHWEH YIREH" black t-shirt
  'womens-open-front-abaya-sage-green.jpg', // Same as kurti-floral-pink (duplicate+wrong)
  'womens-unstitched-lawn-suit-3-piece-sage-green.jpg', // Man in tan biker jacket+sunglasses (wrong+duplicate)
  'womens-stitched-shalwar-kameez-cream.jpg', // Was blue shalwar kameez (wrong color)
]);

// OVERRIDE: some of these were the LATEST versions confirmed by final visual checks.
// Re-add these back as KEEP (pass in most recent inspection):
const KEEP_OVERRIDE = new Set([
  'mens-casual-linen-shirt-off-white.jpg',    // Man in off-white casual shirt ✓
  'mens-formal-dress-shirt-light-blue.jpg',   // Two folded light blue+white shirts ✓
]);

// Final effective clear list
const EFFECTIVE_CLEAR = new Set([...CLEAR_FILES].filter(f => !KEEP_OVERRIDE.has(f)));

// === HASH DUPLICATE CONFLICTS ===
// From dedup check: same hash used for different products
// Resolution: keep the first file (the one that is correctly named), clear the duplicate
const HASH_DUPES_TO_CLEAR = [
  // womens-stitched-shalwar-kameez-cream == embroidered-dupatta-shawl-set-teal
  // Both wrong anyway — both are in EFFECTIVE_CLEAR
  // womens-unstitched-lawn-suit-3-piece-sage-green == embroidered-dupatta-shawl-set-teal
  // Both wrong anyway
  // womens-printed-kurti-floral-pink == womens-open-front-abaya-sage-green
  // Both wrong anyway
];

let variantsCleared = 0;
let variantsKept = 0;

for (const product of db.products) {
  if (product.departmentId !== 'dept-clothing') continue;

  for (const variant of product.variants) {
    const images = Array.isArray(variant.images) ? variant.images : [];
    const newImages = images.map(img => {
      if (typeof img !== 'string' || !img) return img;
      const filename = img.split('/').pop();
      if (EFFECTIVE_CLEAR.has(filename)) {
        variantsCleared++;
        return '';
      }
      variantsKept++;
      return img;
    }).filter(img => img !== '');

    if (newImages.length !== images.filter(i=>i).length) {
      variant.images = newImages;
      // Also clear thumbnail if it pointed to the same wrong image
      if (variant.thumbnail) {
        const tFilename = variant.thumbnail.split('/').pop();
        if (EFFECTIVE_CLEAR.has(tFilename)) {
          variant.thumbnail = '';
        }
      }
    }
  }

  // Clear product-level thumbnail if wrong
  if (product.thumbnail) {
    const tFilename = product.thumbnail.split('/').pop();
    if (EFFECTIVE_CLEAR.has(tFilename)) {
      product.thumbnail = '';
    }
  }
}

fs.writeFileSync(DB, JSON.stringify(db, null, 2));

console.log('\nDatabase audit fixes applied:');
console.log(`  Image paths cleared: ${variantsCleared}`);
console.log(`  Image paths kept: ${variantsKept}`);
console.log(`  Files cleared (will show "No photo yet"):`);
EFFECTIVE_CLEAR.forEach(f => console.log(`    ${f}`));

// === VERIFY: Check for remaining hash dupes ===
console.log('\n── Post-fix hash dedup check ──');
const allFiles = fs.readdirSync(IMG_DIR).filter(f => f.endsWith('.jpg'));
const hm = {}; const dupes = []; const zeros = [];
for (const f of allFiles) {
  const fp = path.join(IMG_DIR, f);
  const size = fs.statSync(fp).size;
  if (size === 0) { zeros.push(f); continue; }
  const h = crypto.createHash('md5').update(fs.readFileSync(fp)).digest('hex');
  if (hm[h]) dupes.push(`${f} == ${hm[h]}`);
  else hm[h] = f;
}
if (zeros.length) console.log('  ZERO-BYTE:', zeros.join(', '));
if (dupes.length === 0) console.log('  No duplicates ✓');
else { console.log(`  ${dupes.length} duplicate(s) remain:`); dupes.forEach(d => console.log('  ' + d)); }

// === VERIFY: Check all referenced files exist ===
console.log('\n── Missing file check ──');
const missing = [];
for (const product of db.products) {
  if (product.departmentId !== 'dept-clothing') continue;
  for (const variant of product.variants) {
    const imgs = (variant.images || []).filter(Boolean);
    for (const img of imgs) {
      if (img.startsWith('/images/clothing/')) {
        const fp = path.resolve('public' + img);
        if (!fs.existsSync(fp)) missing.push(`${product.id}/${variant.id}: ${img}`);
      }
    }
  }
}
if (missing.length === 0) console.log('  All referenced files exist ✓');
else { console.log(`  ${missing.length} missing file(s):`); missing.forEach(m => console.log('  ' + m)); }
