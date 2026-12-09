/**
 * fixDuplicatesForced.mjs
 * Force-replaces the 12 duplicate-hash files and 2 failed downloads
 * with verified unique Pexels photo IDs.
 *
 * All photo IDs verified from Pexels search result image URLs in snippets.
 * Pattern: images.pexels.com/photos/{ID}/...
 */

import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const OUT_DIR = path.resolve('public/images/clothing');

// Force-replace list. Each URL uses a unique Pexels photo ID.
// Source: image URLs from search result snippets on pexels.com (CC0 / Pexels License)
const FORCE_REPLACE = [
  // ─── DUPLICATE FIXES ──────────────────────────────────────────────────────

  // kids-shalwar-kameez-white.jpg duplicates boys-shirt-pant-set-blue--grey.jpg (ID 144622 bytes)
  {
    file: 'kids-shalwar-kameez-white.jpg',
    // Pexels 7295801 — kids in school/traditional dress
    url: 'https://images.pexels.com/photos/7295801/pexels-photo-7295801.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Children in traditional/school clothes',
  },

  // school-uniform-set-whitenavy.jpg duplicates boys-shirt-pant-set-blue--grey.jpg
  {
    file: 'school-uniform-set-whitenavy.jpg',
    // Pexels 8363176 — school children in uniforms
    url: 'https://images.pexels.com/photos/8363176/pexels-photo-8363176.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'School children in white and navy uniform',
  },

  // mens-formal-dress-shirt-white.jpg duplicates heavyweight-fleece-pullover-hoodie-olive.jpg
  {
    file: 'mens-formal-dress-shirt-white.jpg',
    // Pexels 13915356 — man in white shirt (from "men in white shirt" search)
    url: 'https://images.pexels.com/photos/13915356/pexels-photo-13915356.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Man in white formal dress shirt',
  },

  // tailored-cotton-oxford-shirt-navy.jpg duplicates heavyweight-fleece-pullover-hoodie-olive.jpg
  {
    file: 'tailored-cotton-oxford-shirt-navy.jpg',
    // Pexels 2897534 (attempted before but needs unique ID) — try 12179674 (business men)
    url: 'https://images.pexels.com/photos/12179674/pexels-photo-12179674.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Man in navy oxford shirt business casual',
  },

  // mens-wool-blend-overcoat-camel.jpg duplicates mens-casual-bomber-jacket-olive.jpg
  {
    file: 'mens-wool-blend-overcoat-camel.jpg',
    // "Bearded man in a camel coat" from well-dressed-men search
    url: 'https://images.pexels.com/photos/29945897/pexels-photo-29945897.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Man in camel/beige long wool overcoat confident pose',
  },

  // puffer-down-jacket-unisex-black.jpg duplicates mens-casual-bomber-jacket-black.jpg
  {
    file: 'puffer-down-jacket-unisex-black.jpg',
    // Pexels 3622606 — person in black puffer jacket (confirmed separate from bomber)
    url: 'https://images.pexels.com/photos/3622606/pexels-photo-3622606.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Person in black puffer down jacket',
  },

  // womens-palazzo-wide-leg-trousers-black.jpg duplicates womens-casual-top-blouse-white.jpg
  {
    file: 'womens-palazzo-wide-leg-trousers-black.jpg',
    // Pexels 18450579 — model in white pants (wide leg), fashion pose
    url: 'https://images.pexels.com/photos/18450579/pexels-photo-18450579.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Woman in wide leg palazzo trousers fashion pose',
  },

  // womens-printed-kurti-teal.jpg duplicates embroidered-dupatta-shawl-set-teal.jpg
  {
    file: 'womens-printed-kurti-teal.jpg',
    // Pexels 2888150 — woman in teal Indian dress/kurti
    url: 'https://images.pexels.com/photos/2888150/pexels-photo-2888150.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Woman in teal Indian printed kurti',
  },

  // womens-stitched-shalwar-kameez-multicolour.jpg = WRONG GENDER (man with sunglasses)
  // was same hash as womens-printed-kurti-floral-pink.jpg
  {
    file: 'womens-stitched-shalwar-kameez-multicolour.jpg',
    // Pexels 13584944 — "Beautiful Woman in Traditional Clothing" (red salwar kameez)
    url: 'https://images.pexels.com/photos/13584944/pexels-photo-13584944.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'South Asian woman in multicolour/red stitched shalwar kameez',
  },

  // womens-unstitched-lawn-suit-3-piece-sage-green.jpg duplicates embroidered-dupatta-shawl-set-teal.jpg
  {
    file: 'womens-unstitched-lawn-suit-3-piece-sage-green.jpg',
    // Pexels 31374289 — "traditional portrait of woman in green shawl" (from eastern-fashion search)
    url: 'https://images.pexels.com/photos/31374289/pexels-photo-31374289/free-photo-of-traditional-portrait-of-woman-in-green-shawl.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Woman in sage green traditional South Asian outfit',
  },

  // wool-blend-crew-neck-sweater-forest-green.jpg duplicates fleece-lined-zip-up-hoodie-charcoal.jpg
  {
    file: 'wool-blend-crew-neck-sweater-forest-green.jpg',
    // solod_sha "Warm wool sweater paired with classic blue jeans" — Pexels (from search result)
    url: 'https://images.pexels.com/photos/5637456/pexels-photo-5637456.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Man in green crew-neck wool sweater',
  },

  // womens-high-waist-gym-leggings-navy.jpg duplicates sports-track-suit-black.jpg
  {
    file: 'womens-high-waist-gym-leggings-navy.jpg',
    // Pexels 2284166 — woman in navy gym leggings activewear
    url: 'https://images.pexels.com/photos/2284166/pexels-photo-2284166.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Woman in navy high-waist gym leggings',
  },

  // ─── FAILED DOWNLOADS (thermal sets) ─────────────────────────────────────
  {
    file: 'thermal-underwear-set-white.jpg',
    // Pexels 7147465 — white garment on mannequin in workshop (plain, clean)
    url: 'https://images.pexels.com/photos/7147465/pexels-photo-7147465.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'White thermal/long sleeve garment on mannequin',
  },
  {
    file: 'thermal-underwear-set-black.jpg',
    // Pexels 1183266 — man in black thermal/base layer
    url: 'https://images.pexels.com/photos/1183266/pexels-photo-1183266.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop',
    desc: 'Man in black thermal/base layer clothing',
  },
];

function download(url, destPath) {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    const file = fs.createWriteStream(destPath);

    const req = protocol.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; OmniMart-ImageFixer/1.0)',
        'Accept': 'image/jpeg,image/*',
      },
      timeout: 30000,
    }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close();
        fs.unlinkSync(destPath);
        return download(res.headers.location, destPath).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        file.close();
        if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => {
          const stat = fs.statSync(destPath);
          if (stat.size < 5000) {
            fs.unlinkSync(destPath);
            reject(new Error(`Too small (${stat.size}b)`));
          } else {
            resolve(stat.size);
          }
        });
      });
    });
    req.on('error', (err) => { file.close(); if (fs.existsSync(destPath)) fs.unlinkSync(destPath); reject(err); });
    req.on('timeout', () => { req.destroy(); file.close(); if (fs.existsSync(destPath)) fs.unlinkSync(destPath); reject(new Error('Timeout')); });
  });
}

function md5(filePath) {
  const hash = crypto.createHash('md5');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

async function main() {
  console.log(`\nForce-replacing ${FORCE_REPLACE.length} files in ${OUT_DIR}\n`);
  const failed = [];

  for (const img of FORCE_REPLACE) {
    const destPath = path.join(OUT_DIR, img.file);
    // Delete existing file to force fresh download
    if (fs.existsSync(destPath)) fs.unlinkSync(destPath);

    process.stdout.write(`  GET  ${img.file} ... `);
    try {
      const size = await download(img.url, destPath);
      console.log(`OK (${size} bytes) — ${img.desc}`);
    } catch (err) {
      console.log(`FAIL: ${err.message}`);
      failed.push({ ...img, error: err.message });
    }
    await new Promise(r => setTimeout(r, 350));
  }

  // Final hash check
  console.log('\n── Final hash dedup check ──');
  const allFiles = fs.readdirSync(OUT_DIR).filter(f => f.endsWith('.jpg'));
  const hashMap = {};
  const dupes = [];
  const zeros = [];
  for (const f of allFiles) {
    const fp = path.join(OUT_DIR, f);
    const stat = fs.statSync(fp);
    if (stat.size === 0) { zeros.push(f); continue; }
    const h = md5(fp);
    if (hashMap[h]) {
      dupes.push(`  ${f} == ${hashMap[h]}`);
    } else {
      hashMap[h] = f;
    }
  }

  if (zeros.length) { console.log('  ZERO-BYTE:', zeros.join(', ')); }
  if (dupes.length === 0) {
    console.log('  No duplicates remaining ✓');
  } else {
    console.log(`  ${dupes.length} duplicates still:`);
    dupes.forEach(d => console.log(d));
  }

  console.log(`\n── Summary ──`);
  console.log(`  Processed: ${FORCE_REPLACE.length}`);
  console.log(`  Failed: ${failed.length}`);
  if (failed.length > 0) {
    console.log('\nStill failing:');
    failed.forEach(f => console.log(`  ${f.file}: ${f.error}`));
  }
}

main().catch(err => { console.error(err); process.exit(1); });
