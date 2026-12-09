#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

const clothing = db.products.filter(p => p.departmentId === 'dept-clothing');
const imagesDir = path.join(process.cwd(), 'public', 'images', 'products');
const imageFiles = fs.readdirSync(imagesDir).filter(f => /\.(jpg|jpeg|png|webp|svg)$/i.test(f));

console.log('=== STEP 1: CLOTHING PRODUCTS IMAGE AUDIT ===\n');
console.log(`Total clothing products: ${clothing.length}`);
console.log(`Total image files in public/images/products: ${imageFiles.length}\n`);

console.log('Product Name'.padEnd(45) + ' | Thumb | Photos | Variants w/ Images');
console.log('-'.repeat(90));

const noImages = [];

clothing.forEach(p => {
  const variantsWithImages = p.variants.filter(v => v.images && v.images.length > 0).length;
  const hasThumb = p.thumbnail ? '✓' : '✗';
  const photoCount = p.photos.length;
  
  console.log(
    p.name.padEnd(45) + 
    ` | ${hasThumb.padEnd(5)} | ${String(photoCount).padEnd(6)} | ${variantsWithImages}/${p.variants.length}`
  );
  
  if (!p.thumbnail && photoCount === 0 && variantsWithImages === 0) {
    noImages.push(p);
  }
});

console.log('\n=== Products with NO images (will show "No photo yet") ===');
console.log(`Count: ${noImages.length}\n`);
noImages.forEach(p => {
  console.log(`- ${p.name} (slug: ${p.slug})`);
  p.variants.forEach(v => {
    console.log(`  └─ ${v.title} (color: ${v.color || 'none'})`);
  });
});

console.log('\n=== Available Image Files (non-clothing) ===');
const clothingRelated = imageFiles.filter(f => 
  !f.startsWith('elec-') && 
  !f.startsWith('photo-') && 
  !f.startsWith('karahi') &&
  !f.startsWith('mango') &&
  !f.startsWith('stridepro') &&
  !f.includes('coming-soon')
);

if (clothingRelated.length === 0) {
  console.log('⚠️  NO CLOTHING IMAGE FILES FOUND in public/images/products/');
  console.log('All files are for electronics, grocery, or footwear categories.');
} else {
  console.log('Potential clothing images:');
  clothingRelated.forEach(f => console.log(`  - ${f}`));
}

console.log('\n=== CONCLUSION ===');
console.log(`✗ ${noImages.length} clothing products have NO images`);
console.log(`✗ ${clothingRelated.length} clothing image files available to match`);
console.log('\n⚠️  Since there are NO clothing image files, we need to either:');
console.log('   1. Generate them using OpenAI API (requires OPENAI_API_KEY)');
console.log('   2. Add image files to public/images/products/ first');
