type ProductImageSource = {
  productId?: string;
  images?: unknown;
  photos?: unknown;
  thumbnail?: unknown;
} | null | undefined;

type ProductWithVariants = {
  id?: string;
  departmentId?: string;
  images?: unknown;
  photos?: unknown;
  thumbnail?: unknown;
  variants?: ProductImageSource[] | null;
} | null | undefined;

function imageList(value: unknown): string[] {
  const candidates = Array.isArray(value) ? value : [value];
  return candidates
    .filter((item): item is string => (
      typeof item === 'string'
      && item.trim().length > 0
      && !/\.svg(?:[?#].*)?$/i.test(item.trim())
      && !/^data:image\/svg\+xml/i.test(item.trim())
    ))
    .map((item) => item.trim());
}

function dedupeImages(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (!seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function getProductImages(product?: ProductWithVariants, variant?: ProductImageSource): string[] {
  const selectedVariant = product?.id && variant?.productId && product.id !== variant.productId
    ? undefined
    : variant;

  const variantSpecific = dedupeImages([
    ...imageList(selectedVariant?.images),
    ...imageList(selectedVariant?.thumbnail),
  ]);

  // Show images belonging to the selected color/variant ONLY when available,
  // never mixing other colors' images or duplicating the same image.
  if (variantSpecific.length > 0) {
    return variantSpecific;
  }

  return dedupeImages([
    ...imageList(product?.images),
    ...imageList(product?.photos),
    ...imageList(product?.thumbnail),
  ]);
}

export function getProductCardImage(product?: ProductWithVariants, variant?: ProductImageSource): string {
  const selectedVariant = product?.id && variant?.productId && product.id !== variant.productId
    ? undefined
    : variant;

  // Always prefer the selected variant's image first so clicking color swatches
  // immediately updates the card image across ALL departments.
  return imageList(selectedVariant?.images)[0]
    ?? imageList(selectedVariant?.thumbnail)[0]
    ?? imageList(product?.thumbnail)[0]
    ?? imageList(product?.images)[0]
    ?? imageList(product?.photos)[0]
    ?? '';
}
