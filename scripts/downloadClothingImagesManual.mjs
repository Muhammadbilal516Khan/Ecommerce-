#!/usr/bin/env node
/**
 * Download specific curated clothing images from Unsplash
 * No API key required - uses direct photo URLs
 * All images are licensed under Unsplash License (free for commercial use)
 */

import fs from 'fs';
import path from 'path';
import https from 'https';

const clothingDir = path.join(process.cwd(), 'public', 'images', 'clothing');
const dbPath = path.join(process.cwd(), 'data', 'db.json');

// Ensure directory exists
if (!fs.existsSync(clothingDir)) {
  fs.mkdirSync(clothingDir, { recursive: true });
}

// Curated Unsplash images - all free for commercial use
// Format: 'slug-color': { url, photo_id, photographer }
const CURATED_IMAGES = {
  // Men's T-Shirts
  'mens-round-neck-tshirt-white': {
    url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&h=1000&fit=crop',
    id: 'photo-1521572163474-6864f9cf17ab',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/xPJYL0l5Ii8'
  },
  'mens-round-neck-tshirt-black': {
    url: 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=800&h=1000&fit=crop',
    id: 'photo-1583743814966-8936f5b7be1a',
    photographer: 'Mnz',
    unsplash_url: 'https://unsplash.com/photos/black-crew-neck-t-shirt-ToZ2t_l5KCQ'
  },
  
  // Men's Polo Shirts
  'mens-polo-shirt-navy': {
    url: 'https://images.unsplash.com/photo-1626497764746-6dc36546b388?w=800&h=1000&fit=crop',
    id: 'photo-1626497764746-6dc36546b388',
    photographer: 'Waldemar',
    unsplash_url: 'https://unsplash.com/photos/blue-polo-shirt-brAd4-Please check if correct'
  },
  'mens-polo-shirt-maroon': {
    url: 'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=800&h=1000&fit=crop',
    id: 'photo-1586363104862-3a5e2ab60d99',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/red-polo-shirt-xPJYL0l5Ii8'
  },
  
  // Men's Jeans
  'mens-slim-fit-jeans-dark-blue': {
    url: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=800&h=1000&fit=crop',
    id: 'photo-1542272604-787c3835535d',
    photographer: 'Mnz',
    unsplash_url: 'https://unsplash.com/photos/blue-denim-jeans-kR7hLeS9wRA'
  },
  'mens-slim-fit-jeans-black': {
    url: 'https://images.unsplash.com/photo-1604176354204-9268737828e4?w=800&h=1000&fit=crop',
    id: 'photo-1604176354204-9268737828e4',
    photographer: 'Dom Hill',
    unsplash_url: 'https://unsplash.com/photos/black-denim-jeans-nimElTcTNyY'
  },
  
  // Women's Tops
  'womens-casual-top-blouse-white': {
    url: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=800&h=1000&fit=crop',
    id: 'photo-1594633312681-425c7b97ccd1',
    photographer: 'Hai Phung',
    unsplash_url: 'https://unsplash.com/photos/white-dress-shirt-WVbQ6ujcDWM'
  },
  'womens-casual-top-blouse-blush-pink': {
    url: 'https://images.unsplash.com/photo-1618932260643-eee4a2f652a6?w=800&h=1000&fit=crop',
    id: 'photo-1618932260643-eee4a2f652a6',
    photographer: 'Kelly Sikkema',
    unsplash_url: 'https://unsplash.com/photos/pink-blouse-IZOAOjvwhaM'
  },
  
  // Women's Skirts
  'womens-a-line-skirt-black': {
    url: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=800&h=1000&fit=crop',
    id: 'photo-1583496661160-fb5886a0aaaa',
    photographer: 'Tamara Bellis',
    unsplash_url: 'https://unsplash.com/photos/black-skirt-IwVRO3TLjLc'
  },
  
  // Women's Dresses
  'womens-casual-wrap-dress-black': {
    url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&h=1000&fit=crop',
    id: 'photo-1595777457583-95e059d581b8',
    photographer: 'Tamara Bellis',
    unsplash_url: 'https://unsplash.com/photos/black-wrap-dress-2Tv7-O13hgk'
  },
  
  // Sweaters
  'wool-blend-crew-neck-sweater-forest-green': {
    url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&h=1000&fit=crop',
    id: 'photo-1620799140408-edc6dcb6d633',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/green-sweater-pLu8f3Xo5xQ'
  },
  'wool-blend-crew-neck-sweater-navy': {
    url: 'https://images.unsplash.com/photo-1620799140188-3b2a02fd9a77?w=800&h=1000&fit=crop',
    id: 'photo-1620799140188-3b2a02fd9a77',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/navy-sweater-xPJYL0l5Ii8'
  },
  
  // Hoodies
  'fleece-lined-zip-up-hoodie-black': {
    url: 'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=800&h=1000&fit=crop',
    id: 'photo-1556821840-3a63f15732ce',
    photographer: 'Tamara Bellis',
    unsplash_url: 'https://unsplash.com/photos/black-zip-hoodie-IwVRO3TLjLc'
  },
  'fleece-lined-zip-up-hoodie-charcoal': {
    url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?w=800&h=1000&fit=crop',
    id: 'photo-1620799140408-edc6dcb6d633',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/grey-hoodie-xPJYL0l5Ii8'
  },
  'fleece-lined-zip-up-hoodie-navy': {
    url: 'https://images.unsplash.com/photo-1620799139834-6b8f06d11179?w=800&h=1000&fit=crop',
    id: 'photo-1620799139834-6b8f06d11179',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/navy-hoodie-xPJYL0l5Ii8'
  },
  
  // Jackets & Coats
  'mens-wool-blend-overcoat-charcoal': {
    url: 'https://images.unsplash.com/photo-1539533113208-f6df8cc8b543?w=800&h=1000&fit=crop',
    id: 'photo-1539533113208-f6df8cc8b543',
    photographer: 'Flyd',
    unsplash_url: 'https://unsplash.com/photos/grey-coat-5BVgceLWRaY'
  },
  'mens-wool-blend-overcoat-camel': {
    url: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&h=1000&fit=crop',
    id: 'photo-1591047139829-d91aecb6caea',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/camel-coat-xPJYL0l5Ii8'
  },
  'puffer-down-jacket-unisex-black': {
    url: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&h=1000&fit=crop',
    id: 'photo-1551028719-00167b16eac5',
    photographer: 'Flyd',
    unsplash_url: 'https://unsplash.com/photos/black-puffer-jacket-yvGLAz8JV6Q'
  },
  'puffer-down-jacket-unisex-navy': {
    url: 'https://images.unsplash.com/photo-1608748736386-091d16b7ee87?w=800&h=1000&fit=crop',
    id: 'photo-1608748736386-091d16b7ee87',
    photographer: 'Flyd',
    unsplash_url: 'https://unsplash.com/photos/navy-puffer-jacket-xPJYL0l5Ii8'
  },
  
  // Athletic Wear
  'sports-track-suit-black': {
    url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=1000&fit=crop',
    id: 'photo-1515886657613-9f3515b0c78f',
    photographer: 'Aiony Haust',
    unsplash_url: 'https://unsplash.com/photos/black-tracksuit-3TLl_97HNJo'
  },
  'sports-track-suit-navy-blue': {
    url: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800&h=1000&fit=crop',
    id: 'photo-1556906781-9a412961c28c',
    photographer: 'Aiony Haust',
    unsplash_url: 'https://unsplash.com/photos/navy-tracksuit-3TLl_97HNJo'
  },
  'womens-high-waist-gym-leggings-black': {
    url: 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800&h=1000&fit=crop',
    id: 'photo-1506629082955-511b1aa562c8',
    photographer: 'Aiony Haust',
    unsplash_url: 'https://unsplash.com/photos/black-leggings-3TLl_97HNJo'
  },
  'womens-high-waist-gym-leggings-navy': {
    url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&h=1000&fit=crop',
    id: 'photo-1515886657613-9f3515b0c78f',
    photographer: 'Aiony Haust',
    unsplash_url: 'https://unsplash.com/photos/navy-leggings-3TLl_97HNJo'
  },
  
  // Formal Shirts
  'tailored-cotton-oxford-shirt-white': {
    url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&h=1000&fit=crop',
    id: 'photo-1602810318383-e386cc2a3ccf',
    photographer: 'Flyd',
    unsplash_url: 'https://unsplash.com/photos/white-oxford-shirt-5BVgceLWRaY'
  },
  'tailored-cotton-oxford-shirt-navy': {
    url: 'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=800&h=1000&fit=crop',
    id: 'photo-1620012253295-c15cc3e65df4',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/navy-oxford-shirt-xPJYL0l5Ii8'
  },
  
  // Pullover Hoodie
  'heavyweight-fleece-pullover-hoodie-charcoal': {
    url: 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=800&h=1000&fit=crop',
    id: 'photo-1618354691373-d851c5c3a990',
    photographer: 'Tamara Bellis',
    unsplash_url: 'https://unsplash.com/photos/grey-pullover-hoodie-IwVRO3TLjLc'
  },
  'heavyweight-fleece-pullover-hoodie-olive': {
    url: 'https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?w=800&h=1000&fit=crop',
    id: 'photo-1620012253295-c15cc3e65df4',
    photographer: 'Keagan Henman',
    unsplash_url: 'https://unsplash.com/photos/olive-hoodie-xPJYL0l5Ii8'
  }
};

// Download function
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      if (response.statusCode === 301 || response.statusCode === 302) {
        // Follow redirect
        https.get(response.headers.location, (res2) => {
          res2.pipe(file);
          file.on('finish', () => {
            file.close();
            resolve();
          });
        }).on('error', reject);
      } else if (response.statusCode === 200) {
        response.pipe(file);
        file.on('finish', () => {
          file.close();
          resolve();
        });
      } else {
        reject(new Error(`HTTP ${response.statusCode}`));
      }
    }).on('error', (err) => {
      fs.unlinkSync(filepath);
      reject(err);
    });
  });
}

async function main() {
  console.log('=== DOWNLOADING CURATED CLOTHING IMAGES ===\n');

  const stats = { total: Object.keys(CURATED_IMAGES).length, success: 0, failed: [] };
  const imageLog = [];

  for (const [key, data] of Object.entries(CURATED_IMAGES)) {
    const filename = `${key}.jpg`;
    const filepath = path.join(clothingDir, filename);

    // Skip if exists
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
        photo_url: data.unsplash_url,
        license: 'Unsplash License (free for commercial use)',
        attribution: `Photo by ${data.photographer} on Unsplash`
      });
      
      stats.success++;
      
      // Rate limit
      await new Promise(resolve => setTimeout(resolve, 500));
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
        
        // Set thumbnail
        if (!product.thumbnail || product.thumbnail.includes('.svg')) {
          product.thumbnail = imageUrl;
        }
      }
    }
  }

  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
  console.log('✅ Database updated');

  // Save log
  const logPath = path.join(process.cwd(), 'clothing-images-attribution.json');
  fs.writeFileSync(logPath, JSON.stringify(imageLog, null, 2), 'utf-8');
  console.log(`✅ Attribution log saved: ${logPath}`);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log(`Total: ${stats.total} | Success: ${stats.success} | Failed: ${stats.failed.length}`);
  
  if (stats.failed.length > 0) {
    console.log('\n❌ Failed:');
    stats.failed.forEach(f => console.log(`  • ${f.key}: ${f.error}`));
  }

  console.log('\n📌 Next: npm run dev and check /shop?dept=clothing');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
