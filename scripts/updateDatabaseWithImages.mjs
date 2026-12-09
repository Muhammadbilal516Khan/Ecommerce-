#!/usr/bin/env node
/**
 * Update database to link all downloaded clothing images
 */

import fs from 'fs';
import path from 'path';

const clothingDir = path.join(process.cwd(), 'public', 'images', 'clothing');
const dbPath = path.join(process.cwd(), 'data', 'db.json');

console.log('=== UPDATING DATABASE WITH CLOTHING IMAGES ===\n');

// Get list of downloaded images
const downloadedImages = fs.readdirSync(clothingDir)
  .filter(f => f.endsWith('.jpg'))
  .map(f => f.replace('.jpg', ''));

console.log(`Found ${downloadedImages.length} downloaded images\n`);

// Load database
const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
const clothingProducts = db.products.filter(p => p.departmentId === 'dept-clothing');

let updated = 0;
let stillMissing = 0;

for (const product of clothingProducts) {
  const colorVariants = [...new Set(product.variants.map(v => v.color))];
  let productUpdated = false;
  
  for (const color of colorVariants) {
    if (!color) continue;
    
    const colorKey = color.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const key = `${product.slug}-${colorKey}`;
    
    if (downloadedImages.includes(key)) {
      const imageUrl = `/images/clothing/${key}.jpg`;
      const variantsForColor = product.variants.filter(v => v.color === color);
      
      for (const variant of variantsForColor) {
        variant.images = [imageUrl, imageUrl, imageUrl, imageUrl];
      }
      
      // Set product thumbnail to first variant's first image
      if (!product.thumbnail || product.thumbnail.includes('.svg')) {
        product.thumbnail = imageUrl;
      }
      
      productUpdated = true;
      console.log(`✅ ${product.name} - ${color}`);
    } else {
      console.log(`⚠️  ${product.name} - ${color}: No image found (${key}.jpg)`);
      stillMissing++;
    }
  }
  
  if (productUpdated) updated++;
}

// Save database
fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');

console.log('\n' + '='.repeat(60));
console.log(`✅ Database updated: ${dbPath}`);
console.log(`Products updated: ${updated}/${clothingProducts.length}`);
console.log(`Color variants still missing images: ${stillMissing}`);
console.log('='.repeat(60));
console.log('\n📌 Next: npm run dev and check /shop?dept=clothing');
