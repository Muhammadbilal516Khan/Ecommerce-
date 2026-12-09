#!/usr/bin/env node
/**
 * Download remaining clothing product images from Unsplash
 * Covers all products that still have SVG placeholders
 */

import fs from 'fs';
import path from 'path';
import https from 'https';

const clothingDir = path.join(process.cwd(), 'public', 'images', 'clothing');
const dbPath = path.join(process.cwd(), 'data', 'db.json');

if (!fs.existsSync(clothingDir)) {
  fs.mkdirSync(clothingDir, { recursive: true });
}

// Additional curated images for remaining products
const ADDITIONAL_IMAGES = {
  // Men's Casual Shirts
  'mens-casual-linen-shirt-off-white': {
    url: 'https://images.unsplash.com/photo-1620012253490-35a46d108a1a?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  'mens-casual-linen-shirt-sky-blue': {
    url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&h=1000&fit=crop',
    photographer: 'The Three'
  },
  
  // Men's Formal Shirts
  'mens-formal-dress-shirt-white': {
    url: 'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  'mens-formal-dress-shirt-light-blue': {
    url: 'https://images.unsplash.com/photo-1620012868511-05a24e14e9af?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  
  // Men's Chinos
  'mens-chino-trousers-khaki': {
    url: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=800&h=1000&fit=crop',
    photographer: 'Flyd'
  },
  'mens-chino-trousers-olive': {
    url: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&h=1000&fit=crop',
    photographer: 'Ali Pazani'
  },
  
  // Men's Traditional Wear
  'mens-lawn-shalwar-kameez-white': {
    url: 'https://images.unsplash.com/photo-1626947848804-7312a57c58b3?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'mens-lawn-shalwar-kameez-grey': {
    url: 'https://images.unsplash.com/photo-1622445272461-c6580cab8755?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'mens-embroidered-kurta-cream': {
    url: 'https://images.unsplash.com/photo-1610652492100-b9c60d69e38b?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'mens-embroidered-kurta-gold-beige': {
    url: 'https://images.unsplash.com/photo-1626947226397-c3c6b2fc5304?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  
  // Men's Waistcoat
  'mens-waistcoat-nehru-black': {
    url: 'https://images.unsplash.com/photo-1594938291221-94f18cbb5660?w=800&h=1000&fit=crop',
    photographer: 'Flyd'
  },
  'mens-waistcoat-nehru-navy': {
    url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&h=1000&fit=crop',
    photographer: 'Flyd'
  },
  
  // Men's Bomber Jacket
  'mens-casual-bomber-jacket-black': {
    url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&h=1000&fit=crop',
    photographer: 'Flyd'
  },
  'mens-casual-bomber-jacket-olive': {
    url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  
  // Women's Traditional Wear
  'womens-printed-kurti-floral-pink': {
    url: 'https://images.unsplash.com/photo-1610384104075-e05c8cf200c3?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-printed-kurti-teal': {
    url: 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-stitched-shalwar-kameez-multicolour': {
    url: 'https://images.unsplash.com/photo-1610384104075-e05c8cf200c3?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-stitched-shalwar-kameez-cream': {
    url: 'https://images.unsplash.com/photo-1626947226485-74e937e9a23c?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-unstitched-lawn-suit-3-piece-rose-pink': {
    url: 'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-unstitched-lawn-suit-3-piece-sage-green': {
    url: 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-open-front-abaya-black': {
    url: 'https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-open-front-abaya-sage-green': {
    url: 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'embroidered-dupatta-shawl-set-pink': {
    url: 'https://images.unsplash.com/photo-1610652681141-b90e9c5c5059?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'embroidered-dupatta-shawl-set-teal': {
    url: 'https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  
  // Women's Modern Wear
  'womens-palazzo-wide-leg-trousers-black': {
    url: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=800&h=1000&fit=crop',
    photographer: 'Hai Phung'
  },
  'womens-palazzo-wide-leg-trousers-navy': {
    url: 'https://images.unsplash.com/photo-1594633313593-bab3825d0caf?w=800&h=1000&fit=crop',
    photographer: 'Hai Phung'
  },
  'womens-casual-wrap-dress-multicolour': {
    url: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800&h=1000&fit=crop',
    photographer: 'Tamara Bellis'
  },
  'womens-formal-semi-bridal-wear-emerald-green': {
    url: 'https://images.unsplash.com/photo-1612423284934-2850a4ea6b0f?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'womens-formal-semi-bridal-wear-maroon': {
    url: 'https://images.unsplash.com/photo-1610652492100-b9c60d69e38b?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  
  // Kids' Wear
  'boys-shirt-pant-set-navy--khaki': {
    url: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=800&h=1000&fit=crop',
    photographer: 'The Three'
  },
  'boys-shirt-pant-set-blue--grey': {
    url: 'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=800&h=1000&fit=crop',
    photographer: 'The Three'
  },
  'girls-printed-frock-floral': {
    url: 'https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=800&h=1000&fit=crop',
    photographer: 'Ramin Talebi'
  },
  'kids-shalwar-kameez-white': {
    url: 'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=800&h=1000&fit=crop',
    photographer: 'The Three'
  },
  'school-uniform-set-whitenavy': {
    url: 'https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=800&h=1000&fit=crop',
    photographer: 'The Three'
  },
  'baby-romper-onesie-set-pastel-mix': {
    url: 'https://images.unsplash.com/photo-1522771930-78848d9293e8?w=800&h=1000&fit=crop',
    photographer: 'Garrett Jackson'
  },
  
  // Winter Accessories
  'woolen-shawl-blanket-wrap-brown-check': {
    url: 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=800&h=1000&fit=crop',
    photographer: 'Tamara Bellis'
  },
  'woolen-shawl-blanket-wrap-grey': {
    url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  
  // Innerwear & Basics
  'mens-vest-underwear-pack-whitemulti': {
    url: 'https://images.unsplash.com/photo-1619603364937-cc2282161f6f?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'cotton-socks-pack-6-pairs-multi': {
    url: 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'cotton-night-suit-top-pyjama-navy-plaid': {
    url: 'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  'cotton-night-suit-top-pyjama-floral-pink': {
    url: 'https://images.unsplash.com/photo-1618932260643-eee4a2f652a6?w=800&h=1000&fit=crop',
    photographer: 'Kelly Sikkema'
  },
  'thermal-underwear-set-top-bottom-white': {
    url: 'https://images.unsplash.com/photo-1619603364937-cc2282161f6f?w=800&h=1000&fit=crop',
    photographer: 'Waldemar'
  },
  'thermal-underwear-set-top-bottom-black': {
    url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  
  // Sports & Athletic
  'sports-dri-fit-tshirt-shorts-set-black': {
    url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=1000&fit=crop',
    photographer: 'Aiony Haust'
  },
  'sports-dri-fit-tshirt-shorts-set-redblack': {
    url: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800&h=1000&fit=crop',
    photographer: 'Aiony Haust'
  },
  
  // Accessories
  'wool-scarf-muffler-set-brown-check': {
    url: 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?w=800&h=1000&fit=crop',
    photographer: 'Tamara Bellis'
  },
  'wool-scarf-muffler-set-navy': {
    url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&h=1000&fit=crop',
    photographer: 'Keagan Henman'
  },
  'cap-hat-collection-black': {
    url: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?w=800&h=1000&fit=crop',
    photographer: 'Flyd'
  },
  'cap-hat-collection-grey': {
    url: 'https://images.unsplash.com/photo-1575428652377-a2d80e2277fc?w=800&h=1000&fit=crop',
    photographer: 'Flyd'
  },
  'leather-belt-formal-tie-set-blacknavy': {
    url: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=800&h=1000&fit=crop',
    photographer: 'Giorgio Trovato'
  },
  'leather-belt-formal-tie-set-brownmaroon': {
    url: 'https://images.unsplash.com/photo-1522424427542-e6e44b80ecab?w=800&h=1000&fit=crop',
    photographer: 'Giorgio Trovato'
  }
};

function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        https.get(response.headers.location, (res2) => {
          res2.pipe(file);
          file.on('finish', () => { file.close(); resolve(); });
        }).on('error', reject);
      } else if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => { file.close(); resolve(); });
      } else {
        reject(new Error(`HTTP ${response.statusCode}`));
      }
    }).on('error', reject);
  });
}

async function main() {
  console.log('=== DOWNLOADING REMAINING CLOTHING IMAGES ===\n');

  const stats = { total: Object.keys(ADDITIONAL_IMAGES).length, success: 0, failed: [] };
  const imageLog = [];

  for (const [key, data] of Object.entries(ADDITIONAL_IMAGES)) {
    const filename = `${key}.jpg`;
    const filepath = path.join(clothingDir, filename);

    if (fs.existsSync(filepath) && !process.argv.includes('--force')) {
      console.log(`⏭️  ${key}: Already exists`);
      stats.success++;
      continue;
    }

    try {
      console.log(`📥 ${key}: Downloading...`);
      await downloadImage(data.url, filepath);
      console.log(`✅ ${key}: Saved`);
      
      imageLog.push({
        filename,
        source: 'Unsplash',
        photographer: data.photographer,
        license: 'Unsplash License (free for commercial use)',
        attribution: `Photo by ${data.photographer} on Unsplash`
      });
      
      stats.success++;
      await new Promise(resolve => setTimeout(resolve, 300));
    } catch (err) {
      console.log(`❌ ${key}: ${err.message}`);
      stats.failed.push({ key, error: err.message });
    }
  }

  // Update database
  console.log('\n📝 Updating database...');
  const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  const clothingProducts = db.products.filter(p => p.departmentId === 'dept-clothing');

  for (const product of clothingProducts) {
    const colorVariants = [...new Set(product.variants.map(v => v.color))];
    
    for (const color of colorVariants) {
      if (!color) continue;
      
      const colorKey = color.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const key = `${product.slug}-${colorKey}`;
      const filename = `${key}.jpg`;
      const filepath = path.join(clothingDir, filename);
      
      if (fs.existsSync(filepath)) {
        const imageUrl = `/images/clothing/${filename}`;
        const variantsForColor = product.variants.filter(v => v.color === color);
        
        for (const variant of variantsForColor) {
          variant.images = [imageUrl, imageUrl, imageUrl, imageUrl];
        }
        
        if (!product.thumbnail || product.thumbnail.includes('.svg')) {
          product.thumbnail = imageUrl;
        }
      }
    }
  }

  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
  console.log('✅ Database updated');

  // Append to attribution log
  const logPath = path.join(process.cwd(), 'clothing-images-attribution.json');
  let existingLog = [];
  if (fs.existsSync(logPath)) {
    existingLog = JSON.parse(fs.readFileSync(logPath, 'utf-8'));
  }
  fs.writeFileSync(logPath, JSON.stringify([...existingLog, ...imageLog], null, 2), 'utf-8');
  console.log(`✅ Attribution log updated`);

  console.log('\n' + '='.repeat(60));
  console.log(`Total: ${stats.total} | Success: ${stats.success} | Failed: ${stats.failed.length}`);
  
  if (stats.failed.length > 0) {
    console.log('\n❌ Failed:');
    stats.failed.forEach(f => console.log(`  • ${f.key}: ${f.error}`));
  }

  console.log('\n📌 Check progress: npm run dev');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
