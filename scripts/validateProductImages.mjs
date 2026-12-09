import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const publicRoot = path.join(root, 'public');
const databasePath = path.join(root, 'data', 'db.json');
const mappingPath = path.join(root, 'data', 'product-image-map.json');
const reportPath = path.join(root, 'data', 'product-image-validation-report.json');
const PERCEPTUAL_DISTANCE_LIMIT = 5;

function imageList(value) {
  const values = Array.isArray(value) ? value : [value];
  return values.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim());
}

function firstImage(...values) {
  for (const value of values) {
    const image = imageList(value)[0];
    if (image) return image;
  }
  return '';
}

function primaryImage(product, mapping) {
  if (
    mapping?.verified !== true
    || mapping.productId !== product.id
    || mapping.productName !== product.name
    || mapping.departmentId !== product.departmentId
    || mapping.categoryId !== product.categoryId
  ) return '';
  return firstImage(mapping.primaryImage);
}

function localFilePath(source) {
  if (!source.startsWith('/images/')) return null;
  const filePath = path.resolve(publicRoot, source.slice(1));
  if (!filePath.startsWith(`${publicRoot}${path.sep}`)) return null;
  return filePath;
}

function decodeXml(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'");
}

function svgLabelMatches(contents, productName) {
  const match = contents.match(/aria-label="([^"]+)"/i);
  return Boolean(match && decodeXml(match[1]) === productName);
}

async function fileDigest(filePath) {
  const bytes = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

async function perceptualHash(filePath) {
  const pixels = await sharp(filePath)
    .rotate()
    .flatten({ background: '#ffffff' })
    .resize(32, 32, { fit: 'contain', background: '#ffffff' })
    .greyscale()
    .raw()
    .toBuffer();
  const cosine = Array.from({ length: 8 }, (_, frequency) =>
    Array.from({ length: 32 }, (_, position) =>
      Math.cos(((2 * position + 1) * frequency * Math.PI) / 64)
    )
  );
  const horizontal = new Float64Array(32 * 8);

  for (let y = 0; y < 32; y += 1) {
    for (let u = 0; u < 8; u += 1) {
      let sum = 0;
      for (let x = 0; x < 32; x += 1) sum += pixels[y * 32 + x] * cosine[u][x];
      horizontal[y * 8 + u] = sum;
    }
  }

  const coefficients = [];
  for (let u = 0; u < 8; u += 1) {
    for (let v = 0; v < 8; v += 1) {
      if (u === 0 && v === 0) continue;
      let sum = 0;
      for (let y = 0; y < 32; y += 1) sum += horizontal[y * 8 + u] * cosine[v][y];
      coefficients.push(sum);
    }
  }

  const sorted = [...coefficients].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  return coefficients.map((coefficient) => coefficient > median ? '1' : '0').join('');
}

function hammingDistance(first, second) {
  let distance = 0;
  for (let index = 0; index < first.length; index += 1) {
    if (first[index] !== second[index]) distance += 1;
  }
  return distance;
}

function crossProductGroups(records, key) {
  const groups = new Map();
  for (const record of records) {
    const value = record[key];
    if (!value) continue;
    const owners = groups.get(value) || new Map();
    owners.set(record.productId, record.productName);
    groups.set(value, owners);
  }
  return [...groups.entries()]
    .filter(([, owners]) => owners.size > 1)
    .map(([value, owners]) => ({ value, products: [...owners.entries()].map(([productId, productName]) => ({ productId, productName })) }));
}

const [databaseText, mappingText] = await Promise.all([
  fs.readFile(databasePath, 'utf8'),
  fs.readFile(mappingPath, 'utf8'),
]);
const database = JSON.parse(databaseText);
const mapping = JSON.parse(mappingText);
const categories = new Map(database.categories.map((category) => [category.id, category]));
const productIds = new Set();
const problems = [];
const assetRecords = [];
const digestByPath = new Map();
const primaryRows = [];
let ignoredUnverifiedDatabaseImageRefs = 0;

for (const product of database.products) {
  if (productIds.has(product.id)) problems.push(`Duplicate product ID: ${product.id}`);
  productIds.add(product.id);

  const category = categories.get(product.categoryId);
  if (!category || category.departmentId !== product.departmentId) {
    problems.push(`${product.id}: product category does not belong to its department`);
  }

  const productMapping = mapping[product.id];
  if (!productMapping) problems.push(`${product.id}: no product-ID image mapping`);
  if (productMapping && (
    productMapping.productName !== product.name
    || productMapping.departmentId !== product.departmentId
    || productMapping.categoryId !== product.categoryId
  )) {
    problems.push(`${product.id}: image mapping metadata does not match product metadata`);
  }

  const source = primaryImage(product, productMapping);
  if (!source) {
    ignoredUnverifiedDatabaseImageRefs += [
      ...imageList(product.thumbnail),
      ...imageList(product.images),
      ...imageList(product.photos),
      ...(product.variants || []).flatMap((variant) => [
        ...imageList(variant.thumbnail),
        ...imageList(variant.images),
      ]),
    ].length;
  }
  const primary = {
    productId: product.id,
    productName: product.name,
    department: database.departments.find((item) => item.id === product.departmentId)?.name || product.departmentId,
    category: category?.name || product.categoryId,
    imagePath: source,
    sha256: null,
    pHash: null,
    duplicateStatus: source ? 'unique_pending_content_check' : 'missing_primary_image',
    matchingStatus: source ? 'manual_visual_review_required' : 'missing_correct_image',
    visualReviewStatus: source ? 'not_performed' : 'not_applicable_missing_image',
    assetExists: false,
  };

  if (!source) {
    problems.push(`${product.id}: no primary image`);
  } else {
    if (productMapping?.primaryImage !== source) {
      problems.push(`${product.id}: product-ID mapping primary differs from storefront primary`);
      primary.matchingStatus = 'mapping_mismatch';
    }

    const filePath = localFilePath(source);
    if (!filePath) {
      primary.matchingStatus = 'external_or_invalid_path_manual_review';
      problems.push(`${product.id}: primary image is not a local /images asset`);
    } else {
      try {
        const bytes = await fs.readFile(filePath);
        primary.assetExists = bytes.length > 0;
        if (!primary.assetExists) throw new Error('empty file');
        primary.sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
        primary.pHash = await perceptualHash(filePath);
        digestByPath.set(source, primary.sha256);

        if (path.extname(filePath).toLowerCase() === '.svg') {
          const labelMatches = svgLabelMatches(bytes.toString('utf8'), product.name);
          primary.matchingStatus = labelMatches
            ? 'product_name_metadata_matches_visual_unverified'
            : 'svg_product_name_metadata_mismatch';
          if (!labelMatches) problems.push(`${product.id}: SVG aria-label does not match product name`);
        }
      } catch (error) {
        primary.matchingStatus = 'missing_or_unreadable_asset';
        problems.push(`${product.id}: image cannot be read (${error instanceof Error ? error.message : String(error)})`);
      }
    }
  }

  primaryRows.push(primary);

  const variantIds = new Set((product.variants || []).map((variant) => variant.id));
  for (const variant of product.variants || []) {
    if (variant.productId !== product.id) problems.push(`${product.id}/${variant.id}: variant belongs to another product ID`);
    if (productMapping?.variantImages && !productMapping.variantImages[variant.id]) {
      problems.push(`${product.id}/${variant.id}: image mapping has no variant entry`);
    }
  }
  for (const variantId of Object.keys(productMapping?.variantImages || {})) {
    if (!variantIds.has(variantId)) problems.push(`${product.id}: image mapping contains unknown variant ${variantId}`);
  }

  const sources = source ? [
    ...imageList(productMapping?.primaryImage),
    ...imageList(productMapping?.galleryImages),
    ...Object.values(productMapping?.variantImages || {}).flatMap(imageList),
  ] : [];

  for (const asset of new Set(sources)) {
    const record = { productId: product.id, productName: product.name, imagePath: asset, sha256: null };
    const filePath = localFilePath(asset);
    if (!filePath) {
      problems.push(`${product.id}: unsupported or invalid image path ${asset}`);
    } else {
      try {
        const digest = digestByPath.get(asset) || await fileDigest(filePath);
        record.sha256 = digest;
        digestByPath.set(asset, digest);
      } catch {
        problems.push(`${product.id}: referenced image is missing or unreadable: ${asset}`);
      }
    }
    assetRecords.push(record);
  }
}

for (const productId of Object.keys(mapping)) {
  if (!productIds.has(productId)) problems.push(`Image mapping references unknown product ID: ${productId}`);
}

const sharedPaths = crossProductGroups(assetRecords, 'imagePath');
const sharedHashes = crossProductGroups(assetRecords, 'sha256');
const perceptualDuplicatePairs = [];
const validPrimaryRows = primaryRows.filter((row) => row.pHash);
for (let firstIndex = 0; firstIndex < validPrimaryRows.length; firstIndex += 1) {
  for (let secondIndex = firstIndex + 1; secondIndex < validPrimaryRows.length; secondIndex += 1) {
    const first = validPrimaryRows[firstIndex];
    const second = validPrimaryRows[secondIndex];
    const distance = hammingDistance(first.pHash, second.pHash);
    if (distance <= PERCEPTUAL_DISTANCE_LIMIT) {
      perceptualDuplicatePairs.push({
        distance,
        first: { productId: first.productId, productName: first.productName, imagePath: first.imagePath },
        second: { productId: second.productId, productName: second.productName, imagePath: second.imagePath },
      });
      first.duplicateStatus = 'perceptual_duplicate_candidate';
      second.duplicateStatus = 'perceptual_duplicate_candidate';
      first.matchingStatus = 'visual_duplicate_manual_review_required';
      second.matchingStatus = 'visual_duplicate_manual_review_required';
    }
  }
}

for (const group of sharedPaths) {
  for (const row of primaryRows) {
    if (group.products.some((product) => product.productId === row.productId && row.imagePath === group.value)) {
      row.duplicateStatus = 'shared_path_across_products';
    }
  }
}
for (const group of sharedHashes) {
  for (const row of primaryRows) {
    if (group.products.some((product) => product.productId === row.productId && row.sha256 === group.value)) {
      row.duplicateStatus = 'shared_sha256_across_products';
    }
  }
}

const report = {
  generatedAt: new Date().toISOString(),
  totalProducts: database.products.length,
  activeProducts: database.products.filter((product) => product.status === 'active').length,
  primaryImagesFound: primaryRows.filter((row) => row.imagePath).length,
  primaryFilesReadable: primaryRows.filter((row) => row.assetExists).length,
  ignoredUnverifiedDatabaseImageRefs,
  missingPrimaryImages: primaryRows.filter((row) => !row.imagePath).map((row) => ({
    productId: row.productId,
    productName: row.productName,
    category: row.category,
  })),
  primaryPathsUnique: primaryRows.length - new Set(primaryRows.map((row) => row.imagePath).filter(Boolean)).size === 0,
  sha256HashesUniqueAcrossProducts: sharedHashes.length === 0,
  perceptualDuplicatesChecked: validPrimaryRows.length,
  perceptualDuplicateDistanceLimit: PERCEPTUAL_DISTANCE_LIMIT,
  perceptualDuplicateCandidates: perceptualDuplicatePairs.length,
  crossProductSharedPaths: sharedPaths,
  crossProductSharedSha256: sharedHashes,
  perceptualDuplicatePairs,
  manualVisualReviewRequired: primaryRows.filter((row) => row.imagePath && row.visualReviewStatus === 'not_performed').length,
  problemCount: problems.length,
  problems,
  products: primaryRows,
};

await fs.writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`Products checked: ${report.totalProducts} (${report.activeProducts} active)`);
console.log(`Primary images readable: ${report.primaryFilesReadable}/${report.totalProducts}`);
console.log(`Products missing a correct primary image: ${report.missingPrimaryImages.length}`);
console.log(`Cross-product shared paths: ${sharedPaths.length}`);
console.log(`Cross-product shared SHA-256 groups: ${sharedHashes.length}`);
console.log(`Perceptual duplicate candidates: ${perceptualDuplicatePairs.length}`);
console.log(`Visual matches not independently verified: ${report.manualVisualReviewRequired}`);
console.log(`Structural validation problems: ${problems.length}`);
console.log(`Report: ${path.relative(root, reportPath)}`);
if (perceptualDuplicatePairs.length) {
  for (const pair of perceptualDuplicatePairs) {
    console.log(`pHash distance ${pair.distance}: ${pair.first.productId} / ${pair.second.productId}`);
  }
}
if (problems.length) process.exitCode = 1;