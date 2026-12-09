#!/usr/bin/env node
/**
 * Replace SVG placeholder clothing images with real product photos
 * Downloads from Unsplash API (free, commercial-use)
 * 
 * Setup:
 * 1. Get free Unsplash API key: https://unsplash.com/developers
 * 2. Set environment variable: UNSPLASH_ACCESS_KEY=your_key_here
 * 3. Run: node scripts/replaceClothingImages.mjs
 */

import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UNSPLASH_ACCESS_KEY = process.env.UNSPLASH_ACCESS_KEY;
const DRY_RUN = process.argv.includes('--dry-run');

if (!UNSPLASH_ACCESS_KEY && !DRY_RUN) {
  console.error('❌ UNSPLASH_ACCESS_KEY environment variable not set!');
  console.error('Get a free key from: https://unsplash.com/developers');
  console.error('Then run: UNSPLASH_ACCESS_KEY=your_key node scripts/replaceClothingImages.mjs');
  process.exit(1);
}

const dbPath = path.join(process.cwd(), 'data', 'db.json');
const clothingDir = path.join(process.cwd(), 'public', 'images', 'clothing');

// Ensure clothing directory exists
if (!fs.existsSync(clothingDir)) {
  fs.mkdirSync(clothingDir, { recursive: true });
  console.log('✅ Created directory: public/images/clothing/');
}

// Image search queries for each product type and color
const IMAGE_QUERIES = {
  'mens-round-neck-tshirt': {
    white: 'white mens t-shirt plain product photography',
    black: 'black mens t-shirt plain product photography'
  },
  'mens-polo-shirt': {
    navy: 'navy blue mens polo shirt product photography',
    maroon: 'maroon mens polo shirt product photography'
  },
  'mens-casual-linen-shirt': {
    'off-white': 'beige mens linen shirt product photography',
    'sky-blue': 'light blue mens linen shirt product photography'
  },
  'mens-formal-dress-shirt': {
    white: 'white mens dress shirt formal product photography',
    'light-blue': 'light blue mens dress shirt product photography'
  },
  'mens-slim-fit-jeans': {
    'dark-blue': 'dark blue mens jeans denim product photography',
    black: 'black mens jeans denim product photography'
  },
  'mens-chino-trousers': {
    khaki: 'khaki mens chino pants product photography',
    olive: 'olive green mens chino pants product photography'
  },
  'womens-casual-top-blouse': {
    white: 'white womens blouse top product photography',
    'blush-pink': 'pink womens blouse top product photography'
  },
  'womens-a-line-skirt': {
    black: 'black womens a-line skirt product photography',
    multicolour: 'floral print womens skirt product photography'
  },
  'womens-palazzo-wide-leg-trousers': {
    black: 'black womens palazzo pants wide leg product photography',
    navy: 'navy blue womens palazzo pants product photography'
  },
  'womens-casual-wrap-dress': {
    multicolour: 'floral wrap dress womens product photography',
    black: 'black wrap dress womens product photography'
  },
  'wool-blend-crew-neck-sweater': {
    'forest-green': 'green mens crew neck sweater product photography',
    navy: 'navy blue mens sweater product photography'
  },
  'fleece-lined-zip-up-hoodie': {
    black: 'black mens zip hoodie product photography',
    charcoal: 'grey mens zip hoodie product photography',
    navy: 'navy blue mens zip hoodie product photography'
  },
  'mens-wool-blend-overcoat': {
    charcoal: 'charcoal grey mens wool coat product photography',
    camel: 'camel tan mens wool coat product photography'
  },
  'puffer-down-jacket-unisex': {
    black: 'black puffer jacket product photography',
    navy: 'navy blue puffer jacket product photography'
  },
  'sports-track-suit': {
    black: 'black sports tracksuit athletic product photography',
    'navy-blue': 'navy blue sports tracksuit product photography'
  },
  'womens-high-waist-gym-leggings': {
    black: 'black womens gym leggings athletic product photography',
    navy: 'navy blue womens gym leggings product photography'
  },
  'tailored-cotton-oxford-shirt': {
    white: 'white mens oxford shirt formal product photography',
    navy: 'navy blue mens oxford shirt product photography'
  },
  'heavyweight-fleece-pullover-hoodie': {
    charcoal: 'charcoal grey mens pullover hoodie product photography',
    olive: 'olive green mens pullover hoodie product photography'
  }
};

// Download image from URL
function downloadImage(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlinkSync(filepath);
      reject(err);
    });
  });
}

// Search Unsplash for image
async function searchUnsplash(query, orientation = 'portrait') {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=${orientation}&per_page=1`;
  
  return new Promise((resolve, reject) => {
    https.get(url, {
      headers: {
        'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}`
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.results && json.results.length > 0) {
            const photo = json.results[0];
            resolve({
              url: photo.urls.regular,
              downloadUrl: photo.links.download_location,
              author: photo.user.name,
              authorUrl: photo.user.links.html,
              photoUrl: photo.links.html
            });
          } else {
            reject(new Error('No results found'));
          }
        } catch (err) {
          reject(err);
        }
      });
    }).on('error', reject);
  });
}

// Trigger download (required by Unsplash API terms)
async function triggerDownload(downloadUrl) {
  return new Promise((resolve) => {
    https.get(downloadUrl, {
      headers: {
        'Authorization': `Client-ID ${UNSPLASH_ACCESS_KEY}`
      }
    }, () => resolve()).on('error', () => resolve());
  });
}

// Normalize color for filename
function normalizeColor(color) {
  return color.toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

async function main() {
  console.log('=== CLOTHING IMAGE REPLACEMENT ===\n');
  console.log(`Mode: ${DRY_RUN ? '🔍 DRY RUN' : '📥 DOWNLOAD'}\n`);

  const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
  const clothingProducts = db.products.filter(p => p.departmentId === 'dept-clothing');

  const stats = {
    total: 0,
    downloaded: 0,
    skipped: 0,
    failed: []
  };

  const imageLog = [];

  for (const product of clothingProducts) {
    const queries = IMAGE_QUERIES[product.slug];
    if (!queries) {
      console.log(`⚠️  No query defined for: ${product.name} (${product.slug})`);
      continue;
    }

    console.log(`\n📦 ${product.name}`);
    
    const colorVariants = [...new Set(product.variants.map(v => v.color))];
    
    for (const color of colorVariants) {
      if (!color) continue;
      
      const colorKey = normalizeColor(color);
      const query = queries[colorKey];
      
      if (!query) {
        console.log(`  ⚠️  ${color}: No query defined`);
        continue;
      }

      stats.total++;
      
      const filename = `${product.slug}-${colorKey}.jpg`;
      const filepath = path.join(clothingDir, filename);
      
      // Skip if file already exists
      if (fs.existsSync(filepath) && !process.argv.includes('--force')) {
        console.log(`  ⏭️  ${color}: Already exists (${filename})`);
        stats.skipped++;
        continue;
      }

      if (DRY_RUN) {
        console.log(`  🔍 ${color}: Would search "${query}"`);
        continue;
      }

      try {
        console.log(`  🔍 ${color}: Searching "${query}"...`);
        const result = await searchUnsplash(query, 'portrait');
        
        console.log(`  📥 Downloading from ${result.author}...`);
        await downloadImage(result.url, filepath);
        await triggerDownload(result.downloadUrl);
        
        console.log(`  ✅ ${color}: Saved as ${filename}`);
        
        // Update database
        const imageUrl = `/images/clothing/${filename}`;
        const variantsForColor = product.variants.filter(v => v.color === color);
        for (const variant of variantsForColor) {
          variant.images = [imageUrl, imageUrl, imageUrl, imageUrl]; // 4 copies for now
        }
        
        // Set product thumbnail to first variant's first image
        if (!product.thumbnail || product.thumbnail.includes('.svg')) {
          product.thumbnail = imageUrl;
        }
        
        imageLog.push({
          product: product.name,
          color,
          file: filename,
          source: 'Unsplash',
          author: result.author,
          authorUrl: result.authorUrl,
          photoUrl: result.photoUrl,
          license: 'Unsplash License (free for commercial use)'
        });
        
        stats.downloaded++;
        
        // Rate limit: wait 1 second between requests
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (err) {
        console.log(`  ❌ ${color}: ${err.message}`);
        stats.failed.push({ product: product.name, color, error: err.message });
      }
    }
  }

  // Save updated database
  if (!DRY_RUN && stats.downloaded > 0) {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
    console.log(`\n✅ Database updated: ${dbPath}`);
  }

  // Save image log
  if (imageLog.length > 0) {
    const logPath = path.join(process.cwd(), 'clothing-images-log.json');
    fs.writeFileSync(logPath, JSON.stringify(imageLog, null, 2), 'utf-8');
    console.log(`✅ Image log saved: ${logPath}`);
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('=== SUMMARY ===');
  console.log('='.repeat(60));
  console.log(`Total color variants: ${stats.total}`);
  console.log(`Downloaded: ${stats.downloaded}`);
  console.log(`Skipped (exists): ${stats.skipped}`);
  console.log(`Failed: ${stats.failed.length}`);

  if (stats.failed.length > 0) {
    console.log('\n❌ Failed downloads:');
    stats.failed.forEach(f => {
      console.log(`  • ${f.product} (${f.color}): ${f.error}`);
    });
  }

  if (DRY_RUN) {
    console.log('\n🔍 DRY RUN complete. Run without --dry-run to download images.');
  } else {
    console.log('\n📌 Next steps:');
    console.log('  1. Run: npm run dev');
    console.log('  2. Check: http://localhost:3000/shop?dept=clothing');
    console.log('  3. Verify images display correctly');
  }

  // Print attribution table
  if (imageLog.length > 0) {
    console.log('\n' + '='.repeat(80));
    console.log('=== IMAGE ATTRIBUTION (Required by Unsplash Terms) ===');
    console.log('='.repeat(80));
    console.log('Product'.padEnd(40) + 'Color'.padEnd(15) + 'Photographer');
    console.log('-'.repeat(80));
    imageLog.forEach(log => {
      console.log(
        log.product.padEnd(40) +
        log.color.padEnd(15) +
        log.author
      );
    });
    console.log('\nFull attribution details saved to: clothing-images-log.json');
  }
}

main().catch(err => {
  console.error('\n❌ Fatal error:', err);
  process.exit(1);
});
