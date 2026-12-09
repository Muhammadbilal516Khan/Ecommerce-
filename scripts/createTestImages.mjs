#!/usr/bin/env node
/**
 * Create placeholder test images for clothing products
 * Uses canvas to generate colored rectangles with product info
 * 
 * Usage:
 *   npm install canvas  # if not already installed
 *   node scripts/createTestImages.mjs
 *   node scripts/createTestImages.mjs --product="mens-round-neck-tshirt"
 */

import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'db.json');
const outputDir = path.join(process.cwd(), 'public', 'images', 'products');

const SINGLE_PRODUCT = process.argv.find(arg => arg.startsWith('--product='))?.split('=')[1];

// Simple SVG placeholder generator (no canvas dependency needed!)
function generateSVGPlaceholder(productName, color, viewType, width = 800, height = 600) {
  const bgColor = color ? getColorValue(color) : '#f0f0f0';
  const textColor = isLightColor(bgColor) ? '#333' : '#fff';
  
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="${bgColor}"/>
  <text x="50%" y="40%" font-family="Arial, sans-serif" font-size="24" fill="${textColor}" text-anchor="middle" dominant-baseline="middle">
    ${escapeXml(productName)}
  </text>
  <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="20" fill="${textColor}" text-anchor="middle" dominant-baseline="middle">
    Color: ${escapeXml(color || 'Default')}
  </text>
  <text x="50%" y="60%" font-family="Arial, sans-serif" font-size="16" fill="${textColor}" text-anchor="middle" dominant-baseline="middle" opacity="0.7">
    View: ${escapeXml(viewType)}
  </text>
  <rect x="10" y="10" width="${width - 20}" height="${height - 20}" fill="none" stroke="${textColor}" stroke-width="2" opacity="0.3"/>
</svg>`;
}

function escapeXml(unsafe) {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

function getColorValue(colorName) {
  const colorMap = {
    'white': '#ffffff',
    'black': '#1a1a1a',
    'navy': '#001f3f',
    'blue': '#0074d9',
    'red': '#ff4136',
    'green': '#2ecc40',
    'grey': '#aaaaaa',
    'gray': '#aaaaaa',
    'brown': '#8b4513',
    'pink': '#ff69b4',
    'yellow': '#ffdc00',
    'orange': '#ff851b',
    'purple': '#b10dc9',
    'teal': '#39cccc',
    'olive': '#3d9970',
    'maroon': '#85144b',
    'khaki': '#c3b091',
    'cream': '#fffdd0',
    'beige': '#f5f5dc',
    'charcoal': '#36454f',
    'sage': '#9caf88',
    'emerald': '#50c878',
    'gold': '#ffd700',
    'camel': '#c19a6b',
  };
  
  const normalized = colorName.toLowerCase().trim();
  
  // Check for exact match
  if (colorMap[normalized]) return colorMap[normalized];
  
  // Check for partial match
  for (const [key, value] of Object.entries(colorMap)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return value;
    }
  }
  
  // Default
  return '#888888';
}

function isLightColor(hexColor) {
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128;
}

function generateImageFilename(productSlug, color, index) {
  const colorSlug = color ? color.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '') : 'default';
  return `${productSlug}-${colorSlug}-${index}.svg`;
}

async function main() {
  console.log('=== CLOTHING TEST IMAGE GENERATOR ===\n');
  
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  let clothingProducts = db.products.filter(p => p.departmentId === 'dept-clothing');
  
  if (SINGLE_PRODUCT) {
    clothingProducts = clothingProducts.filter(p => p.slug === SINGLE_PRODUCT);
    if (clothingProducts.length === 0) {
      console.error(`❌ Product not found: ${SINGLE_PRODUCT}`);
      process.exit(1);
    }
  }
  
  console.log(`📦 Generating test images for ${clothingProducts.length} products\n`);
  
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  
  const stats = {
    products: 0,
    images: 0,
    variants: 0
  };
  
  const views = [
    { index: 1, type: 'Front View' },
    { index: 2, type: 'Back View' },
    { index: 3, type: 'Detail' },
    { index: 4, type: 'Texture' }
  ];
  
  for (const product of clothingProducts) {
    console.log(`\n📦 ${product.name}`);
    
    const colorVariants = product.variants.filter(v => v.color);
    const uniqueColors = [...new Set(colorVariants.map(v => v.color))];
    
    if (uniqueColors.length === 0) {
      // Product has no color variants, generate default images
      uniqueColors.push('Default');
    }
    
    console.log(`   Colors: ${uniqueColors.join(', ')}`);
    
    for (const color of uniqueColors) {
      const imagePaths = [];
      
      for (const view of views) {
        const filename = generateImageFilename(product.slug, color, view.index);
        const filepath = path.join(outputDir, filename);
        
        const svg = generateSVGPlaceholder(product.name, color, view.type);
        fs.writeFileSync(filepath, svg, 'utf-8');
        
        imagePaths.push(`/images/products/${filename}`);
        stats.images++;
      }
      
      console.log(`   ✅ ${color}: ${imagePaths.length} images`);
      
      // Update variants with this color
      const variantsForColor = colorVariants.filter(v => v.color === color);
      for (const variant of variantsForColor) {
        variant.images = imagePaths;
        stats.variants++;
      }
      
      // If no color variants, add to all variants
      if (uniqueColors[0] === 'Default') {
        for (const variant of product.variants) {
          variant.images = imagePaths;
          stats.variants++;
        }
      }
    }
    
    // Set product thumbnail
    if (product.variants[0]?.images && product.variants[0].images.length > 0) {
      product.thumbnail = product.variants[0].images[0];
    }
    
    stats.products++;
  }
  
  // Save updated database
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
  
  console.log('\n' + '='.repeat(60));
  console.log('=== GENERATION COMPLETE ===');
  console.log('='.repeat(60));
  console.log(`Products updated: ${stats.products}`);
  console.log(`Variants updated: ${stats.variants}`);
  console.log(`Images created: ${stats.images}`);
  console.log(`\n✅ Database saved to ${dbPath}`);
  console.log(`✅ Images saved to ${outputDir}`);
  console.log('\n📌 Next steps:');
  console.log('   1. Run: npm run dev');
  console.log('   2. Visit: http://localhost:3000/shop?dept=clothing');
  console.log('   3. Verify: No cards show "No photo yet"');
}

main().catch(error => {
  console.error('\n❌ Error:', error);
  process.exit(1);
});
