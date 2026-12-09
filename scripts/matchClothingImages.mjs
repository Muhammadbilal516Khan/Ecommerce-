#!/usr/bin/env node
/**
 * Auto-match clothing product images from public/images/products/ to data/db.json
 * 
 * Usage:
 *   node scripts/matchClothingImages.mjs              # dry-run mode
 *   node scripts/matchClothingImages.mjs --apply      # apply changes
 *   node scripts/matchClothingImages.mjs --force      # overwrite existing images
 */

import fs from 'fs';
import path from 'path';

const DRY_RUN = !process.argv.includes('--apply');
const FORCE = process.argv.includes('--force');

const dbPath = path.join(process.cwd(), 'data', 'db.json');
const imagesDir = path.join(process.cwd(), 'public', 'images', 'products');

// Normalize a name to a matchable slug
function normalize(str) {
  return str
    .toLowerCase()
    .replace(/['`]/g, '') // remove apostrophes
    .replace(/[_\s]+/g, '-') // spaces/underscores to hyphen
    .replace(/-+/g, '-') // multiple hyphens to single
    .replace(/[^a-z0-9-]/g, '') // remove other special chars
    .trim();
}

// Extract color and index from filename
// Examples: mens-tshirt-black-2.jpg → { base: 'mens-tshirt', color: 'black', index: 2 }
function parseFilename(filename) {
  const nameWithoutExt = filename.replace(/\.(jpg|jpeg|png|webp|svg)$/i, '');
  const parts = nameWithoutExt.split('-');
  
  // Try to find index at the end
  const lastPart = parts[parts.length - 1];
  const indexMatch = lastPart.match(/^(\d+)$/);
  const index = indexMatch ? parseInt(indexMatch[1], 10) : 1;
  
  if (indexMatch) {
    parts.pop(); // remove index
  }
  
  // Try to find color as second-to-last part
  const colors = ['white', 'black', 'navy', 'blue', 'red', 'green', 'grey', 'gray', 'brown', 
                  'pink', 'yellow', 'orange', 'purple', 'teal', 'olive', 'maroon', 'khaki',
                  'cream', 'beige', 'charcoal', 'sage', 'floral', 'emerald', 'gold', 'camel'];
  
  let color = null;
  if (parts.length > 1) {
    const potentialColor = parts[parts.length - 1];
    if (colors.includes(potentialColor)) {
      color = potentialColor;
      parts.pop();
    }
  }
  
  return {
    base: parts.join('-'),
    color,
    index,
    original: filename
  };
}

// Calculate similarity score (token overlap)
function similarity(str1, str2) {
  const tokens1 = new Set(str1.split('-').filter(t => t.length > 2));
  const tokens2 = new Set(str2.split('-').filter(t => t.length > 2));
  
  const intersection = new Set([...tokens1].filter(t => tokens2.has(t)));
  const union = new Set([...tokens1, ...tokens2]);
  
  return union.size > 0 ? intersection.size / union.size : 0;
}

// Match color variant by name
function matchColor(variantColor, fileColor) {
  if (!fileColor || !variantColor) return false;
  
  const vc = normalize(variantColor);
  const fc = normalize(fileColor);
  
  if (vc.includes(fc) || fc.includes(vc)) return true;
  
  // Handle common aliases
  const aliases = {
    'navy': ['navyblue', 'navy-blue'],
    'grey': ['gray', 'charcoal'],
    'pink': ['blush', 'rose'],
  };
  
  for (const [key, values] of Object.entries(aliases)) {
    if ((vc === key || values.includes(vc)) && (fc === key || values.includes(fc))) {
      return true;
    }
  }
  
  return false;
}

function main() {
  console.log('=== CLOTHING IMAGE AUTO-MATCHER ===\n');
  console.log(`Mode: ${DRY_RUN ? '🔍 DRY RUN (use --apply to save changes)' : '✅ APPLY MODE'}`);
  console.log(`Force overwrite: ${FORCE ? 'YES' : 'NO'}\n`);
  
  // Load database
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  const clothingProducts = db.products.filter(p => p.departmentId === 'dept-clothing');
  
  // Load image files
  const allFiles = fs.readdirSync(imagesDir).filter(f => /\.(jpg|jpeg|png|webp|svg)$/i.test(f));
  
  // Filter to potential clothing images (exclude known non-clothing prefixes)
  const excludePrefixes = ['elec-', 'photo-', 'karahi', 'mango', 'stridepro', 'image-coming-soon'];
  const clothingFiles = allFiles.filter(f => 
    !excludePrefixes.some(prefix => f.startsWith(prefix))
  );
  
  console.log(`📦 Clothing products: ${clothingProducts.length}`);
  console.log(`🖼️  Potential clothing images: ${clothingFiles.length}\n`);
  
  if (clothingFiles.length === 0) {
    console.log('⚠️  NO CLOTHING IMAGE FILES FOUND!');
    console.log('Please add image files to public/images/products/ with naming pattern:');
    console.log('  {product-slug}-{color}-{index}.jpg');
    console.log('  Example: mens-round-neck-tshirt-white-1.jpg\n');
    return;
  }
  
  // Parse all files
  const parsedFiles = clothingFiles.map(f => ({
    ...parseFilename(f),
    path: `/images/products/${f}`
  }));
  
  const matches = [];
  const unmatched = { products: [], files: [] };
  let updateCount = 0;
  
  // Match each product
  for (const product of clothingProducts) {
    const productSlug = normalize(product.slug);
    const productName = normalize(product.name);
    
    // Find files matching this product
    const candidateFiles = parsedFiles.filter(pf => {
      // Exact slug match
      if (pf.base === productSlug) return true;
      
      // Fuzzy match with high threshold
      const slugSim = similarity(pf.base, productSlug);
      const nameSim = similarity(pf.base, productName);
      return slugSim >= 0.7 || nameSim >= 0.7;
    });
    
    if (candidateFiles.length === 0) {
      unmatched.products.push({ name: product.name, slug: product.slug });
      continue;
    }
    
    // Match files to variants
    const matchedFiles = [];
    
    for (const variant of product.variants) {
      // Skip if variant already has images and not forcing
      if (!FORCE && variant.images && variant.images.length > 0) {
        continue;
      }
      
      // Find files for this variant's color
      const variantFiles = candidateFiles.filter(cf => 
        !cf.color || !variant.color || matchColor(variant.color, cf.color)
      );
      
      if (variantFiles.length > 0) {
        // Sort by index
        variantFiles.sort((a, b) => a.index - b.index);
        
        const imagePaths = variantFiles.map(vf => vf.path);
        
        matchedFiles.push({
          variant: variant.title,
          color: variant.color,
          images: imagePaths
        });
        
        if (!DRY_RUN) {
          variant.images = imagePaths;
          updateCount++;
        }
      }
    }
    
    // Set product thumbnail to first variant's first image
    if (matchedFiles.length > 0) {
      const firstImage = matchedFiles[0].images[0];
      
      if (!product.thumbnail || FORCE) {
        if (!DRY_RUN) {
          product.thumbnail = firstImage;
        }
      }
      
      matches.push({
        product: product.name,
        slug: product.slug,
        matched: matchedFiles
      });
    } else {
      unmatched.products.push({ name: product.name, slug: product.slug });
    }
  }
  
  // Find unmatched files
  const matchedFilenames = new Set(
    matches.flatMap(m => m.matched.flatMap(mf => mf.images))
      .map(p => path.basename(p))
  );
  
  unmatched.files = clothingFiles.filter(f => !matchedFilenames.has(f));
  
  // Report
  console.log('=== MATCHING RESULTS ===\n');
  
  if (matches.length > 0) {
    console.log(`✅ MATCHED (${matches.length} products):\n`);
    matches.forEach(m => {
      console.log(`📦 ${m.product} (${m.slug})`);
      m.matched.forEach(mv => {
        console.log(`   └─ ${mv.variant}: ${mv.images.length} image(s)`);
        mv.images.forEach(img => console.log(`      • ${path.basename(img)}`));
      });
      console.log('');
    });
  }
  
  if (unmatched.products.length > 0) {
    console.log(`\n❌ UNMATCHED PRODUCTS (${unmatched.products.length}):\n`);
    unmatched.products.forEach(p => {
      console.log(`   • ${p.name} (${p.slug})`);
    });
  }
  
  if (unmatched.files.length > 0) {
    console.log(`\n❌ UNMATCHED FILES (${unmatched.files.length}):\n`);
    unmatched.files.forEach(f => console.log(`   • ${f}`));
  }
  
  console.log('\n=== SUMMARY ===');
  console.log(`Products matched: ${matches.length}/${clothingProducts.length}`);
  console.log(`Files matched: ${clothingFiles.length - unmatched.files.length}/${clothingFiles.length}`);
  console.log(`Variants updated: ${updateCount}`);
  
  if (!DRY_RUN) {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
    console.log(`\n✅ Changes saved to ${dbPath}`);
  } else {
    console.log('\n🔍 DRY RUN - No changes made. Use --apply to save.');
  }
}

main();
