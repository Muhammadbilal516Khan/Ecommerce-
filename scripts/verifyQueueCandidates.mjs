// Verify the 42 queued primary-image candidates for clothing products.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import https from 'https';

const root = process.cwd();
const queue = JSON.parse(fs.readFileSync('data/clothing-image-review-queue.json', 'utf-8'));
const db = JSON.parse(fs.readFileSync('data/db.json', 'utf-8'));

function download(url, depth = 0) {
  return new Promise((resolve, reject) => {
    if (depth > 3) return reject(new Error('too many redirects'));
    const req = https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, timeout: 25000 }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return download(res.headers.location, depth + 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

// collect all currently-assigned image references for uniqueness checks
const assignedRemote = new Set();
const assignedLocal = new Set();
for (const p of db.products) {
  (p.photos || []).forEach((ph) => (ph.startsWith('http') ? assignedRemote : assignedLocal).add(ph));
  (p.variants || []).forEach((v) => (v.images || []).forEach((im) => (im.startsWith('http') ? assignedRemote : assignedLocal).add(im)));
}

// map of local file -> md5 (assigned ones)
const localHashes = new Map();
for (const ref of assignedLocal) {
  const f = path.join(root, 'public', ref);
  if (fs.existsSync(f)) localHashes.set(crypto.createHash('md5').update(fs.readFileSync(f)).digest('hex'), ref);
}

const out = [];
const outDir = path.join(root, 'public', 'images', 'candidates');
fs.mkdirSync(outDir, { recursive: true });

for (let i = 0; i < queue.length; i++) {
  const entry = queue[i];
  const { productId, image } = entry;
  const tag = productId + '-' + i;
  try {
    let buf;
    let isLocal = false;
    if (image.startsWith('http')) {
      buf = await download(image.split('?')[0] + '?auto=format&fit=crop&w=800&q=80');
    } else {
      const f = path.join(root, 'public', image.replace(/^\/+/, ''));
      if (!fs.existsSync(f)) { out.push({ index: i, productId, productName: entry.productName, image, status: 'local-missing' }); continue; }
      buf = fs.readFileSync(f); isLocal = true;
    }
    const hash = crypto.createHash('md5').update(buf).digest('hex');
    const status = isLocal ? 'local' : 'remote-ok';
    // collision with already-assigned local file?
    let collides = localHashes.has(hash);
    const file = path.join(outDir, `cand-${i}.jpg`);
    fs.writeFileSync(file, buf);
    out.push({ index: i, productId, productName: entry.productName, image, status, hash, file: `cand-${i}.jpg`, collides: collides ? localHashes.get(hash) : null });
    fs.writeFileSync('data/candidate-verify.json', JSON.stringify(out, null, 2));
    console.log(i, productId, status, collides ? 'COLLIDES ' + collides : 'ok');
  } catch (e) {
    out.push({ index: i, productId, productName: entry.productName, image, status: 'error: ' + e.message });
    fs.writeFileSync('data/candidate-verify.json', JSON.stringify(out, null, 2));
    console.log(i, productId, 'ERROR', e.message);
  }
}
fs.writeFileSync('data/candidate-verify.json', JSON.stringify(out, null, 2));
console.log(out.map((o) => [o.productId, o.status, o.collides || ''].join(' | ')).join('\n'));
