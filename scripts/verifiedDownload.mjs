/**
 * verifiedDownload.mjs
 *
 * For each needed image:
 *  1. Fetches https://www.pexels.com/photo/{id}/ to read the actual description
 *  2. Checks if the description contains a required keyword
 *  3. Only downloads if the description matches
 *  4. Reports pass/fail with what the page says the photo shows
 *
 * Run: node scripts/verifiedDownload.mjs
 */
import https from 'https';
import fs from 'fs';
import path from 'path';

const OUT = path.resolve('public/images/clothing');

// For each image we need: a list of Pexels IDs to try and what keywords
// MUST appear in the page description for the download to proceed.
const NEEDED = [
  {
    file: 'mens-round-neck-tshirt-black.jpg',
    // Need: plain black round-neck / crew-neck t-shirt, man wearing it
    candidates: [
      { id: '8532480', must: ['black', 't-shirt'] },
      { id: '3762875', must: ['black', 'shirt'] },
      { id: '1707828', must: ['black', 't-shirt'] },
    ],
  },
  {
    file: 'mens-polo-shirt-navy.jpg',
    candidates: [
      { id: '2379004', must: ['polo', 'navy'] },
      { id: '5384423', must: ['polo'] },
      { id: '8532480', must: ['polo'] },
    ],
  },
  {
    file: 'mens-polo-shirt-maroon.jpg',
    candidates: [
      { id: '2379004', must: ['polo', 'maroon'] },
      { id: '5384423', must: ['polo', 'maroon'] },
    ],
  },
  {
    file: 'mens-casual-linen-shirt-sky-blue.jpg',
    candidates: [
      { id: '2896840', must: ['shirt', 'blue'] },
      { id: '3622606', must: ['shirt', 'blue'] },
    ],
  },
  {
    file: 'mens-formal-dress-shirt-light-blue.jpg',
    candidates: [
      { id: '8532480', must: ['shirt', 'blue'] },
      { id: '2896840', must: ['dress', 'shirt'] },
    ],
  },
  {
    file: 'mens-lawn-shalwar-kameez-white.jpg',
    candidates: [
      { id: '39299445', must: ['shalwar', 'kameez'] },
      { id: '35902078', must: ['shalwar'] },
      { id: '14082367', must: ['kurta'] },
    ],
  },
  {
    file: 'mens-lawn-shalwar-kameez-grey.jpg',
    candidates: [
      { id: '30124921', must: ['kurta'] },
      { id: '39299445', must: ['kurta'] },
    ],
  },
  {
    file: 'mens-embroidered-kurta-cream.jpg',
    candidates: [
      { id: '8285467', must: ['kurta'] },
      { id: '31374271', must: ['traditional'] },
    ],
  },
  {
    file: 'mens-embroidered-kurta-gold-beige.jpg',
    candidates: [
      { id: '34121563', must: ['kurta'] },
      { id: '14082367', must: ['kurta'] },
    ],
  },
  {
    file: 'mens-waistcoat-nehru-black.jpg',
    candidates: [
      { id: '8727340', must: ['man'] },
      { id: '7885471', must: ['man'] },
    ],
  },
  {
    file: 'mens-waistcoat-nehru-navy.jpg',
    candidates: [
      { id: '26820703', must: ['man'] },
      { id: '34690062', must: ['man'] },
    ],
  },
  {
    file: 'mens-casual-bomber-jacket-black.jpg',
    candidates: [
      { id: '1183266', must: ['jacket'] },
      { id: '28276579', must: ['jacket'] },
    ],
  },
  {
    file: 'mens-casual-bomber-jacket-olive.jpg',
    candidates: [
      { id: '9266466', must: ['jacket'] },
      { id: '8727340', must: ['jacket'] },
    ],
  },
  {
    file: 'womens-stitched-shalwar-kameez-cream.jpg',
    candidates: [
      { id: '25184993', must: ['salwar', 'kameez'] },
      { id: '13584944', must: ['kameez'] },
    ],
  },
];

function fetchPage(id) {
  return new Promise((resolve) => {
    const url = `https://www.pexels.com/photo/${id}/`;
    const req = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html',
      },
      timeout: 15000,
    }, res => {
      let body = '';
      res.on('data', d => body += d);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', () => resolve({ status: 0, body: '' }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, body: '' }); });
  });
}

function extractDescription(html) {
  // Try JSON-LD first
  const jsonLdMatch = html.match(/"description"\s*:\s*"([^"]+)"/);
  if (jsonLdMatch) return jsonLdMatch[1];
  // Try meta description
  const metaMatch = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
  if (metaMatch) return metaMatch[1];
  // Try og:description
  const ogMatch = html.match(/<meta[^>]+property="og:description"[^>]+content="([^"]+)"/i);
  if (ogMatch) return ogMatch[1];
  return '';
}

function fetchImage(id, dest) {
  return new Promise((resolve, reject) => {
    const url = `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop`;
    const file = fs.createWriteStream(dest);
    const req = https.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 OmniMart/4.0' },
      timeout: 25000,
    }, res => {
      if (res.statusCode !== 200) {
        file.close(); try { fs.unlinkSync(dest); } catch {}
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      res.pipe(file);
      file.on('finish', () => file.close(() => {
        const size = fs.statSync(dest).size;
        if (size < 15000) { try { fs.unlinkSync(dest); } catch {}; return reject(new Error(`Too small: ${size}`)); }
        resolve(size);
      }));
    });
    req.on('error', e => { file.close(); reject(e); });
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
}

async function main() {
  const report = [];
  console.log('\nVerified image download — checking descriptions before downloading\n');

  for (const item of NEEDED) {
    console.log(`\n── ${item.file}`);
    let resolved = false;

    for (const cand of item.candidates) {
      process.stdout.write(`  Checking ID ${cand.id} ... `);
      const { status, body } = await fetchPage(cand.id);
      
      if (status !== 200) {
        console.log(`HTTP ${status} - skip`);
        await new Promise(r => setTimeout(r, 300));
        continue;
      }

      const desc = extractDescription(body);
      const descLower = desc.toLowerCase();
      const matched = cand.must.every(kw => descLower.includes(kw));

      console.log(`desc="${desc.slice(0, 80)}..." match=${matched}`);

      if (matched) {
        const dest = path.join(OUT, item.file);
        if (fs.existsSync(dest)) fs.unlinkSync(dest);
        try {
          const size = await fetchImage(cand.id, dest);
          console.log(`  ✓ Downloaded (${size}b)`);
          report.push({ file: item.file, id: cand.id, desc, size, status: 'OK' });
          resolved = true;
          break;
        } catch (e) {
          console.log(`  Download failed: ${e.message}`);
        }
      }
      await new Promise(r => setTimeout(r, 400));
    }

    if (!resolved) {
      report.push({ file: item.file, status: 'SKIPPED - no matching photo found' });
      console.log(`  → No matching photo found — will show "Image coming soon"`);
    }
  }

  console.log('\n──────────────────────────────────────────');
  console.log('SUMMARY:');
  report.forEach(r => console.log(`  ${r.status} | ${r.file}${r.desc ? ' | ' + r.desc.slice(0,60) : ''}`));
  fs.writeFileSync('scripts/verified-download-log.json', JSON.stringify(report, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
