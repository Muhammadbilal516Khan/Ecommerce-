import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DB_PATH = path.resolve(process.cwd(), 'data', 'db.json');

function parseArgs(args) {
  const options = { category: '', categoryProvided: false, all: false, confirm: false, help: false };
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--confirm') options.confirm = true;
    else if (argument === '--all') options.all = true;
    else if (argument === '--help' || argument === '-h') options.help = true;
    else if (argument === '--category') {
      const value = args[index + 1]?.trim() || '';
      if (!value || value.startsWith('--')) throw new Error('--category requires a category name, slug, or ID.');
      options.category = value;
      options.categoryProvided = true;
      index += 1;
    } else if (argument.startsWith('--category=')) {
      options.category = argument.slice('--category='.length).trim();
      options.categoryProvided = true;
    } else {
      throw new Error(`Unknown option: ${argument}`);
    }
  }
  if (options.categoryProvided && !options.category) throw new Error('--category requires a category name, slug, or ID.');
  if (options.categoryProvided && options.all) throw new Error('Use either --category or --all, not both.');
  return options;
}

function printHelp() {
  console.log('Clear product image fields from the local catalog.');
  console.log('');
  console.log('Dry run (all products):');
  console.log('  node scripts/clearProductImages.mjs --all');
  console.log('');
  console.log('Dry run (one category name, slug, or ID):');
  console.log('  node scripts/clearProductImages.mjs --category "<category>"');
  console.log('');
  console.log('Apply after reviewing the dry-run count:');
  console.log('  node scripts/clearProductImages.mjs --category "<category>" --confirm');
  console.log('  node scripts/clearProductImages.mjs --all --confirm');
}

function normalize(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function matchesCategory(product, categoryValue, categories) {
  if (!categoryValue) return true;
  const needle = normalize(categoryValue);
  const category = categories.find((item) =>
    [item.id, item.slug, item.name].some((value) => normalize(value) === needle)
  );
  return (category && product.categoryId === category.id) ||
    [product.categoryId, product.category, product.categorySlug]
      .some((value) => normalize(value) === needle);
}

function hasImageValue(value) {
  if (Array.isArray(value)) return value.some((item) => hasImageValue(item));
  if (typeof value === 'string') return value.trim().length > 0;
  return value !== undefined && value !== null;
}

function productHasImages(product) {
  if (hasImageValue(product.images) || hasImageValue(product.photos) || hasImageValue(product.thumbnail)) return true;
  return (product.variants || []).some((variant) =>
    hasImageValue(variant.images) || hasImageValue(variant.thumbnail)
  );
}

function clearImageFields(product) {
  let clearedFields = 0;
  const clear = (record, field, emptyValue) => {
    if (!Object.hasOwn(record, field)) return;
    if (hasImageValue(record[field])) clearedFields += 1;
    record[field] = emptyValue;
  };

  clear(product, 'images', []);
  clear(product, 'photos', []); // Legacy product-level image field.
  clear(product, 'thumbnail', '');
  for (const variant of product.variants || []) {
    clear(variant, 'images', []);
    clear(variant, 'thumbnail', '');
  }
  return clearedFields;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const database = JSON.parse(await readFile(DB_PATH, 'utf8'));
  if (!Array.isArray(database.products)) throw new Error('data/db.json does not contain a products array.');
  const categories = Array.isArray(database.categories) ? database.categories : [];
  const categoryMatchedProducts = database.products.filter((product) =>
    matchesCategory(product, options.category, categories)
  );
  const affectedProducts = categoryMatchedProducts.filter(productHasImages);

  if (options.category && categoryMatchedProducts.length === 0) {
    const knownCategories = categories.map((category) => `${category.name} (${category.slug})`).join(', ');
    throw new Error(`No products found for category "${options.category}". Known categories: ${knownCategories || '(none)'}`);
  }

  console.log(`Target: ${options.category ? `category "${options.category}"` : 'all products'}`);
  console.log(`Products matched: ${categoryMatchedProducts.length}`);
  console.log(`Products with image fields to clear: ${affectedProducts.length}`);
  console.log('');
  console.log('Back up data/db.json before applying this change.');

  if (!options.confirm) {
    console.log('Dry run only; no database changes were written. Add --confirm to apply.');
    return;
  }

  if (affectedProducts.length === 0) {
    console.log('No image fields need clearing.');
    return;
  }

  let clearedFields = 0;
  for (const product of affectedProducts) clearedFields += clearImageFields(product);

  const temporaryPath = `${DB_PATH}.${process.pid}.tmp`;
  try {
    await writeFile(temporaryPath, `${JSON.stringify(database, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, DB_PATH);
  } catch (error) {
    await unlink(temporaryPath).catch(() => {});
    throw error;
  }

  console.log(`Cleared image fields for ${affectedProducts.length} products (${clearedFields} populated fields).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
