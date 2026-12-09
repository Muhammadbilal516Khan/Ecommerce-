import { NextResponse } from '@/http';
import { readDb } from '@/lib/store';
import { getProductImageMapping, productWithMappedImages, readProductImageMap } from '@/lib/product-image-map';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = readDb();

    const departments = db.departments
      .filter((d) => d.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const categories = db.categories
      .filter((c) => !c.isHidden && !c.isArchived)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const imageMap = readProductImageMap();
    const products = (Array.isArray(db.products) ? db.products : [])
      .filter((p) => p && p.status === 'active')
      .map((p) => {
        const mappedProduct = productWithMappedImages(p, getProductImageMapping(imageMap, p));
        return {
          ...mappedProduct,
          photos: Array.isArray(mappedProduct.photos) ? mappedProduct.photos : [],
          variants: (Array.isArray(mappedProduct.variants) ? mappedProduct.variants : []).filter(
          (v) => v && v.status !== 'archived' && v.status !== 'hidden'
          ),
        };
      });

    return NextResponse.json({
      departments,
      categories,
      products,
      deliveryZones: db.deliveryZones.filter((z) => z.isActive),
      deliverySlots: db.deliverySlots.filter((s) => s.isActive),
      coupons: db.coupons.filter((c) => c.isActive).map((c) => ({
        code: c.code,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
      })),
      settings: db.settings,
    });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    console.error('[GET /api/storefront]', cause);
    return NextResponse.json({ error: `Could not load storefront: ${message}` }, { status: 500 });
  }
}
