import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const publicRoot = path.join(root, 'public');
const database = JSON.parse(fs.readFileSync(path.join(root, 'data', 'db.json'), 'utf8'));
const departments = new Map(database.departments.map((item) => [item.id, item.name]));
const categories = new Map(database.categories.map((item) => [item.id, item.name]));
const rasterPattern = /\.(?:jpe?g|png|webp)(?:[?#].*)?$/i;

function imageList(value) {
  const values = Array.isArray(value) ? value : [value];
  return values.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim());
}

function localFilePath(source) {
  if (!source.startsWith('/images/')) return null;
  const filePath = path.resolve(publicRoot, source.slice(1));
  return filePath.startsWith(`${publicRoot}${path.sep}`) ? filePath : null;
}

function primaryImage(product) {
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const variant = variants.find((item) => item.status === 'active' && item.stockQty - item.reservedQty > 0)
    || variants[0];
  const variantImages = imageList(variant?.images);
  const variantThumbnail = imageList(variant?.thumbnail);
  if (product.departmentId === 'dept-clothing') {
    return variantImages[0]
      || variantThumbnail[0]
      || imageList(product.thumbnail)[0]
      || imageList(product.images)[0]
      || imageList(product.photos)[0]
      || '';
  }
  return imageList(product.thumbnail)[0]
    || variantImages[0]
    || imageList(product.images)[0]
    || imageList(product.photos)[0]
    || variantThumbnail[0]
    || '';
}

function classify(source) {
  if (!source) return { status: 'no_image_assigned', localFileExists: false };
  if (/\.svg(?:[?#].*)?$/i.test(source) || /^data:image\/svg\+xml/i.test(source)) {
    return { status: 'vector_disallowed', localFileExists: Boolean(localFilePath(source) && fs.existsSync(localFilePath(source))) };
  }
  if (!rasterPattern.test(source)) return { status: 'unsupported_source', localFileExists: false };
  const filePath = localFilePath(source);
  return {
    status: filePath && fs.existsSync(filePath) ? 'raster_local_unreviewed' : 'raster_missing_or_external',
    localFileExists: Boolean(filePath && fs.existsSync(filePath)),
  };
}

const activeProducts = database.products.filter((product) => product?.status === 'active');
const products = activeProducts.map((product) => {
  const primaryImagePath = primaryImage(product);
  const classification = classify(primaryImagePath);
  return {
    productId: product.id,
    name: product.name,
    departmentId: product.departmentId,
    department: departments.get(product.departmentId) || product.departmentId,
    categoryId: product.categoryId,
    category: categories.get(product.categoryId) || product.categoryId,
    primaryImagePath: primaryImagePath || null,
    ...classification,
  };
});

const needsPhotography = products.filter((product) => product.status !== 'raster_local_unreviewed');
const report = {
  generatedAt: new Date().toISOString(),
  catalogProductsChecked: activeProducts.length,
  productsNeedingPhotographicAssets: needsPhotography.length,
  productsWithLocalRasterAssetsNotVisuallyReviewed: products.length - needsPhotography.length,
  statusCounts: Object.fromEntries(
    [...new Set(products.map((product) => product.status))].map((status) => [
      status,
      products.filter((product) => product.status === status).length,
    ])
  ),
  note: 'Local raster assets are not visually verified as product-matched photography. SVG product images are excluded by storefront image selection.',
  productsNeedingPhotography: needsPhotography,
};

const outputPath = path.join(root, 'data', 'product-photography-audit-report.json');
fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

console.log(`Catalog products checked: ${report.catalogProductsChecked}`);
console.log(`Products requiring photo assets or source review: ${report.productsNeedingPhotographicAssets}`);
console.log(`Local raster images not visually reviewed: ${report.productsWithLocalRasterAssetsNotVisuallyReviewed}`);
console.log(`Status counts: ${JSON.stringify(report.statusCounts)}`);
console.log(`Report: ${path.relative(root, outputPath)}`);
