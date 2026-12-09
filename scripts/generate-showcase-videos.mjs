import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const require = createRequire(import.meta.url);
const ffmpegPath = require('ffmpeg-static');

const DB_PATH = path.resolve('data/db.json');
const MAP_PATH = path.resolve('data/product-image-map.json');
const PUBLIC_DIR = path.resolve('public');
const VIDEOS_DIR = path.resolve('public/videos/products');
const MANIFEST_PATH = path.resolve('src/lib/product-video-manifest.json');
const TMP_DIR = path.resolve('data/.video-tmp');

fs.mkdirSync(VIDEOS_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const map = JSON.parse(fs.readFileSync(MAP_PATH, 'utf8'));

// Pick a balanced, high-impact set of featured/deal products across all departments
const byDept = new Map();
for (const p of db.products) {
  if (p.status !== 'active') continue;
  const m = map[`${p.id}::${p.slug}`] || map[p.id];
  if (!m || !m.primaryImage) continue;
  const list = byDept.get(p.departmentId) || [];
  list.push({ product: p, mapping: m });
  byDept.set(p.departmentId, list);
}

// Prioritize multi-color & discounted showcase products from each department
const targets = [];
const deptQuotas = [
  ['dept-footwear', 5],
  ['dept-electronics', 5],
  ['dept-clothing', 5],
  ['dept-home', 4],
  ['dept-beauty', 3],
  ['dept-grocery', 3],
];

for (const [deptId, quota] of deptQuotas) {
  const list = (byDept.get(deptId) || []).sort((a, b) => {
    const aImgs = (a.mapping.galleryImages || []).length;
    const bImgs = (b.mapping.galleryImages || []).length;
    const aDisc = (a.product.salePrice ?? a.product.basePrice) < a.product.basePrice ? 1 : 0;
    const bDisc = (b.product.salePrice ?? b.product.basePrice) < b.product.basePrice ? 1 : 0;
    return (bImgs - aImgs) || (bDisc - aDisc) || (b.product.popularityScore - a.product.popularityScore);
  });
  targets.push(...list.slice(0, quota));
}

async function prepareFrame(srcUrl, outPath) {
  const rel = srcUrl.startsWith('/') ? srcUrl.slice(1) : srcUrl;
  const full = path.join(PUBLIC_DIR, rel);
  if (!fs.existsSync(full)) return false;

  await sharp(full)
    .resize(480, 480, {
      fit: 'contain',
      background: { r: 250, g: 249, b: 246, alpha: 1 },
    })
    .flatten({ background: { r: 250, g: 249, b: 246 } })
    .jpeg({ quality: 90 })
    .toFile(outPath);
  return true;
}

async function buildVideoForProduct(product, mapping) {
  // Collect up to 4 distinct images (different colors / front / detail / angle)
  const rawImgs = [];
  const seen = new Set();
  const pushImg = (u) => {
    if (u && typeof u === 'string' && !seen.has(u)) {
      seen.add(u);
      rawImgs.push(u);
    }
  };

  // Pick 1 primary image per color first so multi-color products showcase their colorways!
  const colorPicked = new Set();
  for (const v of product.variants || []) {
    const vImgs = (mapping.variantImages && mapping.variantImages[v.id]) || [];
    if (v.color && !colorPicked.has(v.color) && vImgs[0]) {
      colorPicked.add(v.color);
      pushImg(vImgs[0]);
    }
  }
  // Fill remaining slots with distinct detail/angle views
  for (const img of mapping.galleryImages || []) {
    if (rawImgs.length >= 4) break;
    pushImg(img);
  }
  if (rawImgs.length === 0) pushImg(mapping.primaryImage);

  const selected = rawImgs.slice(0, 4);
  const framePaths = [];
  for (let i = 0; i < selected.length; i++) {
    const fp = path.join(TMP_DIR, `${product.id}-f${i}.jpg`);
    if (await prepareFrame(selected[i], fp)) {
      framePaths.push(fp);
    }
  }
  if (framePaths.length === 0) return null;

  const outFile = `${product.id}.mp4`;
  const outPath = path.join(VIDEOS_DIR, outFile);

  if (framePaths.length === 1) {
    // Single-image smooth studio zoom-in & gentle pan showcase (4 seconds)
    execFileSync(
      ffmpegPath,
      [
        '-y',
        '-loop', '1',
        '-i', framePaths[0],
        '-vf',
        "scale=640:640,zoompan=z='1+0.14*sin(PI*on/96)':x='iw/2-(iw/zoom/2)+18*sin(2*PI*on/96)':y='ih/2-(ih/zoom/2)':d=96:s=480x480:fps=24,format=yuv420p",
        '-t', '4',
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '26',
        '-movflags', '+faststart',
        '-an',
        outPath,
      ],
      { stdio: 'pipe' }
    );
  } else {
    // Multi-angle / multi-color smooth crossfade showcase with gentle zoom
    const inputs = [];
    const filters = [];
    const segDur = 1.6;
    const xfadeDur = 0.35;

    for (let i = 0; i < framePaths.length; i++) {
      inputs.push('-loop', '1', '-t', String(segDur), '-i', framePaths[i]);
      const dir = i % 2 === 0 ? '1+0.08*(on/38)' : '1.08-0.08*(on/38)';
      filters.push(
        `[${i}:v]scale=600:600,zoompan=z='${dir}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=39:s=480x480:fps=24,setpts=PTS-STARTPTS,format=yuv420p[v${i}]`
      );
    }

    let prev = 'v0';
    for (let i = 1; i < framePaths.length; i++) {
      const offset = Number((i * (segDur - xfadeDur)).toFixed(2));
      const nextOut = i === framePaths.length - 1 ? 'vout' : `xf${i}`;
      filters.push(
        `[${prev}][v${i}]xfade=transition=smoothleft:duration=${xfadeDur}:offset=${offset}[${nextOut}]`
      );
      prev = nextOut;
    }

    execFileSync(
      ffmpegPath,
      [
        '-y',
        ...inputs,
        '-filter_complex',
        filters.join(';'),
        '-map', `[${prev}]`,
        '-c:v', 'libx264',
        '-preset', 'fast',
        '-crf', '26',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        '-an',
        outPath,
      ],
      { stdio: 'pipe' }
    );
  }

  const stat = fs.statSync(outPath);
  return {
    productId: product.id,
    videoUrl: `/videos/products/${outFile}`,
    bytes: stat.size,
    frames: framePaths.length,
  };
}

async function main() {
  const manifest = {};
  let totalBytes = 0;

  for (const { product, mapping } of targets) {
    try {
      const res = await buildVideoForProduct(product, mapping);
      if (res) {
        manifest[product.id] = {
          videoUrl: res.videoUrl,
          frames: res.frames,
        };
        totalBytes += res.bytes;
        console.log(`✓ ${product.id.padEnd(28)} ${(res.bytes / 1024).toFixed(1)} KB (${res.frames} views)`);
      }
    } catch (err) {
      console.error(`✗ ${product.id}:`, err.message);
    }
  }

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
  console.log(`\nGenerated ${Object.keys(manifest).length} videos (${(totalBytes / 1024).toFixed(1)} KB total).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
