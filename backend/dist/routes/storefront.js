"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
const http_1 = require("../http.js");
const store_1 = require("../lib/store.js");
const product_image_map_1 = require("../lib/product-image-map.js");
exports.dynamic = 'force-dynamic';
async function GET() {
    try {
        const db = (0, store_1.readDb)();
        const departments = db.departments
            .filter((d) => d.isActive)
            .sort((a, b) => a.sortOrder - b.sortOrder);
        const categories = db.categories
            .filter((c) => !c.isHidden && !c.isArchived)
            .sort((a, b) => a.sortOrder - b.sortOrder);
        const imageMap = (0, product_image_map_1.readProductImageMap)();
        const products = (Array.isArray(db.products) ? db.products : [])
            .filter((p) => p && p.status === 'active')
            .map((p) => {
            const mappedProduct = (0, product_image_map_1.productWithMappedImages)(p, (0, product_image_map_1.getProductImageMapping)(imageMap, p));
            return {
                ...mappedProduct,
                photos: Array.isArray(mappedProduct.photos) ? mappedProduct.photos : [],
                variants: (Array.isArray(mappedProduct.variants) ? mappedProduct.variants : []).filter((v) => v && v.status !== 'archived' && v.status !== 'hidden'),
            };
        });
        return http_1.NextResponse.json({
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
    }
    catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        console.error('[GET /api/storefront]', cause);
        return http_1.NextResponse.json({ error: `Could not load storefront: ${message}` }, { status: 500 });
    }
}
