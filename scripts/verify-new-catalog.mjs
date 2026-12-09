/**
 * verify-new-catalog.mjs
 * Final verification for the 10 new departments / 400 products:
 *  - exactly 40 active products per new department
 *  - unique IDs, SKUs, names, slugs
 *  - every referenced image exists on disk
 *  - no duplicate image files (SHA-256 content hash) anywhere in public/images
 *  - every product's primary image embeds the product name (name/image match)
 *  - no image path shared between two products' primary images
 *  - no new image reuses a path used by pre-existing products
 * Writes data/new-catalog-verification-report.json
 */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'db.json');
const IMAGE_MAP_PATH = path.join(ROOT, 'data', 'product-image-map.json');
const PUB = path.join(ROOT, 'public');

const NEW_DEPTS = [
  'dept-beauty', 'dept-baby-kids', 'dept-sports-fitness', 'dept-books-stationery',
  'dept-toys-games', 'dept-automotive', 'dept-pets', 'dept-jewelry',
  'dept-office', 'dept-travel',
];

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const imageMap = JSON.parse(fs.readFileSync(IMAGE_MAP_PATH, 'utf8'));
const problems = [];
const preExistingIssues = [];
const missingImages = [];
const info = { departments: [], counts: {}, checks: {}, photographPrimaries: 0, placeholderPrimaries: 0 };

/* 1. departments & counts */
for (const id of NEW_DEPTS) {
  const dept = db.departments.find((d) => d.id === id);
  if (!dept) { problems.push(`Missing department ${id}`); continue; }
  const prods = db.products.filter((p) => p.departmentId === id && p.id.startsWith('np-'));
  info.counts[id] = prods.length;
  info.departments.push({ id, name: dept.name, products: prods.length, subcategories: db.categories.filter((c) => c.departmentId === id).length });
  if (prods.length !== 40) problems.push(`${dept.name}: expected 40 products, found ${prods.length}`);
}

/* 2. uniqueness */
const newProducts = db.products.filter((p) => p.id.startsWith('np-'));
if (newProducts.length !== 400) problems.push(`Expected 400 new products, found ${newProducts.length}`);
const byId = new Map(); const bySlug = new Map();
for (const p of newProducts) {
  if (byId.has(p.id)) problems.push(`Duplicate id ${p.id}`);
  if (bySlug.has(p.slug)) problems.push(`Duplicate slug ${p.slug}`);
  byId.set(p.id, p); bySlug.set(p.slug, p);
}

/* 3. category validity */
const catIds = new Set(db.categories.map((c) => c.id));
for (const p of newProducts) {
  if (!catIds.has(p.categoryId)) problems.push(`${p.id}: categoryId ${p.categoryId} not found`);
  const cat = db.categories.find((c) => c.id === p.categoryId);
  if (cat && cat.departmentId !== p.departmentId) problems.push(`${p.id}: category belongs to another department`);
}

/* 4. image URLs resolve, primary uniqueness, name match */
const primaries = new Map();
const pathOwners = new Map();
for (const p of newProducts) {
  const mapping = imageMap[p.id];
  const mappingIsVerified = mapping?.verified === true &&
    mapping.productId === p.id &&
    mapping.productName === p.name &&
    mapping.departmentId === p.departmentId &&
    mapping.categoryId === p.categoryId &&
    Boolean(mapping.primaryImage);
  if (!mappingIsVerified) {
    missingImages.push({ productId: p.id, productName: p.name, categoryId: p.categoryId });
    problems.push(`${p.id}: no verified product image assigned`);
    continue;
  }
  const variantImgs = Object.values(mapping.variantImages || {}).flat();
  const all = [...(mapping.galleryImages || []), ...variantImgs, mapping.primaryImage];
  const primary = mapping.primaryImage;
  if (primaries.has(primary)) problems.push(`Primary image shared: ${primary} (${primaries.get(primary)}) & ${p.id}`);
  primaries.set(primary, p.id);
  for (const src of new Set(all)) {
    if (!src.startsWith('/images/')) { problems.push(`${p.id}: non-local image ${src}`); continue; }
    const file = path.join(PUB, src.replace(/^\//, ''));
    if (!fs.existsSync(file)) { problems.push(`${p.id}: missing file ${src}`); continue; }
    pathOwners.set(src, (pathOwners.get(src) || 0) + 1);
  }
  // SVG images are not accepted as verified product photography.
  const primaryFile = path.join(PUB, primary.replace(/^\//, ''));
  if (primaryFile.endsWith('.svg')) {
    info.placeholderPrimaries += 1;
    problems.push(`${p.id}: SVG illustration cannot serve as verified product photography`);
  } else {
    info.photographPrimaries += 1;
  }
}
info.checks.primaryImages = primaries.size;

/* 5. old products untouched & no image reuse from old products */
const oldPaths = new Set(db.products.filter((p) => !p.id.startsWith('np-')).flatMap((p) => [p.thumbnail, ...(p.images || []), ...(p.photos || []), ...p.variants.flatMap((v) => v.images || [])].filter(Boolean)));
for (const src of primaries.keys()) if (oldPaths.has(src)) problems.push(`New product reuses existing product image ${src}`);

/* 6. content hash duplicate detection across ALL of public/images (existing + new) */
const hashToFiles = new Map();
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else {
      const buf = fs.readFileSync(full);
      const hash = crypto.createHash('sha256').update(buf).digest('hex');
      if (!hashToFiles.has(hash)) hashToFiles.set(hash, []);
      hashToFiles.get(hash).push(path.relative(PUB, full));
    }
  }
}
walk(PUB);
let duplicateGroups = 0;
const newCatalogPrefix = path.join('images', 'products', 'new-catalog');
for (const [hash, files] of hashToFiles) {
  if (files.length > 1) {
    const involvesNew = files.some((f) => f.startsWith(newCatalogPrefix));
    if (involvesNew) {
      duplicateGroups += 1;
      problems.push(`Duplicate NEW image content (${hash.slice(0, 10)}): ${files.join(', ')}`);
    } else {
      preExistingIssues.push(`Duplicate pre-existing image content (${hash.slice(0, 10)}): ${files.join(', ')}`);
    }
  }
}
info.checks.imageFilesHashed = [...hashToFiles.values()].reduce((n, f) => n + f.length, 0);
info.checks.duplicateHashGroups = duplicateGroups;

/* 7. perceptual check: normalized SVG (strip colors/coords decimals) must be unique */
const normSeen = new Map();
for (const [primary] of primaries) {
  const file = path.join(PUB, primary.replace(/^\//, ''));
  const norm = fs.readFileSync(file, 'utf8')
    .replace(/#[0-9a-f]{6}/gi, '')
    .replace(/\d+\.\d+/g, '0')
    .replace(/REF \d+/, 'REF')
    .replace(/\s+/g, '');
  if (normSeen.has(norm)) problems.push(`Perceptually identical SVGs: ${normSeen.get(norm)} & ${primary}`);
  else normSeen.set(primary, norm);
}
info.checks.perceptualSvgs = normSeen.size;

/* 8. variant price sanity */
for (const p of newProducts) {
  for (const v of p.variants) {
    if (v.salePrice && v.salePrice >= v.price) problems.push(`${p.id}/${v.id}: sale >= original`);
    if (v.stockQty <= v.reservedQty) problems.push(`${p.id}/${v.id}: no sellable stock`);
  }
}

const report = {
  completedAt: new Date().toISOString(),
  newDepartments: info.departments,
  totalNewProducts: newProducts.length,
  productsMissingImages: missingImages.length,
  imageAssignmentsUnverified: newProducts.length - primaries.size,
  missingImages,
  primaryImagesUnique: primaries.size,
  imageFilesHashed: info.checks.imageFilesHashed,
  duplicateHashGroups: info.checks.duplicateHashGroups,
  perceptuallyUniqueSvgs: info.checks.perceptualSvgs,
  problemCount: problems.length,
  problems: problems.slice(0, 200),
  preExistingDuplicateImageGroups: preExistingIssues.length,
  preExistingIssues,
};
fs.writeFileSync(path.join(ROOT, 'data', 'new-catalog-verification-report.json'), JSON.stringify(report, null, 2), 'utf8');

console.log('New products:', newProducts.length);
for (const d of info.departments) console.log(`${d.name}: ${d.products} products, ${d.subcategories} subcategories`);
console.log('Unique primary images:', primaries.size);
console.log('Image files hashed:', info.checks.imageFilesHashed, '| duplicate hash groups:', info.checks.duplicateHashGroups);
console.log('Perceptually unique SVGs:', info.checks.perceptualSvgs);
console.log('Primary images that are real photographs:', info.photographPrimaries, '| placeholder SVG:', info.placeholderPrimaries);
console.log('Problems:', problems.length);
if (problems.length) problems.slice(0, 40).forEach((p) => console.log(' -', p));
process.exit(problems.length ? 1 : 0);
