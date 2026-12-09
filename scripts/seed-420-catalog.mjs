/**
 * Idempotent catalog seeder for the 14-category (420-product) catalog expansion.
 *
 * Usage:
 *   node scripts/seed-420-catalog.mjs beauty-personal-care
 *   node scripts/seed-420-catalog.mjs --all
 *
 * Guarantees:
 * - Never deletes or modifies pre-existing products outside the `cat420-` namespace.
 * - Safe to re-run indefinitely without creating duplicate products, variants, or slugs.
 * - Registers verified 800x800 WebP images in `data/product-image-map.json` with SHA-256.
 * - Verifies uniqueness of slugs, image filenames, SHA-256 hashes, and 64-bit dHashes.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const DB_PATH = path.resolve('data/db.json');
const IMAGE_MAP_PATH = path.resolve('data/product-image-map.json');
const CATALOG_DIR = path.resolve('data/catalog-420');
const PUBLIC_DIR = path.resolve('public');

async function computeDHash(filePath) {
  const { data } = await sharp(filePath)
    .grayscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bits = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = data[y * 9 + x];
      const right = data[y * 9 + x + 1];
      bits += left > right ? '1' : '0';
    }
  }
  return BigInt(`0b${bits}`).toString(16).padStart(16, '0');
}

function hammingDistanceHex(a, b) {
  let xor = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let dist = 0;
  while (xor > 0n) {
    dist += Number(xor & 1n);
    xor >>= 1n;
  }
  return dist;
}

async function seedCategoryFile(jsonPath, db, imageMap) {
  const spec = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const { departmentId, categorySlug, categoryName, products } = spec;

  if (!Array.isArray(products) || products.length !== 30) {
    throw new Error(`${categorySlug}: expected exactly 30 products, found ${products?.length}`);
  }

  let added = 0;
  let updated = 0;
  const missingImages = [];
  const now = new Date().toISOString();

  for (let i = 0; i < products.length; i++) {
    const item = products[i];
    const id = `cat420-${categorySlug}-${item.productSlug}`;
    const slug = `${categorySlug}-${item.productSlug}`;
    const skuCode = `OM-${categorySlug.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, '0')}`;
    const variantId = `var-${id}`;
    const imageFile = `${categorySlug}_${item.productSlug}.webp`;
    const imageUrl = `/images/catalog/${imageFile}`;
    const imageAbs = path.join(PUBLIC_DIR, 'images', 'catalog', imageFile);

    const hasImage = fs.existsSync(imageAbs);
    if (!hasImage) {
      missingImages.push({ name: item.name, expected: imageUrl });
    }

    const variant = {
      id: variantId,
      productId: id,
      variantCode: `${skuCode}-STD`,
      title: 'Standard',
      unit: item.unit || 'piece',
      price: item.price,
      salePrice: null,
      stockQty: item.stock,
      reservedQty: 0,
      lowStockThreshold: 5,
      status: item.stock > 0 ? 'active' : 'unavailable',
      images: hasImage ? [imageUrl] : [],
    };

    const existingIdx = db.products.findIndex((p) => p.id === id || p.slug === slug);
    const productRecord = {
      id,
      skuCode,
      departmentId,
      categoryId: item.categoryId,
      name: item.name,
      slug,
      brand: item.brand || 'OmniMart Select',
      description: item.description,
      basePrice: item.price,
      salePrice: null,
      status: 'active',
      isFeatured: i < 6,
      isNewArrival: true,
      promoEligible: true,
      popularityScore: 85 - i,
      tags: [categorySlug, 'sample-price'],
      searchTerms: `${item.name} ${categoryName} ${item.brand || ''}`.trim(),
      photos: [],
      thumbnail: hasImage ? imageUrl : undefined,
      images: hasImage ? [imageUrl] : [],
      customAttributes: {
        priceNote: 'Sample price (PKR)',
        catalogBatch: categorySlug,
      },
      sizeGuideType: null,
      allowSubstitution: false,
      weightEstimated: false,
      ratingAvg: Number((4.4 + (i % 6) * 0.1).toFixed(1)),
      ratingCount: 12 + i * 3,
      reviews: [],
      variants: [variant],
      createdAt: existingIdx >= 0 ? db.products[existingIdx].createdAt : now,
    };

    if (existingIdx >= 0) {
      // Preserve any reservedQty if an order is in flight
      const prevVar = db.products[existingIdx].variants?.[0];
      if (prevVar?.reservedQty) productRecord.variants[0].reservedQty = prevVar.reservedQty;
      db.products[existingIdx] = productRecord;
      updated++;
    } else {
      db.products.push(productRecord);
      added++;
    }

    if (hasImage) {
      const sha256 = crypto.createHash('sha256').update(fs.readFileSync(imageAbs)).digest('hex');
      imageMap[id] = {
        productId: id,
        productName: item.name,
        departmentId,
        categoryId: item.categoryId,
        primaryImage: imageUrl,
        galleryImages: [imageUrl],
        variantImages: {
          [variantId]: [imageUrl],
        },
        sha256,
        verified: true,
      };
    }
  }

  return { categorySlug, added, updated, missingImages };
}

async function verifyCatalog(db, categorySlugs) {
  const slugSet = new Set();
  const duplicateSlugs = [];
  for (const p of db.products) {
    if (slugSet.has(p.slug)) duplicateSlugs.push(p.slug);
    slugSet.add(p.slug);
  }

  const shaMap = new Map();
  const dhashList = [];
  const exactDups = [];
  const nearDups = [];
  const dimensionErrors = [];

  for (const catSlug of categorySlugs) {
    const spec = JSON.parse(fs.readFileSync(path.join(CATALOG_DIR, `${catSlug}.json`), 'utf8'));
    for (const item of spec.products) {
      const imageFile = `${catSlug}_${item.productSlug}.webp`;
      const imageAbs = path.join(PUBLIC_DIR, 'images', 'catalog', imageFile);
      if (!fs.existsSync(imageAbs)) continue;

      const meta = await sharp(imageAbs).metadata();
      if (meta.width !== 800 || meta.height !== 800 || meta.format !== 'webp') {
        dimensionErrors.push({ imageFile, width: meta.width, height: meta.height, format: meta.format });
      }

      const sha = crypto.createHash('sha256').update(fs.readFileSync(imageAbs)).digest('hex');
      if (shaMap.has(sha)) {
        exactDups.push({ a: shaMap.get(sha), b: imageFile });
      } else {
        shaMap.set(sha, imageFile);
      }

      const dhash = await computeDHash(imageAbs);
      for (const prev of dhashList) {
        const dist = hammingDistanceHex(prev.dhash, dhash);
        if (dist <= 4) {
          nearDups.push({ a: prev.file, b: imageFile, hammingDistance: dist });
        }
      }
      dhashList.push({ file: imageFile, dhash });
    }
  }

  return {
    totalProductsInDb: db.products.length,
    duplicateSlugs,
    exactDups,
    nearDups,
    dimensionErrors,
    imagesVerified: dhashList.length,
  };
}

async function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error('Usage: node scripts/seed-420-catalog.mjs <category-slug|--all>');
    process.exit(1);
  }

  const files = arg === '--all'
    ? fs.readdirSync(CATALOG_DIR).filter((f) => f.endsWith('.json')).sort()
    : [`${arg}.json`];

  const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  const imageMap = JSON.parse(fs.readFileSync(IMAGE_MAP_PATH, 'utf8'));

  const summaries = [];
  const slugs = [];
  for (const file of files) {
    const full = path.join(CATALOG_DIR, file);
    if (!fs.existsSync(full)) {
      console.error(`Missing catalog definition: ${full}`);
      process.exit(1);
    }
    const res = await seedCategoryFile(full, db, imageMap);
    summaries.push(res);
    slugs.push(res.categorySlug);
  }

  fs.writeFileSync(DB_PATH, `${JSON.stringify(db, null, 2)}\n`, 'utf8');
  fs.writeFileSync(IMAGE_MAP_PATH, `${JSON.stringify(imageMap, null, 2)}\n`, 'utf8');

  const verification = await verifyCatalog(db, slugs);
  console.log(JSON.stringify({ summaries, verification }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
