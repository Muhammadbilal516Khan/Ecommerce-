import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Product } from './types';

export interface ProductImageMapping {
  productId: string;
  productName: string;
  departmentId: string;
  categoryId: string;
  primaryImage: string;
  galleryImages: string[];
  variantImages: Record<string, string[]>;
  sha256?: string;
  verified: boolean;
}

const MAP_PATH = path.join(process.cwd(), 'data', 'product-image-map.json');

export function readProductImageMap(): Record<string, ProductImageMapping> {
  try {
    return JSON.parse(fs.readFileSync(MAP_PATH, 'utf8')) as Record<string, ProductImageMapping>;
  } catch {
    return {};
  }
}

export function isProductImageMappingVerified(
  product: Product,
  mapping?: ProductImageMapping
): mapping is ProductImageMapping {
  return Boolean(
    mapping?.verified === true &&
    mapping.productId === product.id &&
    mapping.productName === product.name &&
    mapping.departmentId === product.departmentId &&
    mapping.categoryId === product.categoryId &&
    mapping.primaryImage
  );
}

export function getProductImageMapping(
  mappings: Record<string, ProductImageMapping>,
  product: Product
): ProductImageMapping | undefined {
  const compositeKey = `${product.id}::${product.slug}`;
  const composite = mappings[compositeKey];
  if (isProductImageMappingVerified(product, composite)) {
    return composite;
  }
  return mappings[product.id];
}

export function productWithMappedImages(product: Product, mapping?: ProductImageMapping): Product {
  if (!isProductImageMappingVerified(product, mapping)) {
    return {
      ...product,
      thumbnail: undefined,
      images: [],
      photos: [],
      variants: product.variants.map((variant) => ({ ...variant, thumbnail: undefined, images: [] })),
    };
  }

  return {
    ...product,
    thumbnail: mapping.primaryImage,
    images: mapping.galleryImages,
    photos: [],
    variants: product.variants.map((variant) => ({
      ...variant,
      thumbnail: undefined,
      images: mapping.variantImages[variant.id] || [],
    })),
  };
}

export function updateProductImageMapping(product: Product, verified: boolean): void {
  const mappings = readProductImageMap();
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const selectedVariant = variants.find((variant) =>
    variant.status === 'active' && variant.stockQty - variant.reservedQty > 0
  ) || variants[0];
  const primaryImage = product.departmentId === 'dept-clothing'
    ? selectedVariant?.images?.[0] || ''
    : product.thumbnail || selectedVariant?.images?.[0] || '';
  const galleryImages = [...new Set([
    ...(product.images || []),
    ...variants.flatMap((variant) => variant.images || []),
  ].filter(Boolean))];
  const mapping: ProductImageMapping = {
    productId: product.id,
    productName: product.name,
    departmentId: product.departmentId,
    categoryId: product.categoryId,
    primaryImage,
    galleryImages,
    variantImages: Object.fromEntries(variants.map((variant) => [variant.id, variant.images || []])),
    verified: Boolean(verified && primaryImage),
  };

  if (primaryImage.startsWith('/images/')) {
    const filePath = path.resolve(process.cwd(), 'public', primaryImage.slice(1));
    if (filePath.startsWith(`${path.resolve(process.cwd(), 'public')}${path.sep}`) && fs.existsSync(filePath)) {
      mapping.sha256 = createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
    }
  }

  mappings[product.id] = mapping;
  fs.writeFileSync(MAP_PATH, `${JSON.stringify(mappings, null, 2)}\n`, 'utf8');
}