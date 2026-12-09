import { readFile } from 'node:fs/promises';
import path from 'node:path';

const databasePath = path.join(process.cwd(), 'data', 'db.json');
const database = JSON.parse(await readFile(databasePath, 'utf8'));
const products = Array.isArray(database.products) ? database.products : [];
const categories = Array.isArray(database.categories) ? database.categories : [];
const categoryIds = new Set(categories.map((category) => category?.id).filter(Boolean));
const validStatuses = new Set(['active', 'hidden', 'unavailable', 'archived']);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validImageArray(value) {
  return Array.isArray(value) && value.every(hasNonEmptyString);
}

const issues = [];

for (const [index, product] of products.entries()) {
  const problems = [];
  if (!isRecord(product)) {
    issues.push({ index, id: '(unavailable)', name: '(malformed product)', issues: ['product must be an object'] });
    continue;
  }

  for (const field of ['id', 'name', 'slug', 'departmentId', 'brand', 'description']) {
    if (!hasNonEmptyString(product[field])) problems.push(`${field} must be a non-empty string`);
  }
  if (!hasNonEmptyString(product.categoryId) || !categoryIds.has(product.categoryId)) {
    problems.push('categoryId is missing or does not reference a category');
  }
  if (typeof product.basePrice !== 'number' || !Number.isFinite(product.basePrice)) {
    problems.push('basePrice must be a finite number');
  }
  if (!validStatuses.has(product.status)) problems.push('status is missing or invalid');
  for (const field of ['tags', 'photos', 'reviews']) {
    if (!Array.isArray(product[field])) problems.push(`${field} must be an array`);
  }
  if (!isRecord(product.customAttributes)) problems.push('customAttributes must be an object');
  if (product.thumbnail !== undefined && product.thumbnail !== null && typeof product.thumbnail !== 'string') {
    problems.push('thumbnail must be a string or null');
  }
  for (const field of ['images', 'photos']) {
    if (product[field] !== undefined && product[field] !== null && !validImageArray(product[field])) {
      problems.push(`${field} must contain non-empty image URL strings`);
    }
  }

  if (!Array.isArray(product.variants) || product.variants.length === 0) {
    problems.push('variants are missing or empty');
  } else {
    for (const [variantIndex, variant] of product.variants.entries()) {
      if (!isRecord(variant)) {
        problems.push(`variant ${variantIndex} must be an object`);
        continue;
      }
      if (!hasNonEmptyString(variant.id)) problems.push(`variant ${variantIndex} is missing id`);
      if (!hasNonEmptyString(variant.title)) problems.push(`variant ${variantIndex} is missing title`);
      if (!validStatuses.has(variant.status)) problems.push(`variant ${variantIndex} has invalid status`);
      if (typeof variant.price !== 'number' || !Number.isFinite(variant.price)) {
        problems.push(`variant ${variantIndex} has invalid price`);
      }
      if (
        variant.images !== undefined &&
        variant.images !== null &&
        !validImageArray(variant.images)
      ) {
        problems.push(`variant ${variantIndex} images must contain non-empty strings`);
      }
      if (
        variant.thumbnail !== undefined &&
        variant.thumbnail !== null &&
        typeof variant.thumbnail !== 'string'
      ) {
        problems.push(`variant ${variantIndex} thumbnail must be a string or null`);
      }
    }
  }

  const hasProductImage =
    hasNonEmptyString(product.thumbnail) ||
    (Array.isArray(product.images) && product.images.some(hasNonEmptyString)) ||
    (Array.isArray(product.photos) && product.photos.some(hasNonEmptyString));
  const hasVariantImage =
    Array.isArray(product.variants) &&
    product.variants.some(
      (variant) =>
        isRecord(variant) &&
        (hasNonEmptyString(variant.thumbnail) ||
          (Array.isArray(variant.images) && variant.images.some(hasNonEmptyString)))
    );
  if (!hasProductImage && !hasVariantImage) problems.push('no product or variant image is available');

  if (problems.length) {
    issues.push({ id: product.id || '(missing id)', name: product.name || '(missing name)', issues: [...new Set(problems)] });
  }
}

console.log(`Scanned ${products.length} products; found ${issues.length} needing review.`);
for (const product of issues) {
  console.log(`\n${product.name} [${product.id}]`);
  for (const issue of product.issues) console.log(`  - ${issue}`);
}
