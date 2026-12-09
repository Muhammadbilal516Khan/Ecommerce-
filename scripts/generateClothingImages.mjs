#!/usr/bin/env node
/**
 * Generate clothing product images using OpenAI API
 * Generates 4 images per color variant (front, back, detail, texture)
 * 
 * Usage:
 *   node scripts/generateClothingImages.mjs              # dry-run mode
 *   node scripts/generateClothingImages.mjs --apply      # generate and save
 *   node scripts/generateClothingImages.mjs --product="mens-round-neck-tshirt" # single product
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DRY_RUN = !process.argv.includes('--apply');
const SINGLE_PRODUCT = process.argv.find(arg => arg.startsWith('--product='))?.split('=')[1];

// Check for OpenAI API key
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

if (!OPENAI_API_KEY) {
  console.error('❌ ERROR: OPENAI_API_KEY environment variable not set!');
  console.error('\nPlease set your OpenAI API key:');
  console.error('  export OPENAI_API_KEY=sk-your-key-here');
  console.error('  # or add it to .env.local\n');
  process.exit(1);
}

const dbPath = path.join(process.cwd(), 'data', 'db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

// Design descriptions for each clothing type
const DESIGN_SPECS = {
  'mens-round-neck-tshirt': {
    description: 'Short-sleeve t-shirt with round crew neckline, laid flat on surface',
    mustNotLookLike: ['person', 'model', 'mannequin with head', 'polo collar']
  },
  'mens-polo-shirt': {
    description: 'Polo shirt with 2-3 button placket and collar, short sleeves, laid flat',
    mustNotLookLike: ['person', 'dress shirt', 't-shirt without collar']
  },
  'mens-casual-bomber-jacket': {
    description: 'Bomber jacket with zip front, ribbed collar/cuffs/hem, side pockets, laid flat',
    mustNotLookLike: ['person', 'long coat', 'hoodie']
  },
  'mens-slim-fit-jeans': {
    description: 'Five-pocket denim jeans with button and zip fly, slim fit, laid flat showing front',
    mustNotLookLike: ['person wearing jeans', 'trousers', 'shorts']
  },
  'mens-lawn-shalwar-kameez': {
    description: 'Traditional shalwar kameez set - long kurta top paired with loose shalwar trousers, folded neatly together',
    mustNotLookLike: ['person', 'western suit', 'separate items']
  },
  'sports-track-suit': {
    description: 'Matching track suit set - zip-up jacket and track trousers with side stripes, laid flat together',
    mustNotLookLike: ['person', 'hoodie', 'separate jacket only']
  },
  'womens-casual-top-blouse': {
    description: 'Women\'s casual top/blouse, hip-length, relaxed fit, laid flat on surface',
    mustNotLookLike: ['person', 'dress', 'jacket', 'full outfit']
  },
  'womens-a-line-skirt': {
    description: 'A-line midi skirt with fitted waist flaring to knee length, laid flat showing full shape',
    mustNotLookLike: ['person', 'dress', 'trousers']
  },
  'womens-casual-wrap-dress': {
    description: 'Wrap dress with crossover V-neckline and waist tie, full length view laid flat',
    mustNotLookLike: ['person', 'skirt', 'top only']
  },
  'girls-printed-frock': {
    description: 'Child-sized printed dress/frock with cute pattern, full length, laid flat',
    mustNotLookLike: ['adult dress', 'person', 'skirt']
  },
  'wool-blend-crew-neck-sweater': {
    description: 'Knitted pullover sweater with round crew neckline and long sleeves, laid flat',
    mustNotLookLike: ['hoodie', 'cardigan with buttons', 'person']
  },
  'fleece-lined-zip-up-hoodie': {
    description: 'Zip-up hoodie with hood, drawstrings, front pockets, laid flat showing full front',
    mustNotLookLike: ['person', 'jacket without hood', 'pullover hoodie']
  }
};

// Get design spec for a product, with fallback
function getDesignSpec(slug, productName, productDescription) {
  if (DESIGN_SPECS[slug]) {
    return DESIGN_SPECS[slug];
  }
  
  // Generic spec based on product type
  return {
    description: `${productName} - ${productDescription}, laid flat on surface`,
    mustNotLookLike: ['person', 'model', 'mannequin with head', 'body parts']
  };
}

// Generate image prompt
function generatePrompt(productName, description, color, viewType, designSpec) {
  const basePrompt = `Professional product photography of ${productName}. ${designSpec.description}. 
${color ? `Color: ${color}.` : ''} 
${viewType === 'front' ? 'Full front view.' : ''}
${viewType === 'back' ? 'Full back view.' : ''}
${viewType === 'detail' ? 'Close-up detail shot of collar/waist/hem.' : ''}
${viewType === 'texture' ? 'Extreme close-up of fabric texture and weave pattern.' : ''}

Plain white background, soft even lighting, centered composition, sharp focus.
NO person, NO model, NO face, NO skin, NO hands, NO body parts, NO mannequin head.
${designSpec.mustNotLookLike ? `NOT: ${designSpec.mustNotLookLike.join(', ')}.` : ''}

Style: Professional e-commerce product photography.`;
  
  return basePrompt.trim();
}

async function generateImage(prompt) {
  // Placeholder for OpenAI API call
  // In real implementation, this would call:
  // const response = await fetch('https://api.openai.com/v1/images/generations', {...});
  
  console.log(`\n📸 Generating image with prompt:\n${prompt.substring(0, 150)}...\n`);
  
  if (DRY_RUN) {
    return { success: true, url: '/images/products/placeholder-generated.jpg' };
  }
  
  // TODO: Implement actual OpenAI API call here
  throw new Error('Image generation not yet implemented - this is a template script');
}

async function main() {
  console.log('=== CLOTHING IMAGE GENERATOR ===\n');
  console.log(`Mode: ${DRY_RUN ? '🔍 DRY RUN' : '✅ GENERATE MODE'}`);
  console.log(`OpenAI API Key: ${OPENAI_API_KEY ? '✅ Configured' : '❌ Missing'}\n`);
  
  let clothingProducts = db.products.filter(p => p.departmentId === 'dept-clothing');
  
  if (SINGLE_PRODUCT) {
    clothingProducts = clothingProducts.filter(p => p.slug === SINGLE_PRODUCT);
    if (clothingProducts.length === 0) {
      console.error(`❌ Product not found: ${SINGLE_PRODUCT}`);
      process.exit(1);
    }
  }
  
  console.log(`📦 Products to process: ${clothingProducts.length}\n`);
  
  const stats = {
    products: 0,
    variants: 0,
    imagesGenerated: 0,
    errors: []
  };
  
  for (const product of clothingProducts) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📦 ${product.name} (${product.slug})`);
    console.log(`${'='.repeat(60)}`);
    
    const designSpec = getDesignSpec(product.slug, product.name, product.description);
    console.log(`\n📋 Design: ${designSpec.description}`);
    console.log(`⛔ Must NOT look like: ${designSpec.mustNotLookLike.join(', ')}`);
    
    const colorVariants = product.variants.filter(v => v.color);
    const uniqueColors = [...new Set(colorVariants.map(v => v.color))];
    
    console.log(`\n🎨 Colors: ${uniqueColors.join(', ')}`);
    
    for (const color of uniqueColors) {
      const variantsForColor = colorVariants.filter(v => v.color === color);
      
      console.log(`\n  🎨 Generating for color: ${color}`);
      console.log(`     Variants: ${variantsForColor.map(v => v.title).join(', ')}`);
      
      const views = ['front', 'back', 'detail', 'texture'];
      const generatedImages = [];
      
      for (const view of views) {
        const prompt = generatePrompt(
          product.name,
          product.description,
          color,
          view,
          designSpec
        );
        
        try {
          if (DRY_RUN) {
            console.log(`     [DRY RUN] Would generate ${view} view`);
            generatedImages.push(`/images/products/${product.slug}-${color.toLowerCase().replace(/\s+/g, '-')}-${view}.jpg`);
          } else {
            const result = await generateImage(prompt);
            if (result.success) {
              generatedImages.push(result.url);
              stats.imagesGenerated++;
            }
          }
        } catch (error) {
          stats.errors.push(`${product.name} (${color}, ${view}): ${error.message}`);
          console.error(`     ❌ Error generating ${view}: ${error.message}`);
        }
      }
      
      // Update all variants of this color
      if (generatedImages.length > 0) {
        for (const variant of variantsForColor) {
          if (!DRY_RUN) {
            variant.images = generatedImages;
            stats.variants++;
          }
          console.log(`     ✅ ${variant.title}: ${generatedImages.length} images`);
        }
      }
    }
    
    // Set product thumbnail
    if (product.variants[0]?.images && product.variants[0].images.length > 0) {
      if (!DRY_RUN) {
        product.thumbnail = product.variants[0].images[0];
      }
    }
    
    stats.products++;
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log('=== GENERATION SUMMARY ===');
  console.log(`${'='.repeat(60)}`);
  console.log(`Products processed: ${stats.products}`);
  console.log(`Variants updated: ${stats.variants}`);
  console.log(`Images generated: ${stats.imagesGenerated}`);
  
  if (stats.errors.length > 0) {
    console.log(`\n❌ Errors (${stats.errors.length}):`);
    stats.errors.forEach(err => console.log(`   • ${err}`));
  }
  
  if (!DRY_RUN) {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
    console.log(`\n✅ Changes saved to ${dbPath}`);
  } else {
    console.log('\n🔍 DRY RUN - No changes made.');
    console.log('\n📌 To generate images for real:');
    console.log('   1. Set OPENAI_API_KEY in your environment');
    console.log('   2. Run: node scripts/generateClothingImages.mjs --apply');
  }
}

main().catch(error => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
