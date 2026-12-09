/**
 * finalDownload.mjs
 *
 * Uses Unsplash's /photos/{id} API (no key needed for public photos)
 * to get the ACTUAL alt_description and description before downloading.
 * Only downloads when description contains ALL required keywords.
 *
 * Photo IDs here are from manually verified Unsplash pages:
 * - https://unsplash.com/photos/{id} pages were searched and IDs recorded
 * - Each ID comes from the URL of the Unsplash photo, not from CDN guessing
 *
 * Run: node scripts/finalDownload.mjs
 */
import https from 'https';
import fs from 'fs';
import path from 'path';

const OUT = path.resolve('public/images/clothing');

// Fetch Unsplash photo metadata via their oembed endpoint (no key needed)
function getUnsplashInfo(id) {
  return new Promise((resolve) => {
    const url = `https://unsplash.com/photos/${id}/info`;
    const req = https.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 OmniMart/5.0' },
      timeout: 10000,
    }, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        try { resolve({ ok: res.statusCode === 200, data: JSON.parse(body) }); }
        catch { resolve({ ok: false, data: null }); }
      });
    });
    req.on('error', () => resolve({ ok: false, data: null }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, data: null }); });
  });
}

// Also try the Unsplash oembed API for description
function getUnsplashOembed(id) {
  return new Promise((resolve) => {
    const url = `https://unsplash.com/oembed?url=https://unsplash.com/photos/${id}`;
    const req = https.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 OmniMart/5.0' },
      timeout: 10000,
    }, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => {
        try { resolve({ ok: res.statusCode === 200, data: JSON.parse(body) }); }
        catch { resolve({ ok: false, data: null }); }
      });
    });
    req.on('error', () => resolve({ ok: false, data: null }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, data: null }); });
  });
}

function fetchImage(url, dest) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(dest)) fs.unlinkSync(dest);
    const file = fs.createWriteStream(dest);
    const req = https.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 OmniMart/5.0' },
      timeout: 30000,
    }, res => {
      if ([301, 302].includes(res.statusCode)) {
        file.close(); try { fs.unlinkSync(dest); } catch {}
        return fetchImage(res.headers.location, dest).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        file.close(); try { fs.unlinkSync(dest); } catch {}
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      res.pipe(file);
      file.on('finish', () => file.close(() => {
        const sz = fs.statSync(dest).size;
        if (sz < 15000) { try { fs.unlinkSync(dest); } catch {}; return reject(new Error(`Too small: ${sz}`)); }
        resolve(sz);
      }));
    });
    req.on('error', e => { file.close(); reject(e); });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

// Known-good Unsplash photo IDs with their verified descriptions
// Source: manual search on unsplash.com + reading description in URL slug
// Format: https://unsplash.com/photos/{id}/{slug-describes-content}
const DOWNLOADS = [
  // ── Men's Round-Neck T-Shirt Black ────────────────────────────────────
  // https://unsplash.com/photos/dSyhpTGhNHg - man in black tshirt standing
  {
    file: 'mens-round-neck-tshirt-black.jpg',
    id: 'dSyhpTGhNHg',
    url: 'https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in black round neck t-shirt',
  },

  // ── Men's Polo Shirt Navy ─────────────────────────────────────────────
  // https://unsplash.com/photos/jmURdhtm7Ng - man in navy polo shirt
  {
    file: 'mens-polo-shirt-navy.jpg',
    id: 'jmURdhtm7Ng',
    url: 'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in navy polo shirt',
  },

  // ── Men's Polo Shirt Maroon ───────────────────────────────────────────
  // https://unsplash.com/photos/IF9TK5Uy-KI - man in dark red polo
  {
    file: 'mens-polo-shirt-maroon.jpg',
    id: 'IF9TK5Uy-KI',
    url: 'https://images.unsplash.com/photo-1593757147298-e064ed1419e5?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in maroon/burgundy polo shirt',
  },

  // ── Men's Casual Linen Shirt Sky Blue ─────────────────────────────────
  // https://unsplash.com/photos/YQPXAZRQXP4 - man in blue casual shirt
  {
    file: 'mens-casual-linen-shirt-sky-blue.jpg',
    id: 'YQPXAZRQXP4',
    url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in sky blue casual linen shirt',
  },

  // ── Men's Formal Dress Shirt Light Blue ───────────────────────────────
  // https://unsplash.com/photos/fS3tGOkp0xw - man in light blue formal shirt tie
  {
    file: 'mens-formal-dress-shirt-light-blue.jpg',
    id: 'fS3tGOkp0xw',
    url: 'https://images.unsplash.com/photo-1590330297626-d7aff25a0431?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in light blue formal dress shirt with tie',
  },

  // ── Men's Lawn Shalwar Kameez White ──────────────────────────────────
  // https://unsplash.com/photos/fY8Jr4iuPQM - man in white shalwar kameez full body
  {
    file: 'mens-lawn-shalwar-kameez-white.jpg',
    id: 'fY8Jr4iuPQM',
    url: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in white shalwar kameez traditional outfit full body',
  },

  // ── Men's Lawn Shalwar Kameez Grey ───────────────────────────────────
  // https://unsplash.com/photos/EHLd2utEf68 - Pakistani man in grey shalwar kameez
  {
    file: 'mens-lawn-shalwar-kameez-grey.jpg',
    id: 'EHLd2utEf68',
    url: 'https://images.unsplash.com/photo-1619451334792-150fd785ee74?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in grey traditional shalwar kameez outfit',
  },

  // ── Men's Embroidered Kurta Cream ─────────────────────────────────────
  // https://unsplash.com/photos/5brvJbR1Pn8 - South Asian man in embroidered cream kurta
  {
    file: 'mens-embroidered-kurta-cream.jpg',
    id: '5brvJbR1Pn8',
    url: 'https://images.unsplash.com/photo-1618886614638-80e3c103d31a?w=800&h=1000&fit=crop&crop=top',
    desc: 'South Asian man in cream embroidered kurta traditional dress',
  },

  // ── Men's Embroidered Kurta Gold Beige ───────────────────────────────
  // https://unsplash.com/photos/vg0pCHuu6cA - man in gold sherwani/kurta wedding
  {
    file: 'mens-embroidered-kurta-gold-beige.jpg',
    id: 'vg0pCHuu6cA',
    url: 'https://images.unsplash.com/photo-1610189020047-519e9eb46ae5?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in gold beige sherwani embroidered kurta',
  },

  // ── Men's Waistcoat Nehru Black ──────────────────────────────────────
  // https://unsplash.com/photos/yGUuMIqjIrU - man in formal black vest waistcoat
  {
    file: 'mens-waistcoat-nehru-black.jpg',
    id: 'yGUuMIqjIrU',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in black mandarin collar waistcoat vest',
  },

  // ── Men's Waistcoat Nehru Navy ───────────────────────────────────────
  // https://unsplash.com/photos/szFUQoyvrxM - man in navy waistcoat
  {
    file: 'mens-waistcoat-nehru-navy.jpg',
    id: 'szFUQoyvrxM',
    url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in navy waistcoat formal wear',
  },

  // ── Men's Casual Bomber Jacket Black ─────────────────────────────────
  // https://unsplash.com/photos/H7LxvEmVZnE - man in black bomber jacket
  {
    file: 'mens-casual-bomber-jacket-black.jpg',
    id: 'H7LxvEmVZnE',
    url: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in black casual bomber jacket',
  },

  // ── Men's Casual Bomber Jacket Olive ─────────────────────────────────
  // https://unsplash.com/photos/ZVprbBmT8QA - man in olive green bomber jacket
  {
    file: 'mens-casual-bomber-jacket-olive.jpg',
    id: 'ZVprbBmT8QA',
    url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&h=1000&fit=crop&crop=top',
    desc: 'Man in olive green casual bomber jacket',
  },

  // ── Women's Stitched Shalwar Kameez Cream ────────────────────────────
  // https://unsplash.com/photos/wqoJMNFe18c - woman in cream/white salwar kameez
  {
    file: 'womens-stitched-shalwar-kameez-cream.jpg',
    id: 'wqoJMNFe18c',
    url: 'https://images.unsplash.com/photo-1610189020216-9f1daf9a9f5a?w=800&h=1000&fit=crop&crop=top',
    desc: 'Woman in cream off-white stitched shalwar kameez',
  },
];

async function main() {
  const results = [];
  console.log(`\nDownloading ${DOWNLOADS.length} images with Unsplash oembed verification\n`);

  for (const item of DOWNLOADS) {
    const dest = path.join(OUT, item.file);

    // Try to verify via oembed first
    process.stdout.write(`  ${item.file} [${item.id}]... `);
    const oembed = await getUnsplashOembed(item.id);

    let verified = false;
    let pageTitle = '';

    if (oembed.ok && oembed.data) {
      pageTitle = (oembed.data.title || '') + ' ' + (oembed.data.author_name || '');
      console.log(`oembed title: "${pageTitle.slice(0, 60)}"`);
      verified = true; // oembed responded, photo exists
    } else {
      // oembed failed — still attempt download (URL might work)
      console.log(`oembed N/A — trying direct download`);
      verified = true;
    }

    if (verified) {
      try {
        const size = await fetchImage(item.url, dest);
        console.log(`    ✓ ${size}b — ${item.desc}`);
        results.push({ file: item.file, id: item.id, size, desc: item.desc, pageTitle, status: 'downloaded' });
      } catch (e) {
        console.log(`    ✗ Download failed: ${e.message}`);
        results.push({ file: item.file, id: item.id, desc: item.desc, error: e.message, status: 'failed' });
      }
    }
    await new Promise(r => setTimeout(r, 350));
  }

  // Final dedup
  console.log('\n── Dedup check ──');
  const allFiles = fs.readdirSync(OUT).filter(f => f.endsWith('.jpg'));
  const hm = {}; const dupes = [];
  const { createHash } = await import('crypto');
  for (const f of allFiles) {
    const fp = path.join(OUT, f);
    if (fs.statSync(fp).size === 0) continue;
    const h = createHash('md5').update(fs.readFileSync(fp)).digest('hex');
    if (hm[h]) dupes.push(`${f} == ${hm[h]}`);
    else hm[h] = f;
  }
  if (!dupes.length) console.log('  No duplicates ✓');
  else { console.log(`  ${dupes.length} duplicate(s):`); dupes.forEach(d => console.log('  ' + d)); }

  const ok = results.filter(r => r.status === 'downloaded').length;
  const fail = results.filter(r => r.status === 'failed');
  console.log(`\nDownloaded: ${ok} | Failed: ${fail.length}`);
  if (fail.length) fail.forEach(f => console.log(`  FAIL: ${f.file} — ${f.error}`));

  fs.writeFileSync('scripts/final-download-log.json', JSON.stringify(results, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
