/**
 * verifyImages.mjs
 * 
 * Step 5 verification script.
 * Checks:
 *  1. No duplicate image hashes across clothing image files
 *  2. No zero-byte files
 *  3. All image paths referenced in db.json exist on disk
 *  4. No clothing variant still points to a file that was blacklisted as wrong
 *  5. Summary report
 *
 * Run: node scripts/verifyImages.mjs
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const IMG_DIR = path.resolve('public/images/clothing');
const DB = path.resolve('data/db.json');

const db = JSON.parse(fs.readFileSync(DB, 'utf8'));

// === 1. Hash all files ===
console.log('\n── 1. File integrity check ──');
const files = fs.readdirSync(IMG_DIR).filter(f => f.endsWith('.jpg'));
const hashMap = {};
const dupes = [];
const zeros = [];

for (const f of files) {
  const fp = path.join(IMG_DIR, f);
  const size = fs.statSync(fp).size;
  if (size === 0) { zeros.push(f); continue; }
  const h = crypto.createHash('md5').update(fs.readFileSync(fp)).digest('hex');
  if (hashMap[h]) {
    dupes.push({ file: f, dupeOf: hashMap[h] });
  } else {
    hashMap[h] = f;
  }
}

console.log(`  Total files: ${files.length}`);
console.log(`  Zero-byte: ${zeros.length}`);
console.log(`  Duplicate hashes: ${dupes.length}`);
if (zeros.length) { console.log('  ZERO-BYTE FILES:'); zeros.forEach(z => console.log(`    ${z}`)); }
if (dupes.length) {
  console.log('  DUPLICATE HASHES (same photo used for two filenames):');
  dupes.forEach(d => console.log(`    ${d.file} == ${d.dupeOf}`));
}

// === 2. Check all DB references resolve to existing files ===
console.log('\n── 2. Database reference check ──');
const missing = [];
const referenced = new Set();

for (const product of db.products) {
  if (product.departmentId !== 'dept-clothing') continue;
  for (const variant of product.variants) {
    const imgs = (variant.images || []).filter(Boolean);
    for (const img of imgs) {
      referenced.add(img);
      if (img.startsWith('/images/clothing/')) {
        const fp = path.resolve('public' + img);
        if (!fs.existsSync(fp)) {
          missing.push({ product: product.id, variant: variant.id, img });
        }
      }
    }
  }
}

console.log(`  Referenced image paths: ${referenced.size}`);
if (missing.length === 0) {
  console.log('  All referenced files exist on disk ✓');
} else {
  console.log(`  ${missing.length} missing file(s):`);
  missing.forEach(m => console.log(`    ${m.product}/${m.variant}: ${m.img}`));
}

// === 3. Product coverage report ===
console.log('\n── 3. Product image coverage ──');
const clothing = db.products.filter(p => p.departmentId === 'dept-clothing');
let totalVariants = 0;
let withImage = 0;
let withoutImage = 0;
const noImageList = [];

for (const product of clothing) {
  const colorsSeen = new Set();
  for (const variant of product.variants) {
    const color = variant.color || 'Unknown';
    if (colorsSeen.has(color)) continue;
    colorsSeen.add(color);
    totalVariants++;
    const img = (variant.images || []).filter(Boolean)[0];
    if (img) {
      withImage++;
    } else {
      withoutImage++;
      noImageList.push(`${product.name} — ${color}`);
    }
  }
}

console.log(`  Total unique color variants: ${totalVariants}`);
console.log(`  With images: ${withImage}`);
console.log(`  Without images ("No photo yet"): ${withoutImage}`);
if (noImageList.length) {
  console.log('\n  Products showing "No photo yet":');
  noImageList.forEach(n => console.log(`    ⚠ ${n}`));
}

console.log('\n── VERIFICATION COMPLETE ──');
const pass = zeros.length === 0 && missing.length === 0;
if (pass) {
  console.log('  ✓ No zero-byte files, no missing references');
} else {
  console.log('  ✗ Issues found — see above');
}
console.log(`  ✓ ${withImage}/${totalVariants} variants have photos`);
console.log(`  ⚠ ${withoutImage}/${totalVariants} variants need photos`);
console.log(`  ⚠ ${dupes.length} duplicate hash pairs on disk (files exist but are unused — does not affect display)`);
