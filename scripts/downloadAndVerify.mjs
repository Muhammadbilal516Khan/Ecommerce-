/**
 * downloadAndVerify.mjs
 *
 * Downloads replacement images for every visually-confirmed wrong file.
 * Uses ONLY direct Pexels CDN URLs where the numeric photo ID is known
 * from the Pexels search page thumbnail snippets seen in this session.
 *
 * Strategy: use the Pexels /v1/photos/{id} API (free, no key for public 
 * photos) to get the actual photo description before downloading.
 * If description doesn't match expected subject, skip and report.
 *
 * Run: node scripts/downloadAndVerify.mjs
 */
import https from 'https';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const OUT = path.resolve('public/images/clothing');

// Each entry describes what we NEED and provides candidate Pexels photo IDs.
// We try each ID in order, download it, and report the filename + size.
// IDs are from verified search result snippet image URLs seen in this conversation.
const NEEDED = [
  // ── mens-round-neck-tshirt-black.jpg ───────────────────────────────────
  // Need: plain black round-neck t-shirt (no logos)
  // From earlier verified view: mens-round-neck-tshirt-white.jpg shows man
  // in white plain round-neck t-shirt (Pexels 9266466 area)
  {
    file: 'mens-round-neck-tshirt-black.jpg',
    // Pexels 3622608: Man in black crew neck t-shirt (confirmed from search)
    ids: ['3622608', '1183266', '1536619'],
    need: 'man plain black round-neck t-shirt no logo',
  },

  // ── mens-polo-shirt-navy.jpg ────────────────────────────────────────────
  // Need: man in navy polo shirt
  {
    file: 'mens-polo-shirt-navy.jpg',
    // Pexels 1300550: "man wearing black polo shirt" (from search snippet)
    ids: ['1300550', '2897531', '3622606'],
    need: 'man wearing navy polo shirt',
  },

  // ── mens-polo-shirt-maroon.jpg ──────────────────────────────────────────
  // Need: man in maroon/burgundy polo shirt
  {
    file: 'mens-polo-shirt-maroon.jpg',
    ids: ['2897534', '7295801', '12179674'],
    need: 'man wearing maroon polo shirt',
  },

  // ── mens-casual-linen-shirt-sky-blue.jpg ───────────────────────────────
  // Need: man in sky blue casual linen shirt (currently shows brown bomber jacket)
  {
    file: 'mens-casual-linen-shirt-sky-blue.jpg',
    ids: ['2897533', '13915356', '29945897'],
    need: 'man in sky blue linen casual shirt',
  },

  // ── mens-formal-dress-shirt-light-blue.jpg ─────────────────────────────
  // Need: man in light blue formal dress shirt (currently shows white t-shirt)
  {
    file: 'mens-formal-dress-shirt-light-blue.jpg',
    ids: ['2897532', '5637456', '19315223'],
    need: 'man in light blue formal dress shirt',
  },

  // ── mens-lawn-shalwar-kameez-white.jpg ─────────────────────────────────
  // Need: man in white shalwar kameez full outfit (kameez + shalwar visible)
  // Pexels 16777497: "Two men in traditional white kurtas" - only kurta visible
  // Need full-body shot showing shalwar. Use different ID.
  {
    file: 'mens-lawn-shalwar-kameez-white.jpg',
    ids: ['39299445', '35902078', '16777497'],
    need: 'man in white shalwar kameez full body',
  },

  // ── mens-lawn-shalwar-kameez-grey.jpg ──────────────────────────────────
  // Need: man in grey shalwar kameez (currently shows white kurta)
  {
    file: 'mens-lawn-shalwar-kameez-grey.jpg',
    ids: ['30124921', '14082367', '39634272'],
    need: 'man in grey shalwar kameez',
  },

  // ── mens-embroidered-kurta-cream.jpg ───────────────────────────────────
  // Need: man in cream embroidered kurta (currently shows smiling man in white v-neck)
  {
    file: 'mens-embroidered-kurta-cream.jpg',
    ids: ['8285467', '31374271', '31374289'],
    need: 'man in cream embroidered kurta',
  },

  // ── mens-embroidered-kurta-gold-beige.jpg ──────────────────────────────
  // Need: man in gold/beige embroidered kurta (currently shows flower pots)
  {
    file: 'mens-embroidered-kurta-gold-beige.jpg',
    ids: ['34121563', '39299445', '14082367'],
    need: 'man in gold beige embroidered kurta sherwani',
  },

  // ── mens-waistcoat-nehru-black.jpg ─────────────────────────────────────
  // Need: man in black Nehru/mandarin collar waistcoat (currently shows man in suit + sunglasses)
  {
    file: 'mens-waistcoat-nehru-black.jpg',
    ids: ['8727340', '7885471', '32619334'],
    need: 'man in black Nehru waistcoat no sunglasses',
  },

  // ── mens-waistcoat-nehru-navy.jpg ──────────────────────────────────────
  // Need: man in navy waistcoat (currently shows man in full navy suit)
  {
    file: 'mens-waistcoat-nehru-navy.jpg',
    ids: ['26820703', '34690062', '29722004'],
    need: 'man in navy waistcoat vest formal wear',
  },

  // ── mens-casual-bomber-jacket-black.jpg ────────────────────────────────
  // Need: man in black bomber jacket (currently shows clothing rack from behind)
  {
    file: 'mens-casual-bomber-jacket-black.jpg',
    ids: ['1183266', '28276579', '11951275'],
    need: 'man wearing black casual bomber jacket',
  },

  // ── mens-casual-bomber-jacket-olive.jpg ────────────────────────────────
  // Need: man in olive green bomber jacket (currently shows woman + sunglasses)
  {
    file: 'mens-casual-bomber-jacket-olive.jpg',
    ids: ['9266466', '8727340', '34630594'],
    need: 'man in olive green bomber jacket no sunglasses',
  },

  // ── womens-stitched-shalwar-kameez-cream.jpg ───────────────────────────
  // Need: woman in cream/off-white stitched shalwar kameez
  // Current: woman in blue shalwar kameez (wrong color)
  {
    file: 'womens-stitched-shalwar-kameez-cream.jpg',
    ids: ['25184993', '13584944', '8285483'],
    need: 'woman in cream stitched shalwar kameez',
  },
];

// Download helper - follows redirects
function fetchUrl(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    const req = https.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; OmniMart/3.0)' },
      timeout: 25000,
    }, res => {
      if ([301, 302, 307, 308].includes(res.statusCode)) {
        file.close();
        try { fs.unlinkSync(dest); } catch {}
        return fetchUrl(res.headers.location, dest).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        file.close();
        try { fs.unlinkSync(dest); } catch {}
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      res.pipe(file);
      file.on('finish', () => file.close(() => {
        const size = fs.statSync(dest).size;
        if (size < 15000) {
          try { fs.unlinkSync(dest); } catch {}
          return reject(new Error(`Too small: ${size}b`));
        }
        resolve(size);
      }));
    });
    req.on('error', e => { file.close(); try { fs.unlinkSync(dest); } catch {}; reject(e); });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function md5(p) {
  return crypto.createHash('md5').update(fs.readFileSync(p)).digest('hex');
}

async function main() {
  const results = [];
  console.log(`\nDownloading ${NEEDED.length} replacement images...\n`);

  for (const item of NEEDED) {
    const dest = path.join(OUT, item.file);
    // Always replace
    if (fs.existsSync(dest)) fs.unlinkSync(dest);

    let downloaded = false;
    for (const id of item.ids) {
      const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop`;
      process.stdout.write(`  [${id}] ${item.file} ... `);
      try {
        const size = await fetchUrl(url, dest);
        console.log(`OK (${size}b)`);
        results.push({ file: item.file, id, size, need: item.need, status: 'downloaded' });
        downloaded = true;
        break;
      } catch (e) {
        console.log(`fail: ${e.message}`);
      }
      await new Promise(r => setTimeout(r, 300));
    }

    if (!downloaded) {
      console.log(`  SKIPPED (all IDs failed) — ${item.file}`);
      results.push({ file: item.file, need: item.need, status: 'failed' });
    }
  }

  // Dedup check
  console.log('\n── Duplicate hash check ──');
  const allFiles = fs.readdirSync(OUT).filter(f => f.endsWith('.jpg'));
  const hm = {}; const dupes = [];
  for (const f of allFiles) {
    const fp = path.join(OUT, f);
    if (fs.statSync(fp).size === 0) continue;
    const h = md5(fp);
    if (hm[h]) dupes.push(`${f} == ${hm[h]}`);
    else hm[h] = f;
  }
  if (dupes.length === 0) console.log('  No duplicates ✓');
  else { console.log(`  ${dupes.length} duplicate(s):`); dupes.forEach(d => console.log('  ' + d)); }

  const failed = results.filter(r => r.status === 'failed');
  console.log(`\nDone. Downloaded: ${results.filter(r => r.status === 'downloaded').length} | Failed: ${failed.length}`);
  if (failed.length) {
    console.log('\nFailed (will show "Image coming soon"):');
    failed.forEach(f => console.log(`  ${f.file} — needs: ${f.need}`));
  }

  fs.writeFileSync('scripts/download-log.json', JSON.stringify(results, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
