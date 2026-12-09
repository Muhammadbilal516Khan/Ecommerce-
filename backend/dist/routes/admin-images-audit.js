"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.POST = POST;
const http_1 = require("../http.js");
const promises_1 = require("node:fs/promises");
const node_path_1 = __importDefault(require("node:path"));
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
const product_images_1 = require("../lib/product-images.js");
const clothing_colors_1 = require("../lib/clothing-colors.js");
const product_image_map_1 = require("../lib/product-image-map.js");
exports.dynamic = 'force-dynamic';
const CLOTHING_DEPARTMENT_ID = 'dept-clothing';
const IMAGE_SET_VERSION = 'clothing-four-view-v1';
function hasColorHex(variant) {
    return Boolean(variant.colorHex && /^#[\da-f]{6}$/i.test(variant.colorHex));
}
function colorGroupKey(variant) {
    if (!hasColorHex(variant))
        return variant.id;
    return `${(variant.color || '').trim().toLowerCase()}|${(variant.colorHex || '').toLowerCase()}`;
}
async function auditAndRegenerateProduct(product, pendingLegacyImages) {
    for (const variant of product.variants) {
        variant.colorHex = (0, clothing_colors_1.clothingColorHex)(variant.color, variant.colorHex);
    }
    const failures = [];
    const generationFailures = [];
    const reviewCache = new Map();
    let reviewedImages = 0;
    const review = async (image, variant) => {
        const key = `${image}\u0000${variant.colorHex || ''}`;
        const cached = reviewCache.get(key);
        if (cached)
            return cached;
        const result = await (0, product_images_1.reviewProductImage)(image, (0, product_images_1.productImageContext)(product.name, product.designDescription || product.description, variant, product.departmentId));
        reviewedImages += 1;
        reviewCache.set(key, result);
        return result;
    };
    const firstColorVariant = product.variants.find(hasColorHex) || product.variants[0];
    const legacyImages = Array.from(new Set([
        ...(product.photos || []),
        ...pendingLegacyImages.filter((item) => item.productId === product.id).map((item) => item.image),
    ].filter(Boolean)));
    for (const image of legacyImages) {
        if (!image)
            continue;
        let reviewResult;
        if (firstColorVariant)
            reviewResult = await review(image, firstColorVariant);
        failures.push({
            productId: product.id,
            productName: product.name,
            variantId: firstColorVariant?.id || '',
            variantTitle: firstColorVariant?.title || 'No variant',
            color: firstColorVariant?.color || '',
            image,
            source: 'legacy-product-photo',
            reason: reviewResult?.accepted
                ? 'Legacy product-level image has no variant/color assignment; removed from clothing catalog.'
                : reviewResult?.reason || 'Legacy image has no variant to validate against; removed from clothing catalog.',
        });
    }
    const validCurrentSet = new Map();
    for (const variant of product.variants) {
        const currentImages = (variant.images || []).filter(Boolean);
        const results = [];
        for (const image of currentImages) {
            const result = await review(image, variant);
            results.push(result.accepted);
            if (!result.accepted) {
                failures.push({
                    productId: product.id,
                    productName: product.name,
                    variantId: variant.id,
                    variantTitle: variant.title,
                    color: variant.color || '',
                    image,
                    source: 'variant',
                    reason: result.reason,
                });
            }
        }
        validCurrentSet.set(variant.id, variant.imageSetVersion === IMAGE_SET_VERSION &&
            currentImages.length === 4 && results.length === 4 && results.every(Boolean));
    }
    const groups = new Map();
    for (const variant of product.variants) {
        const key = colorGroupKey(variant) || variant.id;
        groups.set(key, [...(groups.get(key) || []), variant]);
    }
    let referenceImages;
    let generatedVariants = 0;
    const views = ['front', 'back', 'detail', 'fabric'];
    for (const group of groups.values()) {
        const representative = group[0];
        if (!hasColorHex(representative)) {
            for (const variant of group) {
                variant.images = ['', '', '', ''];
                delete variant.imageSetVersion;
                for (const view of views) {
                    generationFailures.push({
                        productId: product.id,
                        productName: product.name,
                        variantId: variant.id,
                        variantTitle: variant.title,
                        color: variant.color || '',
                        view,
                        reason: 'A valid dominant colorHex is required before a clothing image can be generated or approved.',
                    });
                }
            }
            continue;
        }
        const groupImages = representative.images || [];
        const groupIsAlreadyValid = group.every((variant) => validCurrentSet.get(variant.id) &&
            (variant.images || []).length === 4 &&
            (variant.images || []).every((image, index) => image === groupImages[index]));
        let acceptedImages;
        if (groupIsAlreadyValid) {
            acceptedImages = groupImages;
        }
        else {
            acceptedImages = await (0, product_images_1.generateClothingImageSet)((0, product_images_1.productImageContext)(product.name, product.designDescription || product.description, representative, product.departmentId), product.id, representative.id, referenceImages);
            generatedVariants += group.length;
            acceptedImages.forEach((image, index) => {
                if (!image) {
                    generationFailures.push({
                        productId: product.id,
                        productName: product.name,
                        variantId: representative.id,
                        variantTitle: representative.title,
                        color: representative.color || '',
                        view: views[index],
                        reason: 'Image was rejected or could not be generated after three attempts; this view remains a placeholder.',
                    });
                }
            });
        }
        for (const variant of group) {
            variant.images = [...acceptedImages];
            if (acceptedImages.length === 4 && acceptedImages.every(Boolean)) {
                variant.imageSetVersion = IMAGE_SET_VERSION;
            }
            else {
                delete variant.imageSetVersion;
            }
        }
        if (!referenceImages && acceptedImages.some(Boolean))
            referenceImages = acceptedImages;
    }
    product.photos = [];
    return { failures, generationFailures, reviewedImages, generatedVariants };
}
async function POST(request) {
    const auth = await (0, auth_1.requireRole)(['ADMIN']);
    if (!auth.ok)
        return auth.response;
    const body = await request.json().catch(() => ({}));
    const db = (0, store_1.readDb)();
    const legacyQueuePath = node_path_1.default.join(process.cwd(), 'data', 'clothing-image-review-queue.json');
    let pendingLegacyImages = [];
    try {
        pendingLegacyImages = JSON.parse(await (0, promises_1.readFile)(legacyQueuePath, 'utf-8'));
    }
    catch {
        // The queue is optional until legacy clothing photos are migrated.
    }
    const clothingProducts = db.products.filter((product) => product.departmentId === CLOTHING_DEPARTMENT_ID && (!body.productId || product.id === body.productId));
    if (body.productId && clothingProducts.length === 0) {
        return http_1.NextResponse.json({ error: 'Clothing product not found.' }, { status: 404 });
    }
    const mismatchedImages = [];
    const generationFailures = [];
    let reviewedImages = 0;
    let generatedVariants = 0;
    try {
        for (const product of clothingProducts) {
            const result = await auditAndRegenerateProduct(product, pendingLegacyImages);
            mismatchedImages.push(...result.failures);
            generationFailures.push(...result.generationFailures);
            reviewedImages += result.reviewedImages;
            generatedVariants += result.generatedVariants;
            (0, store_1.appendAuditLog)(db, 'Clothing image audit', 'admin', 'CLOTHING_IMAGE_AUDIT', 'product', product.id, `${result.failures.length} failed clothing image checks; ${result.generationFailures.length} views remain placeholders.`);
            (0, store_1.writeDb)(db);
            (0, product_image_map_1.updateProductImageMapping)(product, product.variants.some((variant) => Boolean(variant.images?.[0])));
            pendingLegacyImages = pendingLegacyImages.filter((item) => item.productId !== product.id);
            await (0, promises_1.writeFile)(legacyQueuePath, JSON.stringify(pendingLegacyImages, null, 2), 'utf-8');
        }
    }
    catch (error) {
        const status = error instanceof product_images_1.ProductImageValidationError ? error.status : 502;
        const message = error instanceof Error ? error.message : 'Clothing image audit failed.';
        return http_1.NextResponse.json({ error: message, reviewedImages, mismatchedImages, generationFailures }, { status });
    }
    return http_1.NextResponse.json({
        scannedProducts: clothingProducts.length,
        reviewedImages,
        failedImages: mismatchedImages.length,
        mismatchedImages,
        generatedVariants,
        generationFailures,
    });
}
