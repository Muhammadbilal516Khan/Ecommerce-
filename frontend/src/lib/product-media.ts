import videoManifest from './product-video-manifest.json';
import type { Product } from './types';

export type Model3DType =
  | 'shoe'
  | 'watch'
  | 'bottle'
  | 'electronics'
  | 'bag'
  | 'apparel'
  | 'appliance'
  | 'package';

interface VideoManifestEntry {
  videoUrl: string;
  frames: number;
}

const MANIFEST = videoManifest as Record<string, VideoManifestEntry>;

export function getProductVideoUrl(productId: string): string | null {
  return MANIFEST[productId]?.videoUrl || null;
}

export function getProduct3DProfile(product: Product): {
  modelType: Model3DType;
  label: string;
} {
  const hay = `${product.name} ${product.slug} ${product.searchTerms || ''}`.toLowerCase();

  if (
    product.departmentId === 'dept-footwear' ||
    /\b(shoe|sneaker|runner|boot|heel|sandal|loafer|slipper|chappal|khussa|flip-?flop|stud|flat)\b/.test(hay)
  ) {
    return { modelType: 'shoe', label: '3D 360° Shoe' };
  }

  if (/\b(watch|smartwatch|band|tracker)\b/.test(hay)) {
    return { modelType: 'watch', label: '3D 360° Watch' };
  }

  if (
    /\b(bottle|oil|shampoo|conditioner|lotion|serum|face wash|cleanser|perfume|spray|honey|syrup|juice|milk|ghee|jar|flask|thermos|kettle)\b/.test(hay)
  ) {
    return { modelType: 'bottle', label: '3D 360° Bottle' };
  }

  if (
    product.departmentId === 'dept-bags' ||
    /\b(bag|backpack|suitcase|luggage|tote|wallet|handbag|duffel|pouch)\b/.test(hay)
  ) {
    return { modelType: 'bag', label: '3D 360° Bag' };
  }

  if (
    product.departmentId === 'dept-electronics' ||
    product.departmentId === 'dept-mobiles' ||
    product.departmentId === 'dept-computers' ||
    /\b(phone|smartphone|laptop|tablet|earbud|headphone|speaker|power\s?bank|charger|monitor|camera|printer|router|console)\b/.test(hay)
  ) {
    return { modelType: 'electronics', label: '3D 360° Tech' };
  }

  if (product.departmentId === 'dept-clothing') {
    return { modelType: 'apparel', label: '3D 360° Apparel' };
  }

  if (product.departmentId === 'dept-home') {
    return { modelType: 'appliance', label: '3D 360° Home' };
  }

  return { modelType: 'package', label: '3D 360° View' };
}

/**
 * Interleaves featured & discounted products across departments so the
 * continuous Featured Deals & Top Picks carousel showcases Shoes, Tech,
 * Clothing, Kitchen, Beauty, and Grocery deals evenly — prioritizing
 * products that have showcase videos and multi-color/multi-angle sets.
 */
export function getInterleavedFeaturedDeals(products: Product[]): Product[] {
  const deals = products.filter(
    (p) => (p.salePrice ?? p.basePrice) < p.basePrice || p.isFeatured || Boolean(MANIFEST[p.id])
  );

  const buckets = new Map<string, Product[]>();
  const deptPriority = [
    'dept-footwear',
    'dept-electronics',
    'dept-clothing',
    'dept-home',
    'dept-beauty',
    'dept-grocery',
    'dept-health',
  ];

  for (const p of deals) {
    const list = buckets.get(p.departmentId) || [];
    list.push(p);
    buckets.set(p.departmentId, list);
  }

  // Sort each department bucket: products with video first, then higher discount, then popularity
  for (const list of buckets.values()) {
    list.sort((a, b) => {
      const aVid = MANIFEST[a.id] ? 1 : 0;
      const bVid = MANIFEST[b.id] ? 1 : 0;
      if (bVid !== aVid) return bVid - aVid;
      const aDisc = (a.basePrice - (a.salePrice ?? a.basePrice)) / Math.max(1, a.basePrice);
      const bDisc = (b.basePrice - (b.salePrice ?? b.basePrice)) / Math.max(1, b.basePrice);
      if (bDisc !== aDisc) return bDisc - aDisc;
      return b.popularityScore - a.popularityScore;
    });
  }

  const orderedDepts = [
    ...deptPriority.filter((d) => buckets.has(d)),
    ...Array.from(buckets.keys()).filter((d) => !deptPriority.includes(d)),
  ];

  const result: Product[] = [];
  let round = 0;
  let added = true;
  while (added) {
    added = false;
    for (const deptId of orderedDepts) {
      const list = buckets.get(deptId);
      if (list && round < list.length) {
        result.push(list[round]);
        added = true;
      }
    }
    round++;
  }

  return result;
}
