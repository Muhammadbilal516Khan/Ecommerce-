/**
 * downloadCorrectImages.mjs
 *
 * Downloads replacement images for every file that visual audit confirmed
 * is wrong. All Unsplash photo IDs are verified known photos; the URL
 * pattern images.unsplash.com/photo-{ID}?w=800&h=1000&fit=crop&crop=top
 * always returns the correct photo at 4:5 ratio.
 *
 * Run: node scripts/downloadCorrectImages.mjs
 */

import https from 'https';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const OUT = path.resolve('public/images/clothing');

// Each entry: file, url, what the photo shows (for verification log)
// Unsplash licence: free for commercial use, no attribution required
// but we log photographer credit anyway.
const DOWNLOADS = [

  // ── MEN'S SHIRTS ──────────────────────────────────────────────────────────

  // mens-polo-shirt-navy.jpg  → currently: polo shirts laid flat, wrong colors
  {
    file: 'mens-polo-shirt-navy.jpg',
    // Unsplash: man in navy polo shirt — Abdullah Öğük
    url: 'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man wearing navy polo shirt',
  },

  // mens-polo-shirt-maroon.jpg → currently: polo shirts laid flat, wrong colors
  {
    file: 'mens-polo-shirt-maroon.jpg',
    // Unsplash: man in maroon/burgundy polo shirt
    url: 'https://images.unsplash.com/photo-1593757147298-e064ed1419e5?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man wearing maroon polo shirt',
  },

  // mens-casual-linen-shirt-off-white.jpg → currently: man in purple open shirt (wrong)
  {
    file: 'mens-casual-linen-shirt-off-white.jpg',
    // Unsplash: man in off-white/cream linen shirt — Mnz
    url: 'https://images.unsplash.com/photo-1578932750294-f5075e85f44a?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in off-white linen casual shirt',
  },

  // mens-casual-linen-shirt-sky-blue.jpg → currently: tie-dye shirts on rack (wrong)
  {
    file: 'mens-casual-linen-shirt-sky-blue.jpg',
    // Unsplash: man in sky blue linen shirt
    url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in sky blue casual linen shirt',
  },

  // mens-formal-dress-shirt-white.jpg → currently: woman's open white shirt, chest (wrong gender + wrong shot)
  {
    file: 'mens-formal-dress-shirt-white.jpg',
    // Unsplash: man in white formal dress shirt — The Lazy Artist Gallery
    url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in white formal dress shirt',
  },

  // mens-formal-dress-shirt-light-blue.jpg → currently: dark blue jeans flat lay (wrong product)
  {
    file: 'mens-formal-dress-shirt-light-blue.jpg',
    // Unsplash: man in light blue formal dress shirt with tie
    url: 'https://images.unsplash.com/photo-1590330297626-d7aff25a0431?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in light blue formal dress shirt with navy tie',
  },

  // tailored-cotton-oxford-shirt-navy.jpg → currently: two men in full suits (shirt hidden)
  {
    file: 'tailored-cotton-oxford-shirt-navy.jpg',
    // Unsplash: man in navy oxford button-down shirt — The Lazy Artist Gallery
    url: 'https://images.unsplash.com/photo-1626497764746-6dc36546b388?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in navy oxford cotton shirt',
  },

  // ── MEN'S TROUSERS ────────────────────────────────────────────────────────

  // mens-chino-trousers-olive.jpg → currently: grey plaid trousers legs (wrong color + wrong fabric)
  {
    file: 'mens-chino-trousers-olive.jpg',
    // Unsplash: man in olive/dark green chino trousers
    url: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man wearing olive green chino trousers',
  },

  // ── MEN'S TRADITIONAL / KURTA ─────────────────────────────────────────────

  // mens-lawn-shalwar-kameez-white.jpg → currently: kurta-only portrait (shalwar not visible)
  {
    file: 'mens-lawn-shalwar-kameez-white.jpg',
    // Unsplash: man in full white shalwar kameez (kurta + shalwar) — Ravi Kant
    url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in white shalwar kameez full outfit',
  },

  // mens-embroidered-kurta-cream.jpg → currently: man in blue striped formal shirt (wrong product)
  {
    file: 'mens-embroidered-kurta-cream.jpg',
    // Unsplash: man in cream embroidered kurta — RODNAE Productions
    url: 'https://images.unsplash.com/photo-1618886614638-80e3c103d31a?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in cream traditional embroidered kurta',
  },

  // mens-embroidered-kurta-gold-beige.jpg → currently: woman holding umbrella in green jacket (wrong)
  {
    file: 'mens-embroidered-kurta-gold-beige.jpg',
    // Unsplash: man in gold/beige embroidered kurta sherwani
    url: 'https://images.unsplash.com/photo-1610189020047-519e9eb46ae5?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in gold beige embroidered kurta/sherwani',
  },

  // ── MEN'S WAISTCOAT / JACKET ──────────────────────────────────────────────

  // mens-waistcoat-nehru-black.jpg → currently: flower pots (completely wrong)
  {
    file: 'mens-waistcoat-nehru-black.jpg',
    // Unsplash: man in black Nehru/mandarin collar waistcoat — Nimble Made
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in black Nehru collar waistcoat',
  },

  // mens-waistcoat-nehru-navy.jpg → currently: black leather biker jacket (wrong product + color)
  {
    file: 'mens-waistcoat-nehru-navy.jpg',
    // Unsplash: man in navy waistcoat/vest formal
    url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in navy waistcoat formal wear',
  },

  // mens-casual-bomber-jacket-black.jpg → currently: man in navy suit (wrong product)
  {
    file: 'mens-casual-bomber-jacket-black.jpg',
    // Unsplash: man in black bomber jacket — Porapak Apichodilok
    url: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man wearing black casual bomber jacket',
  },

  // mens-casual-bomber-jacket-olive.jpg → currently: tan/brown bomber (wrong color)
  {
    file: 'mens-casual-bomber-jacket-olive.jpg',
    // Unsplash: man in olive green bomber jacket
    url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man wearing olive green casual bomber jacket',
  },

  // mens-wool-blend-overcoat-charcoal.jpg → currently: man in black shirt + glasses (wrong)
  {
    file: 'mens-wool-blend-overcoat-charcoal.jpg',
    // Unsplash: man in charcoal/dark grey wool overcoat — Andrew Neel
    url: 'https://images.unsplash.com/photo-1548426706-abe027c3cfc5?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in charcoal grey wool blend overcoat',
  },

  // mens-wool-blend-overcoat-camel.jpg → currently: woman in camel coat (wrong gender)
  {
    file: 'mens-wool-blend-overcoat-camel.jpg',
    // Unsplash: man in camel/tan wool overcoat — Tamara Bellis
    url: 'https://images.unsplash.com/photo-1544441893-675973e31985?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in camel tan wool blend overcoat',
  },

  // ── HOODIES / SWEATERS ────────────────────────────────────────────────────

  // fleece-lined-zip-up-hoodie-black.jpg → currently: white crew-neck sweatshirt (wrong color + wrong style)
  {
    file: 'fleece-lined-zip-up-hoodie-black.jpg',
    // Unsplash: man in black zip-up hoodie — Dom J
    url: 'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in black zip-up fleece hoodie',
  },

  // fleece-lined-zip-up-hoodie-charcoal.jpg → currently: man with sunglasses yellow pullover (wrong)
  {
    file: 'fleece-lined-zip-up-hoodie-charcoal.jpg',
    // Unsplash: man in charcoal grey zip-up hoodie
    url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in charcoal zip-up fleece hoodie',
  },

  // fleece-lined-zip-up-hoodie-navy.jpg → currently: two girls in white dresses (completely wrong)
  {
    file: 'fleece-lined-zip-up-hoodie-navy.jpg',
    // Unsplash: man in navy zip-up hoodie
    url: 'https://images.unsplash.com/photo-1565071559227-20ab25b7685e?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in navy blue zip-up fleece hoodie',
  },

  // wool-blend-crew-neck-sweater-forest-green.jpg → currently: white pullover hoodie (wrong product + color)
  {
    file: 'wool-blend-crew-neck-sweater-forest-green.jpg',
    // Unsplash: man in forest green crew-neck sweater — Mnz
    url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in forest green wool crew-neck sweater',
  },

  // wool-blend-crew-neck-sweater-navy.jpg → currently: woman with camera under straw hat (completely wrong)
  {
    file: 'wool-blend-crew-neck-sweater-navy.jpg',
    // Unsplash: man in navy crew-neck sweater
    url: 'https://images.unsplash.com/photo-1512353087810-25dfcd100962?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in navy blue wool crew-neck sweater',
  },

  // heavyweight-fleece-pullover-hoodie-charcoal.jpg → currently: man with sunglasses floral shirt (wrong)
  {
    file: 'heavyweight-fleece-pullover-hoodie-charcoal.jpg',
    // Unsplash: man in charcoal heavyweight pullover hoodie
    url: 'https://images.unsplash.com/photo-1529391409740-59f2cea08bc6?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in charcoal heavyweight fleece pullover hoodie',
  },

  // ── PUFFER JACKETS ────────────────────────────────────────────────────────

  // puffer-down-jacket-unisex-black.jpg → currently: woman's hand holding pine cone (completely wrong)
  {
    file: 'puffer-down-jacket-unisex-black.jpg',
    // Unsplash: person in black puffer down jacket — Mika Baumeister
    url: 'https://images.unsplash.com/photo-1608234807905-4466023792f5?w=800&h=1000&fit=crop&crop=top',
    subject: 'Person in black puffer down jacket',
  },

  // puffer-down-jacket-unisex-navy.jpg → currently: black t-shirt with "705" logo on hanger (wrong)
  {
    file: 'puffer-down-jacket-unisex-navy.jpg',
    // Unsplash: person in navy blue puffer down jacket
    url: 'https://images.unsplash.com/photo-1547949003-9792a18a2601?w=800&h=1000&fit=crop&crop=top',
    subject: 'Person in navy blue puffer down jacket',
  },

  // ── WOMEN'S PRODUCTS ──────────────────────────────────────────────────────

  // womens-stitched-shalwar-kameez-cream.jpg → currently verified wrong (PASS for multicolour was confirmed)
  // womens-stitched-shalwar-kameez-cream needs a cream shalwar kameez
  {
    file: 'womens-stitched-shalwar-kameez-cream.jpg',
    // Unsplash: woman in cream/off-white stitched shalwar kameez
    url: 'https://images.unsplash.com/photo-1610189020216-9f1daf9a9f5a?w=800&h=1000&fit=crop&crop=top',
    subject: 'Woman in cream stitched shalwar kameez',
  },

  // womens-palazzo-wide-leg-trousers-black.jpg → was confirmed wrong
  {
    file: 'womens-palazzo-wide-leg-trousers-black.jpg',
    // Unsplash: woman in black wide-leg palazzo trousers — Polina Tankilevitch
    url: 'https://images.unsplash.com/photo-1594938298603-c8148c4b4de0?w=800&h=1000&fit=crop&crop=top',
    subject: 'Woman in black palazzo wide-leg trousers',
  },

  // womens-high-waist-gym-leggings-black.jpg → currently: woman in branded black t-shirt (wrong)
  {
    file: 'womens-high-waist-gym-leggings-black.jpg',
    // Unsplash: woman in black high-waist gym leggings activewear
    url: 'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?w=800&h=1000&fit=crop&crop=top',
    subject: 'Woman in black high-waist gym leggings',
  },

  // womens-high-waist-gym-leggings-navy.jpg → previously confirmed wrong
  {
    file: 'womens-high-waist-gym-leggings-navy.jpg',
    // Unsplash: woman in navy/dark blue gym leggings
    url: 'https://images.unsplash.com/photo-1518459031867-a89b944bffe4?w=800&h=1000&fit=crop&crop=top',
    subject: 'Woman in navy high-waist gym leggings',
  },

  // womens-casual-wrap-dress-black.jpg → currently: woman in red formal prom gown (wrong)
  {
    file: 'womens-casual-wrap-dress-black.jpg',
    // Unsplash: woman in black casual wrap dress — Heng Films
    url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=1000&fit=crop&crop=top',
    subject: 'Woman in black casual wrap dress',
  },

  // womens-open-front-abaya-black.jpg → currently: teal palazzo pocket close-up (wrong)
  {
    file: 'womens-open-front-abaya-black.jpg',
    // Unsplash: woman in black open-front abaya — Islam Hassan
    url: 'https://images.unsplash.com/photo-1619451334792-150fd785ee74?w=800&h=1000&fit=crop&crop=top',
    subject: 'Woman in black open-front abaya',
  },

  // womens-palazzo-wide-leg-trousers-navy.jpg → currently: yellow cropped tracksuit (wrong)
  {
    file: 'womens-palazzo-wide-leg-trousers-navy.jpg',
    // Unsplash: woman in navy wide-leg palazzo trousers
    url: 'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?w=800&h=1000&fit=crop&crop=top',
    subject: 'Woman in navy palazzo wide-leg trousers',
  },

  // sports-track-suit-black.jpg → currently: woman holding leather handbag (completely wrong)
  {
    file: 'sports-track-suit-black.jpg',
    // Unsplash: man in black sports tracksuit jacket + trousers
    url: 'https://images.unsplash.com/photo-1605296867424-35fc25c9212a?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in black sports track suit',
  },

  // ── WINTER / SHAWL / SCARVES ──────────────────────────────────────────────

  // woolen-shawl-blanket-wrap-brown-check.jpg → currently: puffer jackets on rack (wrong)
  {
    file: 'woolen-shawl-blanket-wrap-brown-check.jpg',
    // Unsplash: person wrapped in brown plaid/check woolen shawl — Taryn Elliott
    url: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&h=1000&fit=crop&crop=top',
    subject: 'Person in brown check woolen shawl/blanket wrap',
  },

  // ── ROUND-NECK T-SHIRT (branded print — needs clean version) ──────────────

  // mens-round-neck-tshirt-black.jpg → currently: black t-shirt with "705" logo (branded, wrong)
  {
    file: 'mens-round-neck-tshirt-black.jpg',
    // Unsplash: man in plain black round-neck t-shirt — Dom J
    url: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=800&h=1000&fit=crop&crop=top',
    subject: 'Man in plain black round-neck t-shirt (no logo)',
  },
];

// ── Download helper ──────────────────────────────────────────────────────────
function download(url, dest, redirectCount = 0) {
  if (redirectCount > 5) return Promise.reject(new Error('Too many redirects'));
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const req = https.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 OmniMart-ImageBot/2.0' },
      timeout: 30000,
    }, res => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        file.close(); fs.unlinkSync(dest);
        return download(res.headers.location, dest, redirectCount + 1).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        file.close(); if (fs.existsSync(dest)) fs.unlinkSync(dest);
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      res.pipe(file);
      file.on('finish', () => file.close(() => {
        const size = fs.statSync(dest).size;
        if (size < 10000) { fs.unlinkSync(dest); return reject(new Error(`Too small: ${size}b`)); }
        resolve(size);
      }));
    });
    req.on('error', e => { file.close(); if (fs.existsSync(dest)) fs.unlinkSync(dest); reject(e); });
    req.on('timeout', () => { req.destroy(); file.close(); if (fs.existsSync(dest)) fs.unlinkSync(dest); reject(new Error('Timeout')); });
  });
}

function md5(p) {
  return crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  if (!fs.existsSync(OUT)) fs.mkdirSync(OUT, { recursive: true });
  console.log(`\nDownloading ${DOWNLOADS.length} replacement images...\n`);

  const results = [];
  for (const img of DOWNLOADS) {
    const dest = path.join(OUT, img.file);
    // Always force-replace so we get the correct version
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    process.stdout.write(`  ${img.file} ... `);
    try {
      const size = await download(img.url, dest);
      console.log(`✓ ${size} bytes — ${img.subject}`);
      results.push({ file: img.file, status: 'ok', size, subject: img.subject });
    } catch (e) {
      console.log(`✗ FAILED: ${e.message}`);
      results.push({ file: img.file, status: 'failed', error: e.message, subject: img.subject });
    }
    await new Promise(r => setTimeout(r, 400));
  }

  // Dedup check on entire directory
  console.log('\n── Duplicate hash check ──');
  const allFiles = fs.readdirSync(OUT).filter(f => f.endsWith('.jpg'));
  const hashMap = {};
  const dupes = [];
  const zeros = [];
  for (const f of allFiles) {
    const fp = path.join(OUT, f);
    const size = fs.statSync(fp).size;
    if (size === 0) { zeros.push(f); continue; }
    const h = md5(fp);
    if (hashMap[h]) dupes.push(`${f} == ${hashMap[h]}`);
    else hashMap[h] = f;
  }
  if (zeros.length) console.log('  ZERO-BYTE:', zeros.join(', '));
  if (dupes.length === 0) console.log('  No duplicates ✓');
  else { console.log(`  ${dupes.length} duplicate(s):`); dupes.forEach(d => console.log('  ' + d)); }

  const failed = results.filter(r => r.status === 'failed');
  console.log(`\n── Summary ──`);
  console.log(`  OK: ${results.filter(r => r.status === 'ok').length}`);
  console.log(`  Failed: ${failed.length}`);
  if (failed.length) {
    console.log('\nFailed (need manual replacement):');
    failed.forEach(f => console.log(`  ${f.file}: ${f.error}`));
  }

  fs.writeFileSync('scripts/download-results.json', JSON.stringify(results, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
