/**
 * inject-new-products.mjs
 * Reads data/db.json, adds products for the 13 new departments (idempotent),
 * and writes the updated db.json.  Run with: node scripts/inject-new-products.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));

// helper – skip if product id already exists
function addProduct(p) {
  if (!db.products.find(x => x.id === p.id)) {
    db.products.push(p);
  }
}

const now = new Date().toISOString();

// ─────────────────────────────────────────────
// BEAUTY & PERSONAL CARE  (dept-beauty)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-face-wash', skuCode: 'BTY-FCW-01', departmentId: 'dept-beauty', categoryId: 'cat-skincare',
  name: 'Neutrogena Oil-Free Face Wash', slug: 'neutrogena-oil-free-face-wash',
  brand: 'Neutrogena',
  description: 'Gentle daily face wash that removes oil, dirt and makeup without over-drying. Dermatologist-tested and fragrance-free.',
  basePrice: 1200, salePrice: 980, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 91,
  tags: ['face wash', 'skincare', 'oily skin', 'neutrogena'], searchTerms: 'face wash oil free neutrogena skincare cleanser',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'Oily / Combination', ingredients: 'Salicylic Acid, Glycerin' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-fcw-200ml', productId: 'prod-face-wash', variantCode: 'BTY-FCW-200', title: '200 ml', unit: 'bottle', packSize: '200 ml', price: 1200, salePrice: 980, stockQty: 35, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-sunscreen', skuCode: 'BTY-SUN-01', departmentId: 'dept-beauty', categoryId: 'cat-skincare',
  name: 'SPF 50 Sunscreen Lotion', slug: 'spf-50-sunscreen-lotion',
  brand: 'Lotus Herbals',
  description: 'Broad-spectrum SPF 50 PA+++ sunscreen. Lightweight, non-greasy formula — protects against UVA/UVB rays. Daily use.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 88,
  tags: ['sunscreen', 'spf', 'skincare', 'sun protection'], searchTerms: 'sunscreen spf 50 sun protection lotion face body',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'All skin types', ingredients: 'Zinc Oxide, Titanium Dioxide' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 32, reviews: [],
  variants: [
    { id: 'var-sun-100ml', productId: 'prod-sunscreen', variantCode: 'BTY-SUN-100', title: '100 ml Tube', unit: 'bottle', price: 1800, salePrice: 1500, stockQty: 28, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-moisturiser', skuCode: 'BTY-MST-01', departmentId: 'dept-beauty', categoryId: 'cat-skincare',
  name: 'Nivea Soft Moisturising Cream', slug: 'nivea-soft-moisturising-cream',
  brand: 'Nivea',
  description: 'Lightweight moisturising cream with Jojoba oil and Vitamin E. Absorbs quickly, leaves skin soft and hydrated.',
  basePrice: 950, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 93,
  tags: ['moisturiser', 'nivea', 'skincare', 'cream'], searchTerms: 'moisturiser nivea cream jojoba vitamin E skin',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'All skin types', ingredients: 'Jojoba Oil, Vitamin E' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 70, reviews: [],
  variants: [
    { id: 'var-mst-200ml', productId: 'prod-moisturiser', variantCode: 'BTY-MST-200', title: '200 ml Jar', unit: 'bottle', price: 950, salePrice: null, stockQty: 50, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-lipstick', skuCode: 'BTY-LPS-01', departmentId: 'dept-beauty', categoryId: 'cat-makeup',
  name: 'Matte Lipstick', slug: 'matte-lipstick',
  brand: 'Medora',
  description: 'Long-wearing matte lipstick in a range of bold and nude shades. Creamy formula that does not dry lips.',
  basePrice: 650, salePrice: 550, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 87,
  tags: ['lipstick', 'makeup', 'matte', 'medora'], searchTerms: 'lipstick matte makeup medora lip color',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'All', ingredients: 'Vitamin E, Jojoba Oil' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-lps-red', productId: 'prod-lipstick', variantCode: 'BTY-LPS-RED', title: 'Classic Red', color: 'Red', unit: 'piece', price: 650, salePrice: 550, stockQty: 30, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-lps-nude', productId: 'prod-lipstick', variantCode: 'BTY-LPS-NUD', title: 'Nude Beige', color: 'Nude', unit: 'piece', price: 650, salePrice: 550, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-lps-pink', productId: 'prod-lipstick', variantCode: 'BTY-LPS-PNK', title: 'Rose Pink', color: 'Pink', unit: 'piece', price: 650, salePrice: 550, stockQty: 20, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-foundation', skuCode: 'BTY-FND-01', departmentId: 'dept-beauty', categoryId: 'cat-makeup',
  name: 'Full-Coverage Foundation', slug: 'full-coverage-foundation',
  brand: 'Revlon',
  description: 'Buildable full-coverage liquid foundation with SPF 20. Available in 6 shades matching South Asian skin tones.',
  basePrice: 2200, salePrice: 1800, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 82,
  tags: ['foundation', 'makeup', 'revlon', 'coverage'], searchTerms: 'foundation makeup revlon full coverage liquid face',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'All', ingredients: 'SPF 20, Hyaluronic Acid' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 28, reviews: [],
  variants: [
    { id: 'var-fnd-ivory', productId: 'prod-foundation', variantCode: 'BTY-FND-IVR', title: 'Ivory', color: 'Ivory', unit: 'piece', price: 2200, salePrice: 1800, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-fnd-beige', productId: 'prod-foundation', variantCode: 'BTY-FND-BGE', title: 'Warm Beige', color: 'Beige', unit: 'piece', price: 2200, salePrice: 1800, stockQty: 20, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-kajal', skuCode: 'BTY-KJL-01', departmentId: 'dept-beauty', categoryId: 'cat-makeup',
  name: 'Kajal Eyeliner Pencil', slug: 'kajal-eyeliner-pencil',
  brand: 'Maybelline',
  description: 'Smooth-glide kajal eyeliner with smudge-proof, waterproof formula. Intense black pigment lasts all day.',
  basePrice: 480, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['kajal', 'eyeliner', 'makeup', 'eyes'], searchTerms: 'kajal eyeliner eyes makeup black maybelline waterproof',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'All', ingredients: 'Carbon Black Pigment' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 65, reviews: [],
  variants: [
    { id: 'var-kjl-blk', productId: 'prod-kajal', variantCode: 'BTY-KJL-BLK', title: 'Intense Black', color: 'Black', unit: 'piece', price: 480, salePrice: null, stockQty: 60, reservedQty: 0, lowStockThreshold: 10, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-hair-shampoo', skuCode: 'BTY-HSH-01', departmentId: 'dept-beauty', categoryId: 'cat-haircare',
  name: 'Pantene Pro-V Shampoo', slug: 'pantene-pro-v-shampoo',
  brand: 'Pantene',
  description: 'Strengthening shampoo with Pro-Vitamin formula. Reduces breakage and leaves hair shiny and manageable.',
  basePrice: 950, salePrice: 850, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 89,
  tags: ['shampoo', 'pantene', 'haircare', 'pro-v'], searchTerms: 'pantene shampoo hair pro vitamin strengthen shine',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'All hair types', ingredients: 'Pro-Vitamin B5, Keratin' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 72, reviews: [],
  variants: [
    { id: 'var-hsh-400ml', productId: 'prod-hair-shampoo', variantCode: 'BTY-HSH-400', title: '400 ml', unit: 'bottle', price: 950, salePrice: 850, stockQty: 40, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-hair-oil', skuCode: 'BTY-HOL-01', departmentId: 'dept-beauty', categoryId: 'cat-haircare',
  name: 'Coconut Hair Oil', slug: 'coconut-hair-oil',
  brand: 'Vatika',
  description: 'Pure coconut oil enriched with Henna and Amla. Nourishes hair roots, prevents hair fall and adds shine.',
  basePrice: 580, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['hair oil', 'coconut', 'vatika', 'nourishment'], searchTerms: 'coconut hair oil vatika amla henna nourish hair fall',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'All hair types', ingredients: 'Coconut Oil, Henna, Amla' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 50, reviews: [],
  variants: [
    { id: 'var-hol-300ml', productId: 'prod-hair-oil', variantCode: 'BTY-HOL-300', title: '300 ml', unit: 'bottle', price: 580, salePrice: null, stockQty: 35, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-perfume', skuCode: 'BTY-PRM-01', departmentId: 'dept-beauty', categoryId: 'cat-fragrance',
  name: "J. Perfume – Éclat (Women's)", slug: 'j-perfume-eclat-women',
  brand: 'J. Junaid Jamshed',
  description: "Floral-woody fragrance for women by J. Junaid Jamshed. Top notes: Bergamot, Rose; Base: Musk, Sandalwood. Long-lasting.",
  basePrice: 2800, salePrice: 2400, status: 'active', isFeatured: true, isNewArrival: true, promoEligible: true, popularityScore: 88,
  tags: ['perfume', 'fragrance', 'women', 'j junaid'], searchTerms: 'perfume fragrance women floral woody j junaid jamshed',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'N/A', ingredients: 'Bergamot, Rose, Musk, Sandalwood' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-prm-50ml', productId: 'prod-perfume', variantCode: 'BTY-PRM-50', title: '50 ml EDP', unit: 'bottle', price: 2800, salePrice: 2400, stockQty: 20, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-mens-perfume', skuCode: 'BTY-MPR-01', departmentId: 'dept-beauty', categoryId: 'cat-fragrance',
  name: "Al-Haramain Amber Oud (Men's)", slug: 'al-haramain-amber-oud-men',
  brand: 'Al-Haramain',
  description: "Oriental-woody fragrance for men. Notes of Amber, Oud and Vanilla. Rich, long-lasting and luxurious.",
  basePrice: 3500, salePrice: 2900, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 85,
  tags: ['perfume', 'oud', 'men', 'al-haramain'], searchTerms: 'perfume oud amber men arabic fragrance oriental',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { skin_type: 'N/A', ingredients: 'Amber, Oud, Vanilla' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.8, ratingCount: 45, reviews: [],
  variants: [
    { id: 'var-mpr-60ml', productId: 'prod-mens-perfume', variantCode: 'BTY-MPR-60', title: '60 ml EDP', unit: 'bottle', price: 3500, salePrice: 2900, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// HEALTH & WELLNESS  (dept-health)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-thermometer', skuCode: 'HLT-THM-01', departmentId: 'dept-health', categoryId: 'cat-medical-devices',
  name: 'Digital Thermometer', slug: 'digital-thermometer',
  brand: 'Microlife',
  description: 'Clinical digital thermometer with 60-second reading, beep alarm and °C/°F switch. For oral, rectal or underarm use.',
  basePrice: 1200, salePrice: 980, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['thermometer', 'digital', 'health', 'fever'], searchTerms: 'thermometer digital fever temperature health medical',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: 'Oral/Rectal/Underarm', certifications: 'CE, ISO 13485' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 40, reviews: [],
  variants: [
    { id: 'var-thm-std', productId: 'prod-thermometer', variantCode: 'HLT-THM-STD', title: 'Digital Thermometer', unit: 'piece', price: 1200, salePrice: 980, stockQty: 30, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-bp-monitor', skuCode: 'HLT-BPM-01', departmentId: 'dept-health', categoryId: 'cat-medical-devices',
  name: 'Automatic Blood Pressure Monitor', slug: 'automatic-blood-pressure-monitor',
  brand: 'Omron',
  description: 'Clinically validated upper-arm BP monitor with large LCD display, irregular heartbeat indicator and 60-reading memory.',
  basePrice: 7500, salePrice: 6500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 92,
  tags: ['bp monitor', 'blood pressure', 'omron', 'health'], searchTerms: 'blood pressure monitor omron bp automatic health device',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: 'Upper arm', certifications: 'CE, FDA Cleared' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.8, ratingCount: 65, reviews: [],
  variants: [
    { id: 'var-bpm-m3', productId: 'prod-bp-monitor', variantCode: 'HLT-BPM-M3', title: 'Omron M3 HEM-7154', unit: 'piece', price: 7500, salePrice: 6500, stockQty: 18, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-pulse-oximeter', skuCode: 'HLT-POX-01', departmentId: 'dept-health', categoryId: 'cat-medical-devices',
  name: 'Pulse Oximeter', slug: 'pulse-oximeter',
  brand: 'Contec',
  description: 'Fingertip pulse oximeter measuring SpO2 and pulse rate. OLED display, one-button operation and low battery alert.',
  basePrice: 2200, salePrice: 1800, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 85,
  tags: ['pulse oximeter', 'spo2', 'health', 'oxygen'], searchTerms: 'pulse oximeter spo2 oxygen saturation heart rate health',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: 'Fingertip', certifications: 'CE' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-pox-std', productId: 'prod-pulse-oximeter', variantCode: 'HLT-POX-STD', title: 'Fingertip Oximeter', unit: 'piece', price: 2200, salePrice: 1800, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-first-aid-kit', skuCode: 'HLT-FAK-01', departmentId: 'dept-health', categoryId: 'cat-first-aid',
  name: 'First Aid Kit (50-Piece)', slug: 'first-aid-kit-50-piece',
  brand: 'Johnson & Johnson',
  description: '50-piece comprehensive first aid kit with bandages, gauze, antiseptic wipes, tweezers and CPR guide. Ideal for home and travel.',
  basePrice: 2500, salePrice: 2100, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['first aid', 'kit', 'emergency', 'health'], searchTerms: 'first aid kit emergency bandage medical home travel',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: 'Home / Travel', certifications: 'FDA Approved components' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 52, reviews: [],
  variants: [
    { id: 'var-fak-50pc', productId: 'prod-first-aid-kit', variantCode: 'HLT-FAK-50', title: '50-Piece Kit', unit: 'piece', price: 2500, salePrice: 2100, stockQty: 22, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-bandages', skuCode: 'HLT-BND-01', departmentId: 'dept-health', categoryId: 'cat-first-aid',
  name: 'Adhesive Bandages (100-Pack)', slug: 'adhesive-bandages-100-pack',
  brand: 'Band-Aid',
  description: 'Flexible fabric adhesive bandages in assorted sizes. Sterile and individually wrapped — perfect for cuts and scrapes.',
  basePrice: 680, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['bandage', 'plaster', 'first aid', 'wound'], searchTerms: 'bandage plaster adhesive wound first aid scrape',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: 'Wound care', certifications: 'Sterile' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 30, reviews: [],
  variants: [
    { id: 'var-bnd-100', productId: 'prod-bandages', variantCode: 'HLT-BND-100', title: '100-Pack Assorted', unit: 'pack', price: 680, salePrice: null, stockQty: 40, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-omega3', skuCode: 'HLT-OMG-01', departmentId: 'dept-health', categoryId: 'cat-supplements',
  name: 'Omega-3 Fish Oil Capsules', slug: 'omega-3-fish-oil-capsules',
  brand: 'Healthy Origins',
  description: 'High-potency Omega-3 fish oil with 1000 mg EPA/DHA per capsule. Supports heart, brain and joint health.',
  basePrice: 2800, salePrice: 2400, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 80,
  tags: ['omega 3', 'fish oil', 'supplement', 'health'], searchTerms: 'omega 3 fish oil epa dha capsule supplement heart brain',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: '2 capsules daily with food', certifications: 'GMP Certified' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 25, reviews: [],
  variants: [
    { id: 'var-omg-90cap', productId: 'prod-omega3', variantCode: 'HLT-OMG-90', title: '90 Capsules', unit: 'piece', price: 2800, salePrice: 2400, stockQty: 20, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-vitamin-c', skuCode: 'HLT-VTC-01', departmentId: 'dept-health', categoryId: 'cat-supplements',
  name: 'Vitamin C 1000 mg Effervescent Tablets', slug: 'vitamin-c-1000mg-effervescent',
  brand: 'Redoxon',
  description: 'Effervescent Vitamin C 1000 mg tablets. Dissolve in water for a refreshing orange-flavoured immunity boost.',
  basePrice: 1200, salePrice: 980, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 86,
  tags: ['vitamin c', 'supplement', 'immunity', 'redoxon'], searchTerms: 'vitamin c 1000mg effervescent immunity supplement orange',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: '1 tablet daily in water', certifications: 'GMP Certified' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-vtc-30tab', productId: 'prod-vitamin-c', variantCode: 'HLT-VTC-30', title: '30 Tablets (Orange)', unit: 'pack', price: 1200, salePrice: 980, stockQty: 35, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-glucometer', skuCode: 'HLT-GLM-01', departmentId: 'dept-health', categoryId: 'cat-medical-devices',
  name: 'Accu-Chek Glucometer Kit', slug: 'accu-chek-glucometer-kit',
  brand: 'Accu-Chek',
  description: 'Blood glucose monitoring system with 50 test strips, lancing device and carrying case. Fast 4-second results.',
  basePrice: 4500, salePrice: 3900, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['glucometer', 'blood sugar', 'diabetes', 'accu-chek'], searchTerms: 'glucometer blood glucose sugar diabetes accu chek monitor',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { usage: 'Fingertip blood sample', certifications: 'CE, ISO 15197' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 58, reviews: [],
  variants: [
    { id: 'var-glm-kit', productId: 'prod-glucometer', variantCode: 'HLT-GLM-KIT', title: 'Complete Kit + 50 Strips', unit: 'piece', price: 4500, salePrice: 3900, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// MOBILES & ACCESSORIES  (dept-mobiles)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-samsung-a55', skuCode: 'MOB-SA55-01', departmentId: 'dept-mobiles', categoryId: 'cat-smartphones',
  name: 'Samsung Galaxy A55 5G', slug: 'samsung-galaxy-a55-5g',
  brand: 'Samsung',
  description: 'Samsung Galaxy A55 5G with 6.6" Super AMOLED display, 50 MP triple camera, 5000 mAh battery and 256 GB storage.',
  basePrice: 95000, salePrice: 89000, status: 'active', isFeatured: true, isNewArrival: true, promoEligible: true, popularityScore: 93,
  tags: ['samsung', 'galaxy', 'smartphone', '5g'], searchTerms: 'samsung galaxy a55 5g smartphone android mobile phone',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { model: 'SM-A556', warranty: '1 Year Samsung Official Warranty', compatibility: 'Android 14' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 70, reviews: [],
  variants: [
    { id: 'var-sa55-blue', productId: 'prod-samsung-a55', variantCode: 'MOB-SA55-BLU', title: 'Awesome Ice Blue / 8+256 GB', color: 'Ice Blue', unit: 'piece', price: 95000, salePrice: 89000, stockQty: 12, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-sa55-black', productId: 'prod-samsung-a55', variantCode: 'MOB-SA55-BLK', title: 'Awesome Navy / 8+256 GB', color: 'Navy', unit: 'piece', price: 95000, salePrice: 89000, stockQty: 10, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-tecno-spark', skuCode: 'MOB-TSP-01', departmentId: 'dept-mobiles', categoryId: 'cat-smartphones',
  name: 'Tecno Spark 20 Pro', slug: 'tecno-spark-20-pro',
  brand: 'Tecno',
  description: 'Tecno Spark 20 Pro with 6.78" FHD+ display, 108 MP camera, 8 GB RAM, 256 GB storage and 5000 mAh battery.',
  basePrice: 48000, salePrice: 42000, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 85,
  tags: ['tecno', 'spark', 'smartphone', 'budget'], searchTerms: 'tecno spark 20 pro smartphone android budget phone',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { model: 'Spark 20 Pro', warranty: '1 Year Warranty', compatibility: 'Android 13' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 45, reviews: [],
  variants: [
    { id: 'var-tsp-gold', productId: 'prod-tecno-spark', variantCode: 'MOB-TSP-GLD', title: 'Magic Skin Gold / 8+256 GB', color: 'Gold', unit: 'piece', price: 48000, salePrice: 42000, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-fast-charger', skuCode: 'MOB-FCS-01', departmentId: 'dept-mobiles', categoryId: 'cat-phone-accessories',
  name: '65W GaN Fast Charger', slug: '65w-gan-fast-charger',
  brand: 'Baseus',
  description: 'Baseus 65W GaN USB-C fast charger. Compatible with laptops, iPhones and Android phones. Compact, foldable plug.',
  basePrice: 3500, salePrice: 2900, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['charger', '65w', 'gan', 'fast charge', 'baseus'], searchTerms: 'fast charger 65w gan usb-c baseus phone laptop',
  photos: [], thumbnail: '/images/products/elec-charger.jpg',
  customAttributes: { model: 'GaN5 65W', warranty: '1 Year', compatibility: 'USB-C PD / QC 3.0' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-fcs-white', productId: 'prod-fast-charger', variantCode: 'MOB-FCS-WHT', title: 'White', color: 'White', unit: 'piece', price: 3500, salePrice: 2900, stockQty: 30, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/elec-charger.jpg'] },
    { id: 'var-fcs-black', productId: 'prod-fast-charger', variantCode: 'MOB-FCS-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 3500, salePrice: 2900, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/elec-charger.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-phone-cover', skuCode: 'MOB-CVR-01', departmentId: 'dept-mobiles', categoryId: 'cat-phone-accessories',
  name: 'Transparent Silicone Phone Cover', slug: 'transparent-silicone-phone-cover',
  brand: 'OmniMart',
  description: 'Ultra-thin transparent TPU silicone back cover. Shock-absorbing corners, precise cutouts, anti-yellowing formula.',
  basePrice: 350, salePrice: 280, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['phone cover', 'case', 'transparent', 'silicone'], searchTerms: 'phone cover case transparent silicone tpu back cover mobile',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { model: 'Universal', warranty: 'N/A', compatibility: 'Samsung / iPhone / Vivo / Oppo' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 80, reviews: [],
  variants: [
    { id: 'var-cvr-s23', productId: 'prod-phone-cover', variantCode: 'MOB-CVR-S23', title: 'Samsung S23', unit: 'piece', price: 350, salePrice: 280, stockQty: 40, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-cvr-a55', productId: 'prod-phone-cover', variantCode: 'MOB-CVR-A55', title: 'Samsung A55', unit: 'piece', price: 350, salePrice: 280, stockQty: 35, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-usbc-cable', skuCode: 'MOB-UCB-01', departmentId: 'dept-mobiles', categoryId: 'cat-phone-accessories',
  name: 'USB-C to USB-C Cable 1.5m', slug: 'usb-c-to-usb-c-cable-1-5m',
  brand: 'Anker',
  description: 'Anker 60W braided USB-C cable. Fast data transfer (480 Mbps) and 60W power delivery. Durable braided nylon sheath.',
  basePrice: 1200, salePrice: 980, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['usb-c', 'cable', 'anker', 'charging'], searchTerms: 'usb c cable anker charging data transfer 60w fast',
  photos: [], thumbnail: '/images/products/elec-usbc.jpg',
  customAttributes: { model: 'A8187', warranty: '18 Months Anker Warranty', compatibility: 'USB-C devices' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 62, reviews: [],
  variants: [
    { id: 'var-ucb-blk', productId: 'prod-usbc-cable', variantCode: 'MOB-UCB-BLK', title: 'Black 1.5 m', color: 'Black', unit: 'piece', price: 1200, salePrice: 980, stockQty: 50, reservedQty: 0, lowStockThreshold: 10, status: 'active', images: ['/images/products/elec-usbc.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-powerbank-20k', skuCode: 'MOB-PB20-01', departmentId: 'dept-mobiles', categoryId: 'cat-powerbanks',
  name: 'Power Bank 20000 mAh', slug: 'power-bank-20000mah',
  brand: 'Baseus',
  description: 'Baseus 20000 mAh slim power bank with 22.5W fast charge, dual USB-A and USB-C ports. LCD battery indicator.',
  basePrice: 4800, salePrice: 4200, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['power bank', '20000mah', 'baseus', 'portable charger'], searchTerms: 'power bank 20000mah baseus portable charger fast charge',
  photos: [], thumbnail: '/images/products/elec-powerbank.jpg',
  customAttributes: { model: 'Baseus Adaman 2', warranty: '1 Year', compatibility: 'USB-A / USB-C' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-pb20-blk', productId: 'prod-powerbank-20k', variantCode: 'MOB-PB20-BLK', title: 'Black 20000 mAh', color: 'Black', unit: 'piece', price: 4800, salePrice: 4200, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/elec-powerbank.jpg'] },
    { id: 'var-pb20-wht', productId: 'prod-powerbank-20k', variantCode: 'MOB-PB20-WHT', title: 'White 20000 mAh', color: 'White', unit: 'piece', price: 4800, salePrice: 4200, stockQty: 15, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/elec-powerbank.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-screen-guard', skuCode: 'MOB-SCG-01', departmentId: 'dept-mobiles', categoryId: 'cat-phone-accessories',
  name: 'Tempered Glass Screen Protector', slug: 'tempered-glass-screen-protector',
  brand: 'OmniMart',
  description: '9H hardness tempered glass screen protector. Bubble-free installation, oleophobic coating and ultra-clear.',
  basePrice: 450, salePrice: 350, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 84,
  tags: ['screen protector', 'tempered glass', 'mobile', '9h'], searchTerms: 'screen protector tempered glass 9h mobile phone',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { model: 'Universal', warranty: 'N/A', compatibility: 'Multiple models' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 70, reviews: [],
  variants: [
    { id: 'var-scg-s23', productId: 'prod-screen-guard', variantCode: 'MOB-SCG-S23', title: 'Samsung S23', unit: 'piece', price: 450, salePrice: 350, stockQty: 45, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-scg-a55', productId: 'prod-screen-guard', variantCode: 'MOB-SCG-A55', title: 'Samsung A55', unit: 'piece', price: 450, salePrice: 350, stockQty: 40, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-earphones', skuCode: 'MOB-EAR-01', departmentId: 'dept-mobiles', categoryId: 'cat-phone-accessories',
  name: 'Wired Earphones with Mic', slug: 'wired-earphones-with-mic',
  brand: 'JBL',
  description: 'JBL T110 in-ear wired earphones with 1-button mic and remote. Pure bass sound and tangle-free flat cable.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['earphones', 'jbl', 'wired', 'in-ear'], searchTerms: 'earphones wired jbl in ear mic headset audio',
  photos: [], thumbnail: '/images/products/elec-earbuds.jpg',
  customAttributes: { model: 'JBL T110', warranty: '1 Year', compatibility: '3.5 mm Jack' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-ear-blk', productId: 'prod-earphones', variantCode: 'MOB-EAR-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 30, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/elec-earbuds.jpg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// COMPUTERS & ACCESSORIES  (dept-computers)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-hp-laptop', skuCode: 'CMP-HPL-01', departmentId: 'dept-computers', categoryId: 'cat-laptops',
  name: 'HP 15s Core i5 Laptop', slug: 'hp-15s-core-i5-laptop',
  brand: 'HP',
  description: 'HP 15s with Intel Core i5-1235U, 8 GB DDR4, 512 GB SSD, 15.6" FHD IPS display and Windows 11. Ideal for students and professionals.',
  basePrice: 115000, salePrice: 108000, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['laptop', 'hp', 'core i5', 'windows'], searchTerms: 'hp laptop core i5 windows 11 student professional 512gb ssd',
  photos: [], thumbnail: '/images/products/elec-business-laptop.jpg',
  customAttributes: { model: 'HP 15s-fy5006TU', specs: 'i5-1235U / 8 GB / 512 GB SSD', warranty: '1 Year HP International' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-hpl-silver', productId: 'prod-hp-laptop', variantCode: 'CMP-HPL-SIL', title: 'Silver 8+512 GB', color: 'Silver', unit: 'piece', price: 115000, salePrice: 108000, stockQty: 8, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/elec-business-laptop.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-lenovo-gaming', skuCode: 'CMP-LGL-01', departmentId: 'dept-computers', categoryId: 'cat-laptops',
  name: 'Lenovo IdeaPad Gaming 3 Laptop', slug: 'lenovo-ideapad-gaming-3-laptop',
  brand: 'Lenovo',
  description: 'Lenovo IdeaPad Gaming 3 with Ryzen 5 7535HS, 16 GB RAM, 512 GB SSD, RTX 2050 4 GB GPU and 144 Hz FHD display.',
  basePrice: 165000, salePrice: 155000, status: 'active', isFeatured: true, isNewArrival: true, promoEligible: true, popularityScore: 88,
  tags: ['laptop', 'lenovo', 'gaming', 'rtx'], searchTerms: 'lenovo gaming laptop ryzen rtx 2050 144hz student gamer',
  photos: [], thumbnail: '/images/products/elec-gaming-laptop.jpg',
  customAttributes: { model: 'IdeaPad Gaming 3 Gen 8', specs: 'Ryzen 5 / 16 GB / 512 GB / RTX 2050', warranty: '1 Year Lenovo' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 50, reviews: [],
  variants: [
    { id: 'var-lgl-grey', productId: 'prod-lenovo-gaming', variantCode: 'CMP-LGL-GRY', title: 'Onyx Grey 16+512 GB', color: 'Grey', unit: 'piece', price: 165000, salePrice: 155000, stockQty: 6, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/elec-gaming-laptop.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-mech-keyboard', skuCode: 'CMP-MKB-01', departmentId: 'dept-computers', categoryId: 'cat-peripherals',
  name: 'Mechanical Gaming Keyboard', slug: 'mechanical-gaming-keyboard',
  brand: 'Redragon',
  description: 'Redragon K552 TKL mechanical keyboard with Cherry MX-compatible blue switches, RGB backlight and anti-ghosting.',
  basePrice: 4500, salePrice: 3800, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 87,
  tags: ['keyboard', 'mechanical', 'gaming', 'rgb'], searchTerms: 'mechanical keyboard gaming rgb redragon rgb backlit',
  photos: [], thumbnail: '/images/products/elec-mech-kb.jpg',
  customAttributes: { model: 'Redragon K552', specs: 'TKL / Blue Switches / RGB', warranty: '1 Year' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 60, reviews: [],
  variants: [
    { id: 'var-mkb-blk', productId: 'prod-mech-keyboard', variantCode: 'CMP-MKB-BLK', title: 'Black RGB', color: 'Black', unit: 'piece', price: 4500, salePrice: 3800, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/elec-mech-kb.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-kb-mouse-combo', skuCode: 'CMP-KMC-01', departmentId: 'dept-computers', categoryId: 'cat-peripherals',
  name: 'Wireless Keyboard & Mouse Combo', slug: 'wireless-keyboard-mouse-combo',
  brand: 'Logitech',
  description: 'Logitech MK270 2.4 GHz wireless keyboard and mouse combo. 24-month battery life, spill-resistant keyboard.',
  basePrice: 3200, salePrice: 2700, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 85,
  tags: ['keyboard', 'mouse', 'wireless', 'logitech', 'combo'], searchTerms: 'keyboard mouse wireless combo logitech mk270 office',
  photos: [], thumbnail: '/images/products/elec-kb-mouse.jpg',
  customAttributes: { model: 'Logitech MK270', specs: '2.4 GHz Wireless', warranty: '3 Year Logitech' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 45, reviews: [],
  variants: [
    { id: 'var-kmc-blk', productId: 'prod-kb-mouse-combo', variantCode: 'CMP-KMC-BLK', title: 'Black Wireless Combo', color: 'Black', unit: 'piece', price: 3200, salePrice: 2700, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/elec-kb-mouse.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-usb-flash', skuCode: 'CMP-UFD-01', departmentId: 'dept-computers', categoryId: 'cat-storage-devices',
  name: 'USB Flash Drive 64 GB', slug: 'usb-flash-drive-64gb',
  brand: 'SanDisk',
  description: 'SanDisk Ultra 64 GB USB 3.0 flash drive. Up to 130 MB/s read speed with RescuePRO software included.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['usb flash drive', 'sandisk', 'storage', '64gb'], searchTerms: 'usb flash drive 64gb sandisk storage pen drive',
  photos: [], thumbnail: '/images/products/elec-usb-flash.jpg',
  customAttributes: { model: 'SanDisk Ultra 64 GB', specs: 'USB 3.0 / 130 MB/s', warranty: '5 Year Limited' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-ufd-64', productId: 'prod-usb-flash', variantCode: 'CMP-UFD-64', title: '64 GB USB 3.0', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 40, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/elec-usb-flash.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-external-hdd', skuCode: 'CMP-HDD-01', departmentId: 'dept-computers', categoryId: 'cat-storage-devices',
  name: 'External Hard Drive 1 TB', slug: 'external-hard-drive-1tb',
  brand: 'Seagate',
  description: 'Seagate Expansion 1 TB portable USB 3.0 external hard drive. No power adapter needed — plug and play.',
  basePrice: 9500, salePrice: 8500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['external hard drive', 'seagate', 'storage', '1tb'], searchTerms: 'external hard drive 1tb seagate usb 3.0 storage hdd',
  photos: [], thumbnail: '/images/products/elec-hdd.jpg',
  customAttributes: { model: 'Seagate Expansion STEA1000400', specs: 'USB 3.0 / 1 TB', warranty: '2 Year Limited' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-hdd-1tb', productId: 'prod-external-hdd', variantCode: 'CMP-HDD-1T', title: '1 TB Black', color: 'Black', unit: 'piece', price: 9500, salePrice: 8500, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/elec-hdd.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-gaming-mouse', skuCode: 'CMP-GMO-01', departmentId: 'dept-computers', categoryId: 'cat-peripherals',
  name: 'Gaming Mouse RGB', slug: 'gaming-mouse-rgb',
  brand: 'Redragon',
  description: 'Redragon M711 Cobra gaming mouse with 16400 DPI, 7 programmable buttons and RGB breathing light.',
  basePrice: 2800, salePrice: 2300, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['mouse', 'gaming', 'rgb', 'redragon'], searchTerms: 'gaming mouse rgb redragon dpi programmable buttons',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { model: 'Redragon M711 Cobra', specs: '16400 DPI / 7 Buttons', warranty: '1 Year' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-gmo-blk', productId: 'prod-gaming-mouse', variantCode: 'CMP-GMO-BLK', title: 'Black RGB', color: 'Black', unit: 'piece', price: 2800, salePrice: 2300, stockQty: 22, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-monitor-24', skuCode: 'CMP-MON-01', departmentId: 'dept-computers', categoryId: 'cat-laptops',
  name: '24" FHD IPS Monitor', slug: '24-fhd-ips-monitor',
  brand: 'Dell',
  description: 'Dell SE2422H 24-inch FHD IPS monitor with ultra-thin bezel, 75 Hz refresh rate and AMD FreeSync. Ideal for office and study.',
  basePrice: 28000, salePrice: 25000, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['monitor', 'dell', 'fhd', 'ips', '24 inch'], searchTerms: 'monitor 24 inch dell fhd ips freesync office study',
  photos: [], thumbnail: '/images/products/elec-monitor.png',
  customAttributes: { model: 'Dell SE2422H', specs: '24" FHD IPS / 75 Hz', warranty: '3 Year Dell' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 30, reviews: [],
  variants: [
    { id: 'var-mon24-blk', productId: 'prod-monitor-24', variantCode: 'CMP-MON-24B', title: 'Black 24 inch', color: 'Black', unit: 'piece', price: 28000, salePrice: 25000, stockQty: 10, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/elec-monitor.png'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// BABY CARE  (dept-baby)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-diapers-m', skuCode: 'BAB-DPM-01', departmentId: 'dept-baby', categoryId: 'cat-diapers',
  name: 'Pampers Baby Dry Diapers – Size M', slug: 'pampers-baby-dry-diapers-size-m',
  brand: 'Pampers',
  description: 'Pampers Baby Dry Medium size (6–11 kg) diapers with 12-hour dryness protection and 3-layer core. Soft leg cuffs.',
  basePrice: 2200, salePrice: 1980, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 93,
  tags: ['diapers', 'pampers', 'baby', 'medium'], searchTerms: 'pampers baby dry diapers size medium nappy infant',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '6–11 kg', safety: 'Dermatologically tested' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 80, reviews: [],
  variants: [
    { id: 'var-dpm-40pc', productId: 'prod-diapers-m', variantCode: 'BAB-DPM-40', title: 'Medium 40 pcs', size: 'M', unit: 'pack', price: 2200, salePrice: 1980, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-diapers-huggies', skuCode: 'BAB-HGS-01', departmentId: 'dept-baby', categoryId: 'cat-diapers',
  name: 'Huggies Ultra Dry Pants – Size L', slug: 'huggies-ultra-dry-pants-size-l',
  brand: 'Huggies',
  description: 'Huggies Ultra Dry pull-up pants for crawling and walking babies (9–14 kg). 360° stretch waistband and leak-lock core.',
  basePrice: 2500, salePrice: 2200, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 88,
  tags: ['diapers', 'huggies', 'pants', 'baby'], searchTerms: 'huggies ultra dry pants pull up baby large 9-14kg',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '9–14 kg', safety: 'Dermatologically tested' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-hgs-36pc', productId: 'prod-diapers-huggies', variantCode: 'BAB-HGS-36', title: 'Large 36 pcs', size: 'L', unit: 'pack', price: 2500, salePrice: 2200, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-baby-feeder', skuCode: 'BAB-FDR-01', departmentId: 'dept-baby', categoryId: 'cat-baby-feeding',
  name: 'Philips Avent Classic Baby Feeding Bottle', slug: 'philips-avent-classic-baby-feeding-bottle',
  brand: 'Philips Avent',
  description: 'Philips Avent Classic 260 ml feeding bottle with slow-flow teat for babies 1 month+. BPA-free, anti-colic valve.',
  basePrice: 1800, salePrice: null, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['baby bottle', 'feeder', 'philips avent', 'bpa free'], searchTerms: 'baby feeder bottle philips avent bpa free anti colic',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '1 month+', safety: 'BPA Free, CE Certified' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 65, reviews: [],
  variants: [
    { id: 'var-fdr-260ml', productId: 'prod-baby-feeder', variantCode: 'BAB-FDR-260', title: '260 ml Slow Flow', unit: 'piece', price: 1800, salePrice: null, stockQty: 30, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-baby-lotion', skuCode: 'BAB-BLT-01', departmentId: 'dept-baby', categoryId: 'cat-baby-skincare',
  name: "Johnson's Baby Lotion", slug: 'johnsons-baby-lotion',
  brand: "Johnson's Baby",
  description: "Johnson's Baby Lotion with COTTONTOUCH formula. 24-hour moisture, mild and gentle for newborn skin.",
  basePrice: 980, salePrice: null, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 95,
  tags: ['baby lotion', "johnson's", 'baby skincare'], searchTerms: "johnson's baby lotion moisture gentle newborn skin",
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: 'Newborn+', safety: 'Paediatrician tested, No parabens' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.8, ratingCount: 100, reviews: [],
  variants: [
    { id: 'var-blt-200ml', productId: 'prod-baby-lotion', variantCode: 'BAB-BLT-200', title: '200 ml', unit: 'bottle', price: 980, salePrice: null, stockQty: 40, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-baby-shampoo', skuCode: 'BAB-BSH-01', departmentId: 'dept-baby', categoryId: 'cat-baby-skincare',
  name: "Johnson's Baby Shampoo (No Tears)", slug: 'johnsons-baby-shampoo-no-tears',
  brand: "Johnson's Baby",
  description: "Johnson's Baby No More Tears shampoo. As gentle as water on the eyes, hypoallergenic and pH balanced for babies.",
  basePrice: 850, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 92,
  tags: ['baby shampoo', "johnson's", 'no tears', 'baby care'], searchTerms: "johnson's baby shampoo no tears gentle hypoallergenic",
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: 'Newborn+', safety: 'Paediatrician tested, Tear-free' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 75, reviews: [],
  variants: [
    { id: 'var-bsh-200ml', productId: 'prod-baby-shampoo', variantCode: 'BAB-BSH-200', title: '200 ml', unit: 'bottle', price: 850, salePrice: null, stockQty: 35, reservedQty: 0, lowStockThreshold: 6, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-baby-wipes', skuCode: 'BAB-BWP-01', departmentId: 'dept-baby', categoryId: 'cat-diapers',
  name: 'Baby Wipes (72 Count)', slug: 'baby-wipes-72-count',
  brand: 'Mee Mee',
  description: 'Soft and gentle unscented baby wipes with 99% pure water. For cleaning diaper area, hands and face.',
  basePrice: 480, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['baby wipes', 'mee mee', 'unscented', 'gentle'], searchTerms: 'baby wipes gentle unscented diaper cleaning soft',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: 'Newborn+', safety: 'Alcohol-free, Fragrance-free' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 60, reviews: [],
  variants: [
    { id: 'var-bwp-72', productId: 'prod-baby-wipes', variantCode: 'BAB-BWP-72', title: '72 Count Pack', unit: 'pack', price: 480, salePrice: null, stockQty: 50, reservedQty: 0, lowStockThreshold: 10, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-baby-formula', skuCode: 'BAB-BFM-01', departmentId: 'dept-baby', categoryId: 'cat-baby-feeding',
  name: 'Nestlé NAN PRO 1 Baby Formula', slug: 'nestle-nan-pro-1-baby-formula',
  brand: 'Nestlé',
  description: 'Nestlé NAN PRO 1 infant formula for newborns 0–6 months. With OPTIPRO protein blend and probiotics.',
  basePrice: 3200, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: false, popularityScore: 88,
  tags: ['baby formula', 'nestle', 'nan pro', 'infant'], searchTerms: 'nestle nan pro 1 baby formula infant 0-6 months milk',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '0–6 months', safety: 'Iron-fortified, BPA Free can' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 45, reviews: [],
  variants: [
    { id: 'var-bfm-400g', productId: 'prod-baby-formula', variantCode: 'BAB-BFM-400', title: '400 g Tin', unit: 'piece', price: 3200, salePrice: null, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-baby-powder', skuCode: 'BAB-BPW-01', departmentId: 'dept-baby', categoryId: 'cat-baby-skincare',
  name: "Johnson's Baby Powder", slug: 'johnsons-baby-powder',
  brand: "Johnson's Baby",
  description: "Johnson's Baby Powder with talc-free corn starch formula. Absorbs moisture, reduces friction and keeps baby comfortable.",
  basePrice: 650, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 89,
  tags: ['baby powder', "johnson's", 'talc-free', 'baby care'], searchTerms: "johnson's baby powder talc free corn starch comfort",
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: 'Newborn+', safety: 'Talc-free, Hypoallergenic' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-bpw-200g', productId: 'prod-baby-powder', variantCode: 'BAB-BPW-200', title: '200 g', unit: 'piece', price: 650, salePrice: null, stockQty: 35, reservedQty: 0, lowStockThreshold: 6, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// TOYS & GAMES  (dept-toys)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-lego-classic', skuCode: 'TOY-LGC-01', departmentId: 'dept-toys', categoryId: 'cat-kids-toys',
  name: 'LEGO Classic Large Creative Brick Box', slug: 'lego-classic-large-creative-brick-box',
  brand: 'LEGO',
  description: 'LEGO Classic Large Creative Brick Box (790 pieces) with building ideas booklet. Ages 4+.',
  basePrice: 7500, salePrice: 6500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['lego', 'building blocks', 'kids', 'creative'], searchTerms: 'lego classic brick box building blocks kids creative',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '4+', material: 'ABS Plastic' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.8, ratingCount: 65, reviews: [],
  variants: [
    { id: 'var-lgc-790', productId: 'prod-lego-classic', variantCode: 'TOY-LGC-790', title: '790 Pieces', unit: 'piece', price: 7500, salePrice: 6500, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-remote-car', skuCode: 'TOY-RCC-01', departmentId: 'dept-toys', categoryId: 'cat-kids-toys',
  name: 'Remote-Control Racing Car', slug: 'remote-control-racing-car',
  brand: 'Rastar',
  description: '1:14 scale RC car with 2.4 GHz remote, 15 km/h speed, rechargeable battery and LED headlights. Ages 6+.',
  basePrice: 3500, salePrice: 2900, status: 'active', isFeatured: true, isNewArrival: true, promoEligible: true, popularityScore: 86,
  tags: ['rc car', 'remote control', 'kids', 'racing'], searchTerms: 'remote control rc car racing kids toy speed',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '6+', material: 'ABS Plastic + Metal' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-rcc-red', productId: 'prod-remote-car', variantCode: 'TOY-RCC-RED', title: 'Red', color: 'Red', unit: 'piece', price: 3500, salePrice: 2900, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-rcc-blue', productId: 'prod-remote-car', variantCode: 'TOY-RCC-BLU', title: 'Blue', color: 'Blue', unit: 'piece', price: 3500, salePrice: 2900, stockQty: 18, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-scrabble', skuCode: 'TOY-SCR-01', departmentId: 'dept-toys', categoryId: 'cat-board-games',
  name: 'Scrabble Board Game', slug: 'scrabble-board-game',
  brand: 'Mattel',
  description: 'Classic Scrabble board game for 2–4 players. Includes 100 letter tiles, premium board, tile racks and scorepad.',
  basePrice: 2800, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['scrabble', 'board game', 'family', 'words'], searchTerms: 'scrabble board game family words tiles classic mattel',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '8+', material: 'Cardboard / Plastic' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-scr-std', productId: 'prod-scrabble', variantCode: 'TOY-SCR-STD', title: 'Standard Edition', unit: 'piece', price: 2800, salePrice: null, stockQty: 18, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-ludo-chess', skuCode: 'TOY-LDC-01', departmentId: 'dept-toys', categoryId: 'cat-board-games',
  name: 'Ludo & Chess Combo Set', slug: 'ludo-chess-combo-set',
  brand: 'OmniMart',
  description: 'Combo set with Ludo, Chess, Snakes & Ladders, and Carrom in one foldable box. Family fun for all ages.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['ludo', 'chess', 'board game', 'family'], searchTerms: 'ludo chess snakes ladders carrom board game family',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '5+', material: 'Cardboard' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-ldc-combo', productId: 'prod-ludo-chess', variantCode: 'TOY-LDC-COMBO', title: '4-in-1 Combo Set', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-jigsaw-puzzle', skuCode: 'TOY-JGS-01', departmentId: 'dept-toys', categoryId: 'cat-board-games',
  name: 'Jigsaw Puzzle 1000 Pieces', slug: 'jigsaw-puzzle-1000-pieces',
  brand: 'Ravensburger',
  description: 'Ravensburger 1000-piece jigsaw puzzle with premium-grade cardboard and linen finish. Various designs available.',
  basePrice: 2200, salePrice: 1850, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 80,
  tags: ['jigsaw puzzle', 'ravensburger', '1000 pieces', 'family'], searchTerms: 'jigsaw puzzle 1000 pieces ravensburger family hobby',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '12+', material: 'Premium cardboard' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 30, reviews: [],
  variants: [
    { id: 'var-jgs-1000', productId: 'prod-jigsaw-puzzle', variantCode: 'TOY-JGS-1K', title: '1000 Pieces Landscape', unit: 'piece', price: 2200, salePrice: 1850, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-doll-set', skuCode: 'TOY-DLS-01', departmentId: 'dept-toys', categoryId: 'cat-kids-toys',
  name: 'Fashion Doll with Accessories Set', slug: 'fashion-doll-accessories-set',
  brand: 'Barbie',
  description: 'Barbie fashion doll with 10 accessories including outfits, shoes and bag. Ages 3+.',
  basePrice: 2500, salePrice: 2100, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 84,
  tags: ['doll', 'barbie', 'girls', 'fashion'], searchTerms: 'barbie doll fashion accessories girls kids toy',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '3+', material: 'Plastic' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-dls-std', productId: 'prod-doll-set', variantCode: 'TOY-DLS-STD', title: 'Fashion Set', unit: 'piece', price: 2500, salePrice: 2100, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-cricket-set-toy', skuCode: 'TOY-CRS-01', departmentId: 'dept-toys', categoryId: 'cat-outdoor-toys',
  name: 'Kids Cricket Set', slug: 'kids-cricket-set',
  brand: 'OmniMart',
  description: 'Complete kids cricket set with plastic bat, ball, stumps and carrying bag. Perfect for garden and beach play. Ages 3–8.',
  basePrice: 1200, salePrice: 980, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 85,
  tags: ['cricket', 'kids', 'outdoor', 'sports toy'], searchTerms: 'cricket set kids plastic bat ball stumps outdoor toy',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '3–8 years', material: 'Durable Plastic' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 50, reviews: [],
  variants: [
    { id: 'var-crs-std', productId: 'prod-cricket-set-toy', variantCode: 'TOY-CRS-STD', title: 'Full Set', unit: 'piece', price: 1200, salePrice: 980, stockQty: 30, reservedQty: 0, lowStockThreshold: 6, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-toy-train', skuCode: 'TOY-TRN-01', departmentId: 'dept-toys', categoryId: 'cat-kids-toys',
  name: 'Wooden Train Set (60 Pieces)', slug: 'wooden-train-set-60-pieces',
  brand: 'Melissa & Doug',
  description: 'Melissa & Doug 60-piece wooden train set with railway track, bridges and two train cars. Ages 2+. Non-toxic paint.',
  basePrice: 4200, salePrice: 3600, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['wooden train', 'melissa doug', 'kids toy', 'train set'], searchTerms: 'wooden train set kids melissa doug railway track 2 years',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { age_group: '2+ years', material: 'Sustainable Wood, non-toxic paint' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 35, reviews: [],
  variants: [
    { id: 'var-trn-60', productId: 'prod-toy-train', variantCode: 'TOY-TRN-60', title: '60-Piece Set', unit: 'piece', price: 4200, salePrice: 3600, stockQty: 12, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// BOOKS & STATIONERY  (dept-books)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-atomic-habits', skuCode: 'BKS-AHB-01', departmentId: 'dept-books', categoryId: 'cat-books',
  name: 'Atomic Habits by James Clear', slug: 'atomic-habits-james-clear',
  brand: 'Penguin',
  description: 'James Clear\'s bestselling book on building good habits and breaking bad ones. Over 15 million copies sold worldwide.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 95,
  tags: ['book', 'habits', 'self-help', 'james clear'], searchTerms: 'atomic habits james clear self help productivity book bestseller',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'Self-Help / Productivity', author: 'James Clear' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.9, ratingCount: 120, reviews: [],
  variants: [
    { id: 'var-ahb-pb', productId: 'prod-atomic-habits', variantCode: 'BKS-AHB-PB', title: 'Paperback', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 30, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-rich-dad', skuCode: 'BKS-RDP-01', departmentId: 'dept-books', categoryId: 'cat-books',
  name: 'Rich Dad Poor Dad by Robert Kiyosaki', slug: 'rich-dad-poor-dad',
  brand: 'Plata Publishing',
  description: 'Robert Kiyosaki\'s classic on financial education and wealth building. The #1 personal finance book of all time.',
  basePrice: 1500, salePrice: 1200, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 93,
  tags: ['book', 'finance', 'robert kiyosaki', 'wealth'], searchTerms: 'rich dad poor dad robert kiyosaki finance wealth book',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'Finance / Business', author: 'Robert T. Kiyosaki' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.8, ratingCount: 95, reviews: [],
  variants: [
    { id: 'var-rdp-pb', productId: 'prod-rich-dad', variantCode: 'BKS-RDP-PB', title: 'Paperback', unit: 'piece', price: 1500, salePrice: 1200, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-o-levels-physics', skuCode: 'BKS-OPH-01', departmentId: 'dept-books', categoryId: 'cat-books',
  name: 'O-Level Physics Complete Book', slug: 'o-level-physics-complete-book',
  brand: 'Oxford University Press',
  description: 'Complete O-Level Physics textbook by Oxford University Press covering all CAIE syllabus topics with diagrams and exercises.',
  basePrice: 1200, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['book', 'physics', 'o-level', 'oxford'], searchTerms: 'o level physics oxford textbook caie syllabus complete',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'Physics / CAIE', author: 'Oxford University Press' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 50, reviews: [],
  variants: [
    { id: 'var-oph-latest', productId: 'prod-o-levels-physics', variantCode: 'BKS-OPH-LAT', title: 'Latest Edition', unit: 'piece', price: 1200, salePrice: null, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-spiral-notebook', skuCode: 'BKS-SNB-01', departmentId: 'dept-books', categoryId: 'cat-notebooks',
  name: 'A5 Spiral Notebook (80 Ruled Pages)', slug: 'a5-spiral-notebook-80-pages',
  brand: 'Papermate',
  description: 'A5 spiral-bound notebook with 80 gsm ruled pages, smooth writing paper and durable PP cover. Ideal for students.',
  basePrice: 320, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['notebook', 'spiral', 'a5', 'ruled'], searchTerms: 'notebook a5 spiral ruled student college writing',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'General', author: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 40, reviews: [],
  variants: [
    { id: 'var-snb-blue', productId: 'prod-spiral-notebook', variantCode: 'BKS-SNB-BLU', title: 'Blue Cover', color: 'Blue', unit: 'piece', price: 320, salePrice: null, stockQty: 60, reservedQty: 0, lowStockThreshold: 10, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-snb-red', productId: 'prod-spiral-notebook', variantCode: 'BKS-SNB-RED', title: 'Red Cover', color: 'Red', unit: 'piece', price: 320, salePrice: null, stockQty: 50, reservedQty: 0, lowStockThreshold: 10, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-gel-pens-set', skuCode: 'BKS-GPS-01', departmentId: 'dept-books', categoryId: 'cat-writing-tools',
  name: 'Gel Pens Set (12 Colors)', slug: 'gel-pens-set-12-colors',
  brand: 'Pilot',
  description: 'Pilot G2 gel pens in 12 vibrant colors. Smooth writing, retractable, refillable. For notes, sketching and journaling.',
  basePrice: 1200, salePrice: 980, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['gel pen', 'pilot', '12 colors', 'writing'], searchTerms: 'gel pen pilot 12 colors writing smooth retractable',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'Writing Tools', author: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-gps-12', productId: 'prod-gel-pens-set', variantCode: 'BKS-GPS-12', title: '12-Color Set', unit: 'pack', price: 1200, salePrice: 980, stockQty: 35, reservedQty: 0, lowStockThreshold: 6, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-art-set', skuCode: 'BKS-ART-01', departmentId: 'dept-books', categoryId: 'cat-writing-tools',
  name: 'Professional Art Stationery Set (60 Piece)', slug: 'professional-art-stationery-set-60-piece',
  brand: 'Faber-Castell',
  description: 'Faber-Castell 60-piece art set with coloured pencils, watercolour cakes, brush pens and sketching pencils in a tin case.',
  basePrice: 4500, salePrice: 3800, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 84,
  tags: ['art set', 'faber castell', 'stationery', 'drawing'], searchTerms: 'art set faber castell colour pencils watercolour sketching',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'Art / Drawing', author: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 32, reviews: [],
  variants: [
    { id: 'var-art-60', productId: 'prod-art-set', variantCode: 'BKS-ART-60', title: '60-Piece Tin Set', unit: 'piece', price: 4500, salePrice: 3800, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-diary-planner', skuCode: 'BKS-DPL-01', departmentId: 'dept-books', categoryId: 'cat-notebooks',
  name: '2027 Planner & Diary (Hardcover)', slug: '2027-planner-diary-hardcover',
  brand: 'OmniMart',
  description: 'A5 hardcover daily planner and diary for 2027 with weekly overview, goal-tracking pages and ruled notes sections.',
  basePrice: 950, salePrice: 800, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 78,
  tags: ['diary', 'planner', '2027', 'hardcover'], searchTerms: '2027 planner diary hardcover a5 daily weekly goal tracking',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'Planner / Journal', author: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 22, reviews: [],
  variants: [
    { id: 'var-dpl-blk', productId: 'prod-diary-planner', variantCode: 'BKS-DPL-BLK', title: 'Black Cover', color: 'Black', unit: 'piece', price: 950, salePrice: 800, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-dpl-brn', productId: 'prod-diary-planner', variantCode: 'BKS-DPL-BRN', title: 'Brown Cover', color: 'Brown', unit: 'piece', price: 950, salePrice: 800, stockQty: 20, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-highlighters', skuCode: 'BKS-HLT-01', departmentId: 'dept-books', categoryId: 'cat-writing-tools',
  name: 'Stabilo Boss Highlighters (8 Pack)', slug: 'stabilo-boss-highlighters-8-pack',
  brand: 'Stabilo',
  description: 'Stabilo Boss Original highlighters in 8 assorted fluorescent colours. Smear-proof on most inks, long cap-off time.',
  basePrice: 1400, salePrice: 1200, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['highlighter', 'stabilo', '8 pack', 'stationery'], searchTerms: 'stabilo boss highlighter 8 pack fluorescent stationery',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { subject: 'Writing Tools', author: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-hlt-8pk', productId: 'prod-highlighters', variantCode: 'BKS-HLT-8P', title: '8-Pack Assorted', unit: 'pack', price: 1400, salePrice: 1200, stockQty: 40, reservedQty: 0, lowStockThreshold: 8, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// SPORTS & FITNESS  (dept-sports)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-cricket-bat', skuCode: 'SPT-CBT-01', departmentId: 'dept-sports', categoryId: 'cat-cricket',
  name: 'English Willow Cricket Bat (Full Size)', slug: 'english-willow-cricket-bat-full-size',
  brand: 'Gray-Nicolls',
  description: 'Gray-Nicolls English willow cricket bat with full profile blade, traditional knocking and smooth finish. Full size 6.',
  basePrice: 12000, salePrice: 10500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['cricket bat', 'english willow', 'gray-nicolls'], searchTerms: 'cricket bat english willow gray nicolls full size adults',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Grade 3 English Willow', weight: '1.1–1.2 kg' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-cbt-fs6', productId: 'prod-cricket-bat', variantCode: 'SPT-CBT-FS6', title: 'Full Size 6', size: '6', unit: 'piece', price: 12000, salePrice: 10500, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-cricket-gloves', skuCode: 'SPT-CGV-01', departmentId: 'dept-sports', categoryId: 'cat-cricket',
  name: 'Cricket Batting Gloves (Pair)', slug: 'cricket-batting-gloves-pair',
  brand: 'SG',
  description: 'SG Hilite cricket batting gloves with cane and roll inner fingers, palm protection and cotton back. For right-hand batters.',
  basePrice: 2800, salePrice: 2400, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['cricket gloves', 'sg', 'batting', 'protection'], searchTerms: 'cricket batting gloves sg adults pair protection',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Leather palm + Cotton back', weight: 'Adult Medium/Large' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 32, reviews: [],
  variants: [
    { id: 'var-cgv-rh-m', productId: 'prod-cricket-gloves', variantCode: 'SPT-CGV-RHM', title: 'Right Hand Medium', size: 'M', unit: 'piece', price: 2800, salePrice: 2400, stockQty: 18, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-football', skuCode: 'SPT-FBL-01', departmentId: 'dept-sports', categoryId: 'cat-football',
  name: 'Nike Strike Football Size 5', slug: 'nike-strike-football-size-5',
  brand: 'Nike',
  description: 'Nike Strike football with high-visibility graphics, reinforced rubber bladder and durable outer casing. Size 5.',
  basePrice: 4500, salePrice: 3900, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['football', 'nike', 'size 5', 'outdoor'], searchTerms: 'football nike strike size 5 outdoor game sport',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Rubber + Synthetic leather', weight: 'Size 5 / 420-445 g' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 60, reviews: [],
  variants: [
    { id: 'var-fbl-s5', productId: 'prod-football', variantCode: 'SPT-FBL-S5', title: 'Size 5 White/Black', unit: 'piece', price: 4500, salePrice: 3900, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-dumbbells', skuCode: 'SPT-DBL-01', departmentId: 'dept-sports', categoryId: 'cat-gym-fitness',
  name: 'Adjustable Dumbbell Set 10 kg Pair', slug: 'adjustable-dumbbell-set-10kg-pair',
  brand: 'PowerFit',
  description: 'Cast iron adjustable dumbbells (5 kg each) with screw-lock collar and chrome handles. For home gym use.',
  basePrice: 4800, salePrice: 4200, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['dumbbell', 'weight', 'gym', 'fitness'], searchTerms: 'dumbbell adjustable 10kg set gym fitness weights',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Cast Iron + Chrome handle', weight: '5 kg each (10 kg pair)' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 50, reviews: [],
  variants: [
    { id: 'var-dbl-10kg', productId: 'prod-dumbbells', variantCode: 'SPT-DBL-10K', title: '10 kg Pair (5+5)', unit: 'piece', price: 4800, salePrice: 4200, stockQty: 18, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-yoga-mat', skuCode: 'SPT-YGM-01', departmentId: 'dept-sports', categoryId: 'cat-gym-fitness',
  name: 'Non-Slip Yoga Mat 6mm', slug: 'non-slip-yoga-mat-6mm',
  brand: 'Liveup Sports',
  description: '6mm thick non-slip TPE yoga mat with alignment lines, carrying strap and dual-colour design. 183×61 cm.',
  basePrice: 2800, salePrice: 2300, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 85,
  tags: ['yoga mat', 'exercise', 'fitness', 'non-slip'], searchTerms: 'yoga mat non slip 6mm tpe exercise fitness pilates',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'TPE (Eco-friendly)', weight: '6 mm thick / 183×61 cm' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-ygm-purple', productId: 'prod-yoga-mat', variantCode: 'SPT-YGM-PRP', title: 'Purple', color: 'Purple', unit: 'piece', price: 2800, salePrice: 2300, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-ygm-blue', productId: 'prod-yoga-mat', variantCode: 'SPT-YGM-BLU', title: 'Blue', color: 'Blue', unit: 'piece', price: 2800, salePrice: 2300, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-skipping-rope', skuCode: 'SPT-SKP-01', departmentId: 'dept-sports', categoryId: 'cat-gym-fitness',
  name: 'Speed Skipping Rope', slug: 'speed-skipping-rope',
  brand: 'Harbinger',
  description: 'Harbinger speed skipping rope with ball-bearing handles, adjustable 3 m cable and counter. Great for cardio and boxing training.',
  basePrice: 1500, salePrice: 1200, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['skipping rope', 'cardio', 'boxing', 'gym'], searchTerms: 'skipping rope speed jump cardio boxing gym training',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Steel cable + foam handles', weight: 'Adjustable up to 3 m' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 35, reviews: [],
  variants: [
    { id: 'var-skp-blk', productId: 'prod-skipping-rope', variantCode: 'SPT-SKP-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 1500, salePrice: 1200, stockQty: 30, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-cricket-helmet', skuCode: 'SPT-CHT-01', departmentId: 'dept-sports', categoryId: 'cat-cricket',
  name: 'Cricket Batting Helmet', slug: 'cricket-batting-helmet',
  brand: 'SG',
  description: 'SG Optipro cricket batting helmet with adjustable back-fitting, steel grille and high-density foam inner. Adults.',
  basePrice: 3800, salePrice: 3200, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['cricket helmet', 'sg', 'batting', 'safety'], searchTerms: 'cricket helmet batting sg optipro adults safety protection',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'ABS Shell + HD foam', weight: 'Adults (adjustable)' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 28, reviews: [],
  variants: [
    { id: 'var-cht-blk', productId: 'prod-cricket-helmet', variantCode: 'SPT-CHT-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 3800, salePrice: 3200, stockQty: 12, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-resistance-bands', skuCode: 'SPT-RSB-01', departmentId: 'dept-sports', categoryId: 'cat-gym-fitness',
  name: 'Resistance Bands Set (5 Levels)', slug: 'resistance-bands-set-5-levels',
  brand: 'TheraBand',
  description: 'Set of 5 latex resistance bands from light to extra-heavy resistance. For home workout, physio and stretching.',
  basePrice: 2200, salePrice: 1850, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 87,
  tags: ['resistance bands', 'theraband', 'workout', 'gym'], searchTerms: 'resistance bands set theraband gym workout stretch home fitness',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Natural Latex', weight: '5 levels: light to extra-heavy' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 44, reviews: [],
  variants: [
    { id: 'var-rsb-5set', productId: 'prod-resistance-bands', variantCode: 'SPT-RSB-5S', title: '5-Level Set', unit: 'piece', price: 2200, salePrice: 1850, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// BAGS & LUGGAGE  (dept-bags)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-school-bag', skuCode: 'BAG-SCH-01', departmentId: 'dept-bags', categoryId: 'cat-school-bags',
  name: 'Primary School Bag with Trolley', slug: 'primary-school-bag-with-trolley',
  brand: 'Jansport',
  description: 'Durable primary school bag with retractable trolley handle and wheels. Multiple compartments, padded back support.',
  basePrice: 4200, salePrice: 3600, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['school bag', 'trolley', 'kids', 'jansport'], searchTerms: 'school bag trolley kids primary jansport wheels compartments',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: '600D Polyester', capacity: '20 Litres' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-sch-blue', productId: 'prod-school-bag', variantCode: 'BAG-SCH-BLU', title: 'Blue', color: 'Blue', unit: 'piece', price: 4200, salePrice: 3600, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-sch-pink', productId: 'prod-school-bag', variantCode: 'BAG-SCH-PNK', title: 'Pink', color: 'Pink', unit: 'piece', price: 4200, salePrice: 3600, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-backpack', skuCode: 'BAG-BPK-01', departmentId: 'dept-bags', categoryId: 'cat-school-bags',
  name: 'College Backpack 30L', slug: 'college-backpack-30l',
  brand: 'Wildcraft',
  description: 'Wildcraft 30L college backpack with 15" laptop sleeve, rain cover and ergonomic shoulder straps. For students and commuters.',
  basePrice: 3800, salePrice: 3200, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 85,
  tags: ['backpack', 'wildcraft', 'college', '30l'], searchTerms: 'backpack college 30l wildcraft laptop compartment student',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Ripstop Nylon', capacity: '30 Litres' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-bpk-black', productId: 'prod-backpack', variantCode: 'BAG-BPK-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 3800, salePrice: 3200, stockQty: 18, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-bpk-grey', productId: 'prod-backpack', variantCode: 'BAG-BPK-GRY', title: 'Grey', color: 'Grey', unit: 'piece', price: 3800, salePrice: 3200, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-ladies-handbag', skuCode: 'BAG-LHB-01', departmentId: 'dept-bags', categoryId: 'cat-handbags',
  name: "Ladies' Tote Handbag", slug: 'ladies-tote-handbag',
  brand: 'Intercraft',
  description: "Spacious ladies' tote bag in faux leather with top zipper, inner pockets and detachable strap. Elegant design.",
  basePrice: 3200, salePrice: 2700, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['handbag', 'tote', 'ladies', 'faux leather'], searchTerms: 'handbag tote ladies women faux leather zipper shoulder bag',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Faux Leather (PU)', capacity: '15 Litres approx' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-lhb-black', productId: 'prod-ladies-handbag', variantCode: 'BAG-LHB-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 3200, salePrice: 2700, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-lhb-beige', productId: 'prod-ladies-handbag', variantCode: 'BAG-LHB-BGE', title: 'Beige', color: 'Beige', unit: 'piece', price: 3200, salePrice: 2700, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-lhb-maroon', productId: 'prod-ladies-handbag', variantCode: 'BAG-LHB-MAR', title: 'Maroon', color: 'Maroon', unit: 'piece', price: 3200, salePrice: 2700, stockQty: 12, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-suitcase', skuCode: 'BAG-SUT-01', departmentId: 'dept-bags', categoryId: 'cat-suitcases',
  name: 'Hard-Shell Trolley Suitcase 24"', slug: 'hard-shell-trolley-suitcase-24',
  brand: 'American Tourister',
  description: 'American Tourister 24" polycarbonate hard-shell suitcase with 4 spinner wheels, TSA lock and expandable compartment.',
  basePrice: 18000, salePrice: 15500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['suitcase', 'american tourister', 'travel', 'hard shell'], searchTerms: 'suitcase 24 american tourister trolley polycarbonate travel tsa lock',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Polycarbonate', capacity: '65 Litres / 24 inch' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 62, reviews: [],
  variants: [
    { id: 'var-sut-black', productId: 'prod-suitcase', variantCode: 'BAG-SUT-BLK', title: 'Black 24"', color: 'Black', unit: 'piece', price: 18000, salePrice: 15500, stockQty: 10, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-sut-navy', productId: 'prod-suitcase', variantCode: 'BAG-SUT-NVY', title: 'Navy 24"', color: 'Navy', unit: 'piece', price: 18000, salePrice: 15500, stockQty: 8, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-lunch-bag', skuCode: 'BAG-LCH-01', departmentId: 'dept-bags', categoryId: 'cat-school-bags',
  name: 'Kids Insulated Lunch Bag', slug: 'kids-insulated-lunch-bag',
  brand: 'OmniMart',
  description: 'Insulated lunch bag with foil lining, zip close and mesh pocket. Keeps food warm/cold for 4 hours. Suitable for school.',
  basePrice: 950, salePrice: 800, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['lunch bag', 'kids', 'insulated', 'school'], searchTerms: 'lunch bag kids insulated school foil lining',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Polyester + Foil lining', capacity: '5 Litres' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 35, reviews: [],
  variants: [
    { id: 'var-lch-blue', productId: 'prod-lunch-bag', variantCode: 'BAG-LCH-BLU', title: 'Blue', color: 'Blue', unit: 'piece', price: 950, salePrice: 800, stockQty: 30, reservedQty: 0, lowStockThreshold: 6, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-lch-pink', productId: 'prod-lunch-bag', variantCode: 'BAG-LCH-PNK', title: 'Pink', color: 'Pink', unit: 'piece', price: 950, salePrice: 800, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-shoulder-bag', skuCode: 'BAG-SHB-01', departmentId: 'dept-bags', categoryId: 'cat-handbags',
  name: "Men's Leather Messenger Bag", slug: 'mens-leather-messenger-bag',
  brand: 'Leather Studio',
  description: "Genuine leather crossbody messenger bag for men. Fits 13\" laptop, multiple inner pockets, adjustable strap.",
  basePrice: 5500, salePrice: 4800, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['messenger bag', 'leather', 'men', 'crossbody'], searchTerms: 'mens leather messenger bag crossbody laptop 13 inch office',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Genuine Cowhide Leather', capacity: '10 Litres / 13" laptop' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 28, reviews: [],
  variants: [
    { id: 'var-shb-brown', productId: 'prod-shoulder-bag', variantCode: 'BAG-SHB-BRN', title: 'Brown', color: 'Brown', unit: 'piece', price: 5500, salePrice: 4800, stockQty: 12, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-shb-black', productId: 'prod-shoulder-bag', variantCode: 'BAG-SHB-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 5500, salePrice: 4800, stockQty: 10, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-travel-duffel', skuCode: 'BAG-DFB-01', departmentId: 'dept-bags', categoryId: 'cat-suitcases',
  name: 'Travel Duffel Bag 50L', slug: 'travel-duffel-bag-50l',
  brand: 'Nike',
  description: 'Nike Brasilia 9.5 50L duffel bag with shoes bag compartment, adjustable strap and Dri-FIT lined main compartment.',
  basePrice: 7500, salePrice: 6500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['duffel bag', 'nike', 'travel', '50l'], searchTerms: 'duffel bag nike travel 50l sports gym weekend bag',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Polyester', capacity: '50 Litres' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-dfb-black', productId: 'prod-travel-duffel', variantCode: 'BAG-DFB-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 7500, salePrice: 6500, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-clutch', skuCode: 'BAG-CLT-01', departmentId: 'dept-bags', categoryId: 'cat-handbags',
  name: "Women's Party Clutch Bag", slug: 'womens-party-clutch-bag',
  brand: 'Intercraft',
  description: "Embellished women's clutch bag with chain strap, magnetic closure and slim profile. Perfect for weddings and events.",
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 80,
  tags: ['clutch', 'women', 'party', 'evening bag'], searchTerms: 'clutch bag women party evening wedding embellished',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Satin + Embellishments', capacity: 'Mini clutch' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 25, reviews: [],
  variants: [
    { id: 'var-clt-gold', productId: 'prod-clutch', variantCode: 'BAG-CLT-GLD', title: 'Gold', color: 'Gold', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 18, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-clt-silver', productId: 'prod-clutch', variantCode: 'BAG-CLT-SLV', title: 'Silver', color: 'Silver', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// WATCHES & JEWELLERY  (dept-watches)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-casio-watch', skuCode: 'WCH-CSW-01', departmentId: 'dept-watches', categoryId: 'cat-watches',
  name: 'Casio Men\'s Classic Quartz Watch', slug: 'casio-mens-classic-quartz-watch',
  brand: 'Casio',
  description: 'Casio MW-240 classic quartz watch with stainless steel bezel, resin case, water-resistant to 50 m and alarm/stopwatch.',
  basePrice: 4500, salePrice: 3900, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['casio', 'watch', 'quartz', 'men'], searchTerms: 'casio watch quartz men classic water resistant alarm',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Resin case + Stainless steel bezel', warranty: '2 Year Casio' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 65, reviews: [],
  variants: [
    { id: 'var-csw-blk', productId: 'prod-casio-watch', variantCode: 'WCH-CSW-BLK', title: 'Black Dial', color: 'Black', unit: 'piece', price: 4500, salePrice: 3900, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-csw-wht', productId: 'prod-casio-watch', variantCode: 'WCH-CSW-WHT', title: 'White Dial', color: 'White', unit: 'piece', price: 4500, salePrice: 3900, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-fossil-watch', skuCode: 'WCH-FSL-01', departmentId: 'dept-watches', categoryId: 'cat-watches',
  name: "Fossil Women's Carlie Mini Watch", slug: 'fossil-womens-carlie-mini-watch',
  brand: 'Fossil',
  description: "Fossil Carlie Mini quartz watch with stainless steel case, leather strap and rose gold plating. 28 mm case diameter.",
  basePrice: 28000, salePrice: 24000, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['fossil', 'watch', 'women', 'rose gold'], searchTerms: 'fossil watch women carlie mini rose gold leather strap quartz',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Stainless steel + Leather', warranty: '2 Year Fossil' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-fsl-rg', productId: 'prod-fossil-watch', variantCode: 'WCH-FSL-RGD', title: 'Rose Gold', color: 'Rose Gold', unit: 'piece', price: 28000, salePrice: 24000, stockQty: 8, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-gold-ring', skuCode: 'WCH-GRG-01', departmentId: 'dept-watches', categoryId: 'cat-rings',
  name: 'Gold-Plated Zirconia Ring', slug: 'gold-plated-zirconia-ring',
  brand: 'Jewels & Co',
  description: '18K gold-plated sterling silver ring with round cut cubic zirconia stone. Hypoallergenic, anti-tarnish finish.',
  basePrice: 2800, salePrice: 2200, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 83,
  tags: ['ring', 'gold', 'zirconia', 'jewellery'], searchTerms: 'gold ring zirconia silver jewellery women engagement',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: '925 Sterling Silver + 18K Gold plating', warranty: '6 Months' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 35, reviews: [],
  variants: [
    { id: 'var-grg-s6', productId: 'prod-gold-ring', variantCode: 'WCH-GRG-S6', title: 'Size 6', size: '6', unit: 'piece', price: 2800, salePrice: 2200, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-grg-s7', productId: 'prod-gold-ring', variantCode: 'WCH-GRG-S7', title: 'Size 7', size: '7', unit: 'piece', price: 2800, salePrice: 2200, stockQty: 18, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-stud-earrings', skuCode: 'WCH-STD-01', departmentId: 'dept-watches', categoryId: 'cat-earrings',
  name: 'Pearl Stud Earrings (Pair)', slug: 'pearl-stud-earrings-pair',
  brand: 'Jewels & Co',
  description: 'Classic freshwater pearl stud earrings in sterling silver setting. Hypoallergenic, suitable for sensitive ears.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 86,
  tags: ['earrings', 'pearl', 'studs', 'jewellery'], searchTerms: 'pearl stud earrings silver jewellery women classic',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Freshwater Pearl + 925 Sterling Silver', warranty: '6 Months' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-std-white', productId: 'prod-stud-earrings', variantCode: 'WCH-STD-WHT', title: 'White Pearl', color: 'White', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-dangle-earrings', skuCode: 'WCH-DNG-01', departmentId: 'dept-watches', categoryId: 'cat-earrings',
  name: 'Jhumka Earrings (Traditional)', slug: 'jhumka-earrings-traditional',
  brand: 'Artcraft',
  description: 'Traditional Pakistani jhumka earrings with intricate meenakari work and hanging bells. Ideal for weddings and festivals.',
  basePrice: 1200, salePrice: null, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 84,
  tags: ['jhumka', 'earrings', 'traditional', 'pakistani'], searchTerms: 'jhumka earrings traditional pakistani meenakari wedding',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Brass + Enamel (Meenakari)', warranty: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-dng-gold', productId: 'prod-dangle-earrings', variantCode: 'WCH-DNG-GLD', title: 'Gold', color: 'Gold', unit: 'piece', price: 1200, salePrice: null, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-dng-silver', productId: 'prod-dangle-earrings', variantCode: 'WCH-DNG-SLV', title: 'Silver', color: 'Silver', unit: 'piece', price: 1200, salePrice: null, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-couple-rings', skuCode: 'WCH-CRP-01', departmentId: 'dept-watches', categoryId: 'cat-rings',
  name: 'Couple Rings Set (His & Hers)', slug: 'couple-rings-set-his-hers',
  brand: 'Jewels & Co',
  description: 'Matching his-and-hers stainless steel rings with infinity engraving. Couple gift set in elegant box.',
  basePrice: 2500, salePrice: 2100, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 82,
  tags: ['couple rings', 'his hers', 'gift', 'jewellery'], searchTerms: 'couple rings his hers infinity steel gift set matching',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: '316L Stainless Steel', warranty: '1 Year' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 30, reviews: [],
  variants: [
    { id: 'var-crp-set', productId: 'prod-couple-rings', variantCode: 'WCH-CRP-SET', title: 'Set of 2', unit: 'piece', price: 2500, salePrice: 2100, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-sports-watch', skuCode: 'WCH-SPW-01', departmentId: 'dept-watches', categoryId: 'cat-watches',
  name: 'Garmin Instinct 2 GPS Watch', slug: 'garmin-instinct-2-gps-watch',
  brand: 'Garmin',
  description: 'Garmin Instinct 2 rugged GPS smartwatch with 28-day battery, heart rate, SpO2, 30+ sports modes and military-spec toughness.',
  basePrice: 85000, salePrice: 78000, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['garmin', 'smartwatch', 'gps', 'sports'], searchTerms: 'garmin instinct 2 gps smartwatch heart rate spo2 fitness',
  photos: [], thumbnail: '/images/products/elec-smartwatch.jpg',
  customAttributes: { material: 'Fibre-reinforced polymer', warranty: '1 Year Garmin' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.8, ratingCount: 35, reviews: [],
  variants: [
    { id: 'var-spw-grph', productId: 'prod-sports-watch', variantCode: 'WCH-SPW-GRP', title: 'Graphite', color: 'Graphite', unit: 'piece', price: 85000, salePrice: 78000, stockQty: 6, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/elec-smartwatch.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-necklace', skuCode: 'WCH-NCK-01', departmentId: 'dept-watches', categoryId: 'cat-rings',
  name: 'Gold-Plated Pendant Necklace', slug: 'gold-plated-pendant-necklace',
  brand: 'Jewels & Co',
  description: '18K gold-plated pendant necklace with delicate chain (45 cm). Minimalist teardrop design for everyday wear.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['necklace', 'pendant', 'gold', 'jewellery'], searchTerms: 'necklace pendant gold plated jewellery women everyday',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: '925 Sterling Silver + 18K Gold plating', warranty: '6 Months' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 28, reviews: [],
  variants: [
    { id: 'var-nck-gold', productId: 'prod-necklace', variantCode: 'WCH-NCK-GLD', title: 'Gold 45 cm', color: 'Gold', unit: 'piece', price: 1800, salePrice: 1500, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// FURNITURE  (dept-furniture)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-office-chair', skuCode: 'FRN-OCH-01', departmentId: 'dept-furniture', categoryId: 'cat-chairs',
  name: 'Ergonomic Mesh Office Chair', slug: 'ergonomic-mesh-office-chair',
  brand: 'ComfortPro',
  description: 'High-back ergonomic office chair with breathable mesh backrest, lumbar support, 360° swivel and height adjustment.',
  basePrice: 18500, salePrice: 15900, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['office chair', 'ergonomic', 'mesh', 'swivel'], searchTerms: 'office chair ergonomic mesh lumbar support swivel height adjustable',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Mesh back + Foam seat + Nylon base', dimensions: '65×65×120 cm', assembly: 'Self-assembly (tools included)' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 50, reviews: [],
  variants: [
    { id: 'var-och-black', productId: 'prod-office-chair', variantCode: 'FRN-OCH-BLK', title: 'Black', color: 'Black', unit: 'piece', price: 18500, salePrice: 15900, stockQty: 10, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-wooden-chair', skuCode: 'FRN-WCH-01', departmentId: 'dept-furniture', categoryId: 'cat-chairs',
  name: 'Solid Wood Dining Chair', slug: 'solid-wood-dining-chair',
  brand: 'CraftWood',
  description: 'Solid sheesham wood dining chair with woven rattan seat and straight legs. Durable, traditional and contemporary design.',
  basePrice: 8500, salePrice: 7200, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['dining chair', 'wood', 'sheesham', 'rattan'], searchTerms: 'dining chair wood sheesham rattan solid handmade traditional',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Sheesham Wood + Rattan', dimensions: '45×50×90 cm', assembly: 'No assembly required' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 28, reviews: [],
  variants: [
    { id: 'var-wch-nat', productId: 'prod-wooden-chair', variantCode: 'FRN-WCH-NAT', title: 'Natural Finish', color: 'Natural', unit: 'piece', price: 8500, salePrice: 7200, stockQty: 12, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-study-table', skuCode: 'FRN-STB-01', departmentId: 'dept-furniture', categoryId: 'cat-tables',
  name: 'Study / Computer Table', slug: 'study-computer-table',
  brand: 'CraftWood',
  description: 'Compact study/computer table with keyboard tray, side shelf and cable management. MDF with woodgrain finish.',
  basePrice: 12000, salePrice: 10500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 87,
  tags: ['study table', 'computer', 'desk', 'mdf'], searchTerms: 'study table computer desk keyboard tray shelf student office',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'MDF + Woodgrain laminate', dimensions: '100×55×75 cm', assembly: 'Self-assembly (manual included)' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-stb-wht', productId: 'prod-study-table', variantCode: 'FRN-STB-WHT', title: 'White', color: 'White', unit: 'piece', price: 12000, salePrice: 10500, stockQty: 8, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-stb-wgr', productId: 'prod-study-table', variantCode: 'FRN-STB-WGR', title: 'Walnut/Grey', color: 'Walnut Grey', unit: 'piece', price: 12000, salePrice: 10500, stockQty: 6, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-dining-table', skuCode: 'FRN-DTB-01', departmentId: 'dept-furniture', categoryId: 'cat-tables',
  name: '4-Seater Dining Table Set', slug: '4-seater-dining-table-set',
  brand: 'CraftWood',
  description: 'Sheesham wood 4-seater dining table with matching chairs. Solid wood construction, oil finish, traditional design.',
  basePrice: 55000, salePrice: 48000, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 88,
  tags: ['dining table', '4 seater', 'sheesham', 'set'], searchTerms: 'dining table 4 seater sheesham wood set chairs traditional',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Sheesham (Rosewood)', dimensions: '130×75 cm table, 4 chairs', assembly: 'Delivered assembled' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 25, reviews: [],
  variants: [
    { id: 'var-dtb-nat', productId: 'prod-dining-table', variantCode: 'FRN-DTB-NAT', title: 'Natural Finish', color: 'Natural', unit: 'piece', price: 55000, salePrice: 48000, stockQty: 4, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-bookshelf', skuCode: 'FRN-BSH-01', departmentId: 'dept-furniture', categoryId: 'cat-shelves-storage',
  name: '5-Tier Bookshelf', slug: '5-tier-bookshelf',
  brand: 'ClosetMaid',
  description: '5-tier freestanding bookshelf in engineered wood. Adjustable shelves, anti-tip hardware included. Modern minimalist design.',
  basePrice: 14500, salePrice: 12500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 85,
  tags: ['bookshelf', '5 tier', 'storage', 'mdf'], searchTerms: 'bookshelf 5 tier storage shelves engineered wood modern',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Engineered Wood (MDF)', dimensions: '80×25×180 cm', assembly: 'Self-assembly (easy)' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-bsh-wht', productId: 'prod-bookshelf', variantCode: 'FRN-BSH-WHT', title: 'White', color: 'White', unit: 'piece', price: 14500, salePrice: 12500, stockQty: 8, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-bsh-wal', productId: 'prod-bookshelf', variantCode: 'FRN-BSH-WAL', title: 'Walnut', color: 'Walnut', unit: 'piece', price: 14500, salePrice: 12500, stockQty: 6, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-wardrobe', skuCode: 'FRN-WRB-01', departmentId: 'dept-furniture', categoryId: 'cat-shelves-storage',
  name: '3-Door Wardrobe with Mirror', slug: '3-door-wardrobe-with-mirror',
  brand: 'CraftWood',
  description: 'Spacious 3-door wardrobe with full-length mirror on centre door, hanging rail and 4 inner shelves. Flat-pack delivery.',
  basePrice: 85000, salePrice: 75000, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['wardrobe', '3 door', 'mirror', 'bedroom'], searchTerms: 'wardrobe 3 door mirror bedroom storage hanging rail',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'MDF + Lacquer + Mirror', dimensions: '150×55×200 cm', assembly: 'Professional assembly available' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 20, reviews: [],
  variants: [
    { id: 'var-wrb-wht', productId: 'prod-wardrobe', variantCode: 'FRN-WRB-WHT', title: 'White with Mirror', color: 'White', unit: 'piece', price: 85000, salePrice: 75000, stockQty: 4, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-sofa-2seat', skuCode: 'FRN-SFA-01', departmentId: 'dept-furniture', categoryId: 'cat-chairs',
  name: '2-Seater Fabric Sofa', slug: '2-seater-fabric-sofa',
  brand: 'ComfortPro',
  description: 'Modern 2-seater upholstered sofa with high-density foam cushions, solid wood legs and removable cushion covers.',
  basePrice: 45000, salePrice: 39000, status: 'active', isFeatured: false, isNewArrival: true, promoEligible: true, popularityScore: 86,
  tags: ['sofa', '2 seater', 'fabric', 'modern'], searchTerms: 'sofa 2 seater fabric modern upholstered cushions wood legs',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Polyester fabric + High-density foam', dimensions: '145×75×85 cm', assembly: 'No assembly required' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 30, reviews: [],
  variants: [
    { id: 'var-sfa-grey', productId: 'prod-sofa-2seat', variantCode: 'FRN-SFA-GRY', title: 'Grey', color: 'Grey', unit: 'piece', price: 45000, salePrice: 39000, stockQty: 5, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-sfa-beige', productId: 'prod-sofa-2seat', variantCode: 'FRN-SFA-BGE', title: 'Beige', color: 'Beige', unit: 'piece', price: 45000, salePrice: 39000, stockQty: 4, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-coffee-table', skuCode: 'FRN-CFT-01', departmentId: 'dept-furniture', categoryId: 'cat-tables',
  name: 'Round Glass Coffee Table', slug: 'round-glass-coffee-table',
  brand: 'ComfortPro',
  description: 'Round tempered glass top coffee table with stainless steel frame. 60 cm diameter, modern and minimalist.',
  basePrice: 15000, salePrice: 12500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 80,
  tags: ['coffee table', 'glass', 'round', 'modern'], searchTerms: 'coffee table glass round tempered steel frame modern living room',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { material: 'Tempered Glass + Stainless Steel', dimensions: '60 cm diameter × 42 cm height', assembly: 'Minimal assembly' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 22, reviews: [],
  variants: [
    { id: 'var-cft-clr', productId: 'prod-coffee-table', variantCode: 'FRN-CFT-CLR', title: 'Clear Glass + Silver', color: 'Clear/Silver', unit: 'piece', price: 15000, salePrice: 12500, stockQty: 6, reservedQty: 0, lowStockThreshold: 1, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

// ─────────────────────────────────────────────
// AUTOMOTIVE & BIKE  (dept-automotive)
// ─────────────────────────────────────────────
addProduct({
  id: 'prod-bike-helmet', skuCode: 'AUT-BHM-01', departmentId: 'dept-automotive', categoryId: 'cat-helmets',
  name: 'LS2 Full-Face Motorcycle Helmet', slug: 'ls2-full-face-motorcycle-helmet',
  brand: 'LS2',
  description: 'LS2 FF353 Rapid full-face motorcycle helmet with Thermoplastic Alloy shell, anti-scratch visor and ventilation system.',
  basePrice: 12000, salePrice: 10500, status: 'active', isFeatured: true, isNewArrival: false, promoEligible: true, popularityScore: 90,
  tags: ['helmet', 'motorcycle', 'ls2', 'full face'], searchTerms: 'motorcycle helmet ls2 full face safety bike visor',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { compatibility: 'Universal motorcycle', certifications: 'ECE 22.05 Certified' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.7, ratingCount: 55, reviews: [],
  variants: [
    { id: 'var-bhm-m-blk', productId: 'prod-bike-helmet', variantCode: 'AUT-BHM-M-BLK', title: 'M / Black', size: 'M', color: 'Black', unit: 'piece', price: 12000, salePrice: 10500, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
    { id: 'var-bhm-l-wht', productId: 'prod-bike-helmet', variantCode: 'AUT-BHM-L-WHT', title: 'L / White', size: 'L', color: 'White', unit: 'piece', price: 12000, salePrice: 10500, stockQty: 12, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-car-shampoo', skuCode: 'AUT-CWS-01', departmentId: 'dept-automotive', categoryId: 'cat-car-care',
  name: 'Car Wash Shampoo & Wax (500 ml)', slug: 'car-wash-shampoo-wax-500ml',
  brand: 'Turtle Wax',
  description: 'Turtle Wax car wash and wax 2-in-1 formula. Cleans grime while adding protective wax shine in one step.',
  basePrice: 1800, salePrice: 1500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['car wash', 'turtle wax', 'shampoo', 'car care'], searchTerms: 'car wash shampoo wax turtle wax auto care cleaning',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { compatibility: 'All car paint types', certifications: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 35, reviews: [],
  variants: [
    { id: 'var-cws-500ml', productId: 'prod-car-shampoo', variantCode: 'AUT-CWS-500', title: '500 ml', unit: 'bottle', price: 1800, salePrice: 1500, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-tyre-inflator', skuCode: 'AUT-TYI-01', departmentId: 'dept-automotive', categoryId: 'cat-car-care',
  name: 'Digital Tyre Inflator (Portable)', slug: 'digital-tyre-inflator-portable',
  brand: 'Bosch',
  description: 'Bosch EasyPump portable digital tyre inflator. Auto shut-off at preset PSI, LED light and rechargeable battery.',
  basePrice: 8500, salePrice: 7200, status: 'active', isFeatured: true, isNewArrival: true, promoEligible: true, popularityScore: 88,
  tags: ['tyre inflator', 'bosch', 'portable', 'digital'], searchTerms: 'tyre inflator portable digital bosch pump car bike auto shutoff',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { compatibility: 'Cars, bikes, bicycles', certifications: 'CE' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 48, reviews: [],
  variants: [
    { id: 'var-tyi-std', productId: 'prod-tyre-inflator', variantCode: 'AUT-TYI-STD', title: 'Bosch EasyPump', unit: 'piece', price: 8500, salePrice: 7200, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-bike-chain', skuCode: 'AUT-BCH-01', departmentId: 'dept-automotive', categoryId: 'cat-bike-accessories',
  name: 'Bike Drive Chain 428 Standard', slug: 'bike-drive-chain-428-standard',
  brand: 'RK Chains',
  description: 'RK 428 standard motorcycle drive chain (120 links) for 70–125 cc bikes. High tensile strength, anti-rust coating.',
  basePrice: 2200, salePrice: 1900, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 82,
  tags: ['bike chain', 'rk', '428', 'motorcycle'], searchTerms: 'bike chain 428 rk motorcycle 70cc 125cc drive chain',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { compatibility: '70–125 cc motorcycles (428 pitch)', certifications: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.4, ratingCount: 30, reviews: [],
  variants: [
    { id: 'var-bch-120l', productId: 'prod-bike-chain', variantCode: 'AUT-BCH-120', title: '428 × 120 Links', unit: 'piece', price: 2200, salePrice: 1900, stockQty: 20, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-dash-cam', skuCode: 'AUT-DCM-01', departmentId: 'dept-automotive', categoryId: 'cat-car-care',
  name: 'Dash Cam Full HD 1080p', slug: 'dash-cam-full-hd-1080p',
  brand: 'Vantrue',
  description: 'Vantrue N1 Pro Full HD 1080p dashboard camera with 170° wide angle, night vision, loop recording and G-sensor.',
  basePrice: 7500, salePrice: 6500, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 85,
  tags: ['dash cam', 'camera', '1080p', 'car'], searchTerms: 'dash cam 1080p car camera wide angle night vision loop record',
  photos: [], thumbnail: '/images/products/elec-camera.jpg',
  customAttributes: { compatibility: 'Universal (12V car)', certifications: 'CE' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.5, ratingCount: 38, reviews: [],
  variants: [
    { id: 'var-dcm-std', productId: 'prod-dash-cam', variantCode: 'AUT-DCM-STD', title: '1080p 170° Wide', unit: 'piece', price: 7500, salePrice: 6500, stockQty: 12, reservedQty: 0, lowStockThreshold: 2, status: 'active', images: ['/images/products/elec-camera.jpg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-car-wax', skuCode: 'AUT-CWX-01', departmentId: 'dept-automotive', categoryId: 'cat-car-care',
  name: 'Meguiar\'s Car Wax Paste (311 g)', slug: 'meguiars-car-wax-paste',
  brand: "Meguiar's",
  description: "Meguiar's Ultimate Paste Wax with Meguiar's exclusive ThinFilm Technology. Deep, brilliant and long-lasting protection.",
  basePrice: 4500, salePrice: 3900, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 83,
  tags: ['car wax', "meguiar's", 'paste wax', 'detailing'], searchTerms: 'meguiars car wax paste detailing shine protection auto care',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { compatibility: 'All car paint types', certifications: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.6, ratingCount: 28, reviews: [],
  variants: [
    { id: 'var-cwx-311g', productId: 'prod-car-wax', variantCode: 'AUT-CWX-311', title: '311 g Tin', unit: 'piece', price: 4500, salePrice: 3900, stockQty: 15, reservedQty: 0, lowStockThreshold: 3, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-bike-mirror', skuCode: 'AUT-BMR-01', departmentId: 'dept-automotive', categoryId: 'cat-bike-accessories',
  name: 'Universal Motorcycle Side Mirror (Pair)', slug: 'universal-motorcycle-side-mirror-pair',
  brand: 'CRC',
  description: 'Universal round convex mirrors for 70–150 cc bikes. Chrome-plated stem, shatterproof glass, easy installation.',
  basePrice: 1200, salePrice: 980, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 78,
  tags: ['motorcycle mirror', 'side mirror', 'bike', 'universal'], searchTerms: 'motorcycle side mirror bike universal 70cc 125cc chrome pair',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { compatibility: '70–150 cc motorcycles (10 mm thread)', certifications: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.2, ratingCount: 42, reviews: [],
  variants: [
    { id: 'var-bmr-chrome', productId: 'prod-bike-mirror', variantCode: 'AUT-BMR-CHR', title: 'Chrome Pair', color: 'Chrome', unit: 'piece', price: 1200, salePrice: 980, stockQty: 25, reservedQty: 0, lowStockThreshold: 5, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});

addProduct({
  id: 'prod-car-cover', skuCode: 'AUT-CCV-01', departmentId: 'dept-automotive', categoryId: 'cat-car-care',
  name: 'Waterproof Car Cover (Sedan)', slug: 'waterproof-car-cover-sedan',
  brand: 'AutoCover',
  description: 'Waterproof all-weather car body cover for sedan-size vehicles. UV protection, anti-dust, with carry bag.',
  basePrice: 2800, salePrice: 2300, status: 'active', isFeatured: false, isNewArrival: false, promoEligible: true, popularityScore: 80,
  tags: ['car cover', 'waterproof', 'sedan', 'uv protection'], searchTerms: 'car cover waterproof sedan uv dust protection outdoor',
  photos: [], thumbnail: '/images/products/image-coming-soon.svg',
  customAttributes: { compatibility: 'Sedan (up to 4.6 m length)', certifications: 'N/A' },
  sizeGuideType: null, allowSubstitution: false, weightEstimated: false, ratingAvg: 4.3, ratingCount: 32, reviews: [],
  variants: [
    { id: 'var-ccv-silver', productId: 'prod-car-cover', variantCode: 'AUT-CCV-SLV', title: 'Silver', color: 'Silver', unit: 'piece', price: 2800, salePrice: 2300, stockQty: 18, reservedQty: 0, lowStockThreshold: 4, status: 'active', images: ['/images/products/image-coming-soon.svg'] },
  ],
  createdAt: now,
});
