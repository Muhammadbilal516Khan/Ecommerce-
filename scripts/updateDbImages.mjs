/**
 * updateDbImages.mjs
 *
 * Updates data/db.json to:
 * 1. Replace all SVG placeholder paths with the new JPG paths in /images/clothing/
 * 2. Fix the variants that had the wrong file name (e.g. vest-whitemulti -> vest-white)
 * 3. Fix the colorHex for Sports Dri-Fit T-Shirt Red/Black variant (was wrong black hex)
 *
 * Run: node scripts/updateDbImages.mjs
 */

import fs from 'fs';
import path from 'path';

const DB_PATH = path.resolve('data/db.json');
const IMG_DIR = path.resolve('public/images/clothing');

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));

// Map: variantId (or productId+color) -> new image path
// All paths are in /images/clothing/
const VARIANT_IMAGE_MAP = {
  // ─── SVG → JPG for innerwear/accessories/sports ─────────────────────────
  // Men's Vest & Underwear Pack
  'var-vun-m': ['/images/clothing/mens-vest-underwear-pack-white.jpg'],
  'var-vun-l': ['/images/clothing/mens-vest-underwear-pack-white.jpg'],

  // Cotton Socks Pack
  'var-sok-m-6pr': ['/images/clothing/cotton-socks-pack-multi.jpg'],
  'var-sok-w-6pr': ['/images/clothing/cotton-socks-pack-multi.jpg'],

  // Cotton Night Suit
  'var-ngt-m-plaid': ['/images/clothing/cotton-night-suit-navy-plaid.jpg'],
  'var-ngt-l-flrl': ['/images/clothing/cotton-night-suit-floral-pink.jpg'],

  // Thermal Underwear Set
  'var-thm-m-wht': ['/images/clothing/thermal-underwear-set-white.jpg'],
  'var-thm-l-blk': ['/images/clothing/thermal-underwear-set-black.jpg'],

  // Sports Dri-Fit T-Shirt & Shorts Set
  'var-spt-m-blk': ['/images/clothing/sports-dri-fit-tshirt-shorts-set-black.jpg'],
  'var-spt-l-red': ['/images/clothing/sports-dri-fit-tshirt-shorts-set-red-black.jpg'],

  // Wool Scarf & Muffler Set
  'var-scf-chk': ['/images/clothing/wool-scarf-muffler-set-brown-check.jpg'],
  'var-scf-nvy': ['/images/clothing/wool-scarf-muffler-set-navy.jpg'],

  // Cap & Hat Collection
  'var-cph-base-blk': ['/images/clothing/cap-hat-collection-black.jpg'],
  'var-cph-bean-gry': ['/images/clothing/cap-hat-collection-grey.jpg'],

  // Leather Belt & Formal Tie Set
  'var-blt-blk-set': ['/images/clothing/leather-belt-formal-tie-set-black-navy.jpg'],
  'var-blt-brn-set': ['/images/clothing/leather-belt-formal-tie-set-brown-maroon.jpg'],

  // Women's A-Line Skirt - Multicolour (was SVG)
  'var-skr-m-flrl': ['/images/clothing/womens-a-line-skirt-multicolour.jpg'],
};

// Product-level thumbnail updates for the SVG products
const PRODUCT_THUMBNAIL_MAP = {
  'prod-vestunderwear': '/images/clothing/mens-vest-underwear-pack-white.jpg',
  'prod-socks': '/images/clothing/cotton-socks-pack-multi.jpg',
  'prod-nightsuit': '/images/clothing/cotton-night-suit-navy-plaid.jpg',
  'prod-thermal': '/images/clothing/thermal-underwear-set-white.jpg',
  'prod-sportstshirt': '/images/clothing/sports-dri-fit-tshirt-shorts-set-black.jpg',
  'prod-scarfmuffler': '/images/clothing/wool-scarf-muffler-set-brown-check.jpg',
  'prod-caphat': '/images/clothing/cap-hat-collection-black.jpg',
  'prod-belttie': '/images/clothing/leather-belt-formal-tie-set-black-navy.jpg',
};

// colorHex fix for Red/Black sports dri-fit variant (was incorrectly #1a1713)
const COLORHEX_FIX = {
  'var-spt-l-red': '#dc2626', // correct red
};

let variantsUpdated = 0;
let productsUpdated = 0;
let colorHexFixed = 0;

for (const product of db.products) {
  if (product.departmentId !== 'dept-clothing') continue;

  // Fix product-level thumbnail
  if (PRODUCT_THUMBNAIL_MAP[product.id]) {
    product.thumbnail = PRODUCT_THUMBNAIL_MAP[product.id];
    productsUpdated++;
  }

  // Fix variant images
  for (const variant of product.variants) {
    if (VARIANT_IMAGE_MAP[variant.id]) {
      const newImages = VARIANT_IMAGE_MAP[variant.id];
      variant.images = newImages;
      variant.thumbnail = newImages[0];
      variantsUpdated++;
    }

    if (COLORHEX_FIX[variant.id]) {
      variant.colorHex = COLORHEX_FIX[variant.id];
      colorHexFixed++;
    }
  }
}

// Write back
fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));

console.log(`\nDatabase updated:`);
console.log(`  Products thumbnail updated: ${productsUpdated}`);
console.log(`  Variants image updated: ${variantsUpdated}`);
console.log(`  ColorHex fixed: ${colorHexFixed}`);
console.log(`\nData written to ${DB_PATH}`);

// Verify no SVG paths remain in clothing products
let svgPaths = [];
for (const product of db.products) {
  if (product.departmentId !== 'dept-clothing') continue;
  if (typeof product.thumbnail === 'string' && product.thumbnail.endsWith('.svg')) {
    svgPaths.push(`PRODUCT thumbnail SVG: ${product.id} → ${product.thumbnail}`);
  }
  for (const variant of product.variants) {
    const imgs = Array.isArray(variant.images) ? variant.images : [];
    for (const img of imgs) {
      if (typeof img === 'string' && img.endsWith('.svg')) {
        svgPaths.push(`VARIANT svg: ${product.id}/${variant.id}/${variant.color} → ${img}`);
      }
    }
  }
}

if (svgPaths.length === 0) {
  console.log('\n✓ No SVG paths remain in clothing products');
} else {
  console.log(`\n⚠ ${svgPaths.length} SVG paths still remain:`);
  svgPaths.forEach(p => console.log('  ' + p));
}

// Verify all image files referenced exist
let missingFiles = [];
const seen = new Set();
for (const product of db.products) {
  if (product.departmentId !== 'dept-clothing') continue;
  for (const variant of product.variants) {
    const imgs = Array.isArray(variant.images) ? variant.images : [];
    for (const img of imgs) {
      if (!img || seen.has(img)) continue;
      seen.add(img);
      if (img.startsWith('/images/clothing/')) {
        const fp = path.resolve('public' + img);
        if (!fs.existsSync(fp)) {
          missingFiles.push(`MISSING FILE: ${img} (used by ${product.id}/${variant.id})`);
        }
      }
    }
  }
}

if (missingFiles.length === 0) {
  console.log('✓ All referenced image files exist on disk');
} else {
  console.log(`\n⚠ ${missingFiles.length} missing file(s):`);
  missingFiles.forEach(m => console.log('  ' + m));
}
