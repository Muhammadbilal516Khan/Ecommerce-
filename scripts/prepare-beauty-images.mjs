import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const BRAIN = 'C:/Users/HP/.gemini/antigravity/brain/4218e6e3-4eb0-4b68-b8d6-e60cf364eb77';
const CAND = path.join(BRAIN, 'scratch', 'beauty-candidates');
const PEXELS_LOCAL = path.resolve('public/images/products/beauty');
const OUT_DIR = path.resolve('public/images/catalog');
const MANIFEST_PATH = path.resolve('data/catalog-image-manifest.json');
const SPEC_PATH = path.resolve('data/catalog-420/beauty-personal-care.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

// Every entry below was visually inspected via read_file before inclusion.
// Items without an unmistakable, watermark-free match are intentionally omitted
// and recorded as status: "missing" in the manifest.
const VERIFIED_SOURCES = {
  'face-wash': {
    src: path.join(BRAIN, 'face_wash_product_1796724783926.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'moisturizer-cream': {
    src: path.join(BRAIN, 'moisturizer_cream_product_1796724799087.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'sunscreen-lotion': {
    src: path.join(BRAIN, 'sunscreen_lotion_studio_1796724708837.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'vitamin-c-serum': {
    src: path.join(BRAIN, 'vitamin_c_serum_studio_1796724718427.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'hair-shampoo': {
    src: path.join(BRAIN, 'hair_shampoo_studio_1796724728407.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'hair-conditioner': {
    src: path.join(BRAIN, 'hair_conditioner_product_1796724811250.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'hair-oil': {
    src: path.join(PEXELS_LOCAL, 'np-beauty-personal-care-010.jpg'),
    sourceType: 'pexels',
    sourceDetail: 'https://www.pexels.com/photo/4041389/',
    license: 'Pexels License (free for commercial use)',
  },
  'body-lotion': {
    src: path.join(BRAIN, 'product_body_lotion_1796724782912.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'body-wash': {
    src: path.join(BRAIN, 'product_body_wash_1796724794335.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'face-toner': {
    src: path.join(BRAIN, 'product_face_toner_1796724806993.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'makeup-foundation': {
    src: path.join(CAND, 'mascara_2.jpg'),
    sourceType: 'pexels',
    sourceDetail: 'https://www.pexels.com/photo/2688991/',
    license: 'Pexels License (free for commercial use)',
  },
  'concealer': {
    src: path.join(BRAIN, 'concealer_product_v2_1796724868371.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'lipstick': {
    src: path.join(CAND, 'lipstick_2.jpg'),
    sourceType: 'pexels',
    sourceDetail: 'https://www.pexels.com/photo/2533266/',
    license: 'Pexels License (free for commercial use)',
  },
  'lip-gloss': {
    src: path.join(PEXELS_LOCAL, 'np-beauty-personal-care-012.jpg'),
    sourceType: 'pexels',
    sourceDetail: 'https://www.pexels.com/photo/3373740/',
    license: 'Pexels License (free for commercial use)',
  },
  'mascara': {
    src: path.join(PEXELS_LOCAL, 'np-beauty-personal-care-006.jpg'),
    sourceType: 'pexels',
    sourceDetail: 'https://www.pexels.com/photo/2697787/',
    license: 'Pexels License (free for commercial use)',
  },
  'eyeliner': {
    src: path.join(CAND, 'foundation_1.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1631214524020-7e18db9a8f92',
    license: 'Unsplash License (free for commercial use)',
  },
  'nail-polish': {
    src: path.join(BRAIN, 'nail_polish_17_1796724867007.jpg'),
    sourceType: 'ai-generated',
    sourceDetail: 'Antigravity Image Generator (studio product photograph)',
    license: 'AI-generated (commercial use permitted)',
  },
  'face-scrub': {
    src: path.join(CAND, 'foundation_2.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1599305090598-fe179d501227',
    license: 'Unsplash License (free for commercial use)',
  },
  'face-mask': {
    src: path.join(CAND, 'facemask_1.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1596755389378-c31d21fd1273',
    license: 'Unsplash License (free for commercial use)',
  },
  'hand-cream': {
    src: path.join(PEXELS_LOCAL, 'np-beauty-personal-care-007.jpg'),
    sourceType: 'pexels',
    sourceDetail: 'https://www.pexels.com/photo/3762875/',
    license: 'Pexels License (free for commercial use)',
  },
  'perfume': {
    src: path.join(CAND, 'perfume_1.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1541643600914-78b084683601',
    license: 'Unsplash License (free for commercial use)',
  },
  'hair-dryer': {
    src: path.join(CAND, 'hairdryer_1.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1522338140262-f46f5913618a',
    license: 'Unsplash License (free for commercial use)',
  },
  'makeup-brush-set': {
    src: path.join(CAND, 'mascara_1.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1631214500115-598fc2cb8d2d',
    license: 'Unsplash License (free for commercial use)',
  },
  'beard-oil': {
    src: path.join(CAND, 'beardoil_2.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108',
    license: 'Unsplash License (free for commercial use)',
  },
  'shaving-cream': {
    src: path.join(BRAIN, 'scratch', 'test_shaving.jpg'),
    sourceType: 'unsplash',
    sourceDetail: 'https://images.unsplash.com/photo-1510711070725-068a3a878a99',
    license: 'Unsplash License (free for commercial use)',
  },
  'beauty-gift-set': {
    src: path.join(PEXELS_LOCAL, 'np-beauty-personal-care-004.jpg'),
    sourceType: 'pexels',
    sourceDetail: 'https://www.pexels.com/photo/3785147/',
    license: 'Pexels License (free for commercial use)',
  },
};

async function computeDHash(filePath) {
  const { data } = await sharp(filePath)
    .grayscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let bits = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      bits += data[y * 9 + x] > data[y * 9 + x + 1] ? '1' : '0';
    }
  }
  return BigInt(`0b${bits}`).toString(16).padStart(16, '0');
}

async function main() {
  const spec = JSON.parse(fs.readFileSync(SPEC_PATH, 'utf8'));
  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
    : { generatedAt: new Date().toISOString(), entries: {} };

  let processed = 0;
  const missing = [];

  for (const item of spec.products) {
    const fileName = `${spec.categorySlug}_${item.productSlug}.webp`;
    const relPath = `/images/catalog/${fileName}`;
    const destPath = path.join(OUT_DIR, fileName);
    const key = `${spec.categorySlug}/${item.productSlug}`;
    const entry = VERIFIED_SOURCES[item.productSlug];

    if (!entry || !fs.existsSync(entry.src)) {
      missing.push(item.name);
      manifest.entries[key] = {
        categorySlug: spec.categorySlug,
        productName: item.name,
        productSlug: item.productSlug,
        slug: `${spec.categorySlug}-${item.productSlug}`,
        fileName,
        imagePath: null,
        status: 'missing',
        sourceType: 'missing',
        sourceDetail: null,
        license: null,
        visuallyVerified: false,
      };
      continue;
    }

    await sharp(entry.src)
      .resize(800, 800, {
        fit: 'cover',
        position: 'centre',
        background: { r: 247, g: 245, b: 240, alpha: 1 },
      })
      .webp({ quality: 88 })
      .toFile(destPath);

    const sha256 = crypto.createHash('sha256').update(fs.readFileSync(destPath)).digest('hex');
    const dhash = await computeDHash(destPath);
    const meta = await sharp(destPath).metadata();

    manifest.entries[key] = {
      categorySlug: spec.categorySlug,
      productName: item.name,
      productSlug: item.productSlug,
      slug: `${spec.categorySlug}-${item.productSlug}`,
      fileName,
      imagePath: relPath,
      status: 'verified',
      sourceType: entry.sourceType,
      sourceDetail: entry.sourceDetail,
      license: entry.license,
      width: meta.width,
      height: meta.height,
      format: meta.format,
      sha256,
      dhash,
      visuallyVerified: true,
    };
    processed++;
  }

  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ processed, missingCount: missing.length, missing }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
