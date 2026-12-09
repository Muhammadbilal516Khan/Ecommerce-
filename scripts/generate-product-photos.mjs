/**
 * generate-product-photos.mjs
 *
 * Generates a real, unique studio product photograph for every one of the 400
 * new-catalog products via the OpenAI Images API, saves it as an actual
 * .webp image file inside public/images/products/<dept>/, wires it into
 * data/db.json (product thumbnail + first variant image), and verifies
 * uniqueness (SHA-256) and product-name match (vision review, optional).
 *
 * REQUIREMENTS:
 *   - OPENAI_API_KEY must be set (create it at platform.openai.com, then:
 *       $env:OPENAI_API_KEY = "sk-..."   # PowerShell, or export for bash)
 *   - Optional: OPENAI_IMAGE_MODEL (default: gpt-image-1)
 *               OPENAI_IMAGE_REVIEW_MODEL (default: gpt-4.1-mini)
 *               OPENAI_IMAGE_SIZE (default: 1024x1024)
 *
 * USAGE:
 *   node scripts/generate-product-photos.mjs            # primary photo per product
 *   node scripts/generate-product-photos.mjs --limit 5  # test on 5 products first
 *   node scripts/generate-product-photos.mjs --review  # also vision-check name match
 *
 * COST/SCALE: 400 images. Re-runs are idempotent (skips products whose
 * photo file already exists), so an interrupted run can simply be restarted.
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'db.json');
const OUT_ROOT = path.join(ROOT, 'public', 'images', 'products');

const MODEL = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1';
const REVIEW_MODEL = process.env.OPENAI_IMAGE_REVIEW_MODEL || 'gpt-4.1-mini';
const SIZE = process.env.OPENAI_IMAGE_SIZE || '1024x1024';

const DEPT_DIRS = {
  'dept-beauty': 'beauty',
  'dept-baby-kids': 'baby-kids',
  'dept-sports-fitness': 'sports',
  'dept-books-stationery': 'books',
  'dept-toys-games': 'toys',
  'dept-automotive': 'automotive',
  'dept-pets': 'pets',
  'dept-jewelry': 'jewelry',
  'dept-office': 'office',
  'dept-travel': 'travel',
};
const DEPT_SHORT = {
  'dept-beauty': 'beauty',
  'dept-baby-kids': 'baby',
  'dept-sports-fitness': 'sports',
  'dept-books-stationery': 'books',
  'dept-toys-games': 'toys',
  'dept-automotive': 'automotive',
  'dept-pets': 'pets',
  'dept-jewelry': 'jewelry',
  'dept-office': 'office',
  'dept-travel': 'travel',
};

const args = process.argv.slice(2);
const limitArg = args.indexOf('--limit');
const LIMIT = limitArg >= 0 ? Number(args[limitArg + 1]) : Infinity;
const REVIEW = args.includes('--review');

function promptFor(product, variant) {
  const color = variant?.color ? ` Dominant color: ${variant.color} (${variant.colorHex || ''}).` : '';
  return [
    `Professional ecommerce studio photograph of exactly one ${product.name}.`,
    `Product type: ${product.subCategory}. Brand-style product only: ${product.name}.`,
    product.description,
    color,
    'Photorealistic commercial product photography on a clean, plain, seamless white studio background with soft professional lighting, sharp product details, natural accurate colors, centered composition, single product only.',
    'No people, no models, no hands, no text overlays, no watermarks, no collage, no multiple products, no props, no scenery.',
  ].filter(Boolean).join(' ');
}

async function openAiImage(prompt) {
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: MODEL, prompt, size: SIZE, n: 1 }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Images API ${res.status}: ${text.slice(0, 400)}`);
  }
  const json = await res.json();
  const b64 = json?.data?.[0]?.b64_json;
  if (!b64) throw new Error('Images API returned no b64_json payload');
  return Buffer.from(b64, 'base64');
}

async function toWebp(pngBuffer) {
  try {
    const sharp = (await import('sharp')).default;
    return await sharp(pngBuffer).webp({ quality: 86 }).toBuffer();
  } catch {
    return null; // caller falls back to .png
  }
}

async function reviewImage(pngBuffer, product) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: REVIEW_MODEL,
      max_tokens: 200,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: `Does this image show a single ${product.name} (${product.subCategory}) on a clean studio background, matching the product type? Answer JSON only: {"match": true/false, "reason": "..."}` },
            { type: 'image_url', image_url: { url: `data:image/png;base64,${pngBuffer.toString('base64')}` } },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Review model ${res.status}`);
  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content || '';
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return { match: null, reason: 'unparseable review' };
  try { return JSON.parse(m[0]); } catch { return { match: null, reason: 'unparseable review' }; }
}

async function main() {
  if (!process.env.OPENAI_API_KEY) {
    console.error('OPENAI_API_KEY is not set. No image can be generated.');
    console.error('Create a key at https://platform.openai.com, then set it and re-run:');
    console.error('  PowerShell:  $env:OPENAI_API_KEY = "sk-..."; node scripts/generate-product-photos.mjs --limit 3');
    process.exit(2);
  }

  const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  const targets = db.products.filter((p) => p.id.startsWith('np-')).slice(0, LIMIT);
  const hashSeen = new Set();
  // seed with existing image file hashes so a generated image colliding with any
  // existing asset is detected rather than shipped
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else hashSeen.add(crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex'));
    }
  })(path.join(ROOT, 'public', 'images'));

  let generated = 0, connected = 0, retries = 0;
  const log = [];
  for (const product of targets) {
    const dirName = DEPT_DIRS[product.departmentId];
    const idx = Number(product.id.split('-').pop());
    const base = `${DEPT_SHORT[product.departmentId]}-product-${String(idx).padStart(3, '0')}`;
    const dir = path.join(OUT_ROOT, dirName);
    fs.mkdirSync(dir, { recursive: true });

    const webpPath = path.join(dir, `${base}.webp`);
    const pngPath = path.join(dir, `${base}.png`);
    const webpUrl = `/images/products/${dirName}/${base}.webp`;
    const pngUrl = `/images/products/${dirName}/${base}.png`;
    const existing = fs.existsSync(webpPath) ? webpPath : fs.existsSync(pngPath) ? pngPath : null;

    let filePath, fileUrl, buf;
    if (existing) {
      filePath = existing; fileUrl = existing.endsWith('.webp') ? webpUrl : pngUrl;
      buf = fs.readFileSync(existing);
      console.log(`[skip] ${base} already exists`);
    } else {
      const variant = product.variants.find((v) => v.color) || product.variants[0];
      let ok = false;
      for (let attempt = 1; attempt <= 3 && !ok; attempt += 1) {
        try {
          const png = await openAiImage(promptFor(product, variant));
          if (REVIEW) {
            const verdict = await reviewImage(png, product);
            if (verdict.match === false) {
              console.warn(`[retry] ${base}: review said not a match (${verdict.reason})`);
              retries += 1;
              continue;
            }
          }
          const webp = await toWebp(png);
          if (webp) { buf = webp; filePath = webpPath; fileUrl = webpUrl; fs.writeFileSync(webpPath, webp); }
          else { buf = png; filePath = pngPath; fileUrl = pngUrl; fs.writeFileSync(pngPath, png); }
          const hash = crypto.createHash('sha256').update(buf).digest('hex');
          if (hashSeen.has(hash)) throw new Error('generated image duplicates an existing file');
          hashSeen.add(hash);
          ok = true;
        } catch (err) {
          console.error(`[error] ${base} attempt ${attempt}: ${err.message}`);
          if (attempt === 3) log.push({ product: product.id, error: err.message });
          await new Promise((r) => setTimeout(r, 2000 * attempt));
        }
      }
      if (!ok) continue;
      generated += 1;
    }

    // connect to db
    product.thumbnail = fileUrl;
    if (product.variants[0]) {
      const imgs = product.variants[0].images || [];
      product.variants[0].images = [fileUrl, ...imgs.slice(1)];
    }
    product.images = [fileUrl, ...product.images.slice(1)];
    connected += 1;
    log.push({ product: product.id, name: product.name, file: fileUrl });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  }

  fs.writeFileSync(
    path.join(ROOT, 'data', 'product-photos-generation-report.json'),
    JSON.stringify({ completedAt: new Date().toISOString(), model: MODEL, requested: targets.length, generated, connected, retries, failures: log.filter((l) => l.error) }, null, 2),
    'utf8'
  );
  console.log(`\nGenerated: ${generated} | Connected: ${connected} | Retried: ${retries}`);
  if (log.some((l) => l.error)) { console.error('Failures present — re-run to continue (idempotent).'); process.exit(1); }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
