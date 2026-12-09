"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dynamic = void 0;
exports.GET = GET;
exports.POST = POST;
exports.PATCH = PATCH;
exports.DELETE = DELETE;
const http_1 = require("../http.js");
const auth_1 = require("../lib/auth.js");
const store_1 = require("../lib/store.js");
const colors_1 = require("../lib/colors.js");
const clothing_colors_1 = require("../lib/clothing-colors.js");
const product_image_map_1 = require("../lib/product-image-map.js");
const product_images_1 = require("../lib/product-images.js");
exports.dynamic = 'force-dynamic';
async function GET() {
    const auth = await (0, auth_1.requireRole)(['ADMIN']);
    if (!auth.ok)
        return auth.response;
    const db = (0, store_1.readDb)();
    return http_1.NextResponse.json({
        departments: db.departments.sort((a, b) => a.sortOrder - b.sortOrder),
        categories: db.categories.sort((a, b) => a.sortOrder - b.sortOrder),
        products: db.products,
        inventoryAdjustments: db.inventoryAdjustments,
    });
}
async function POST(req) {
    const auth = await (0, auth_1.requireRole)(['ADMIN']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json();
    const db = (0, store_1.readDb)();
    const actorName = auth.user.fullName;
    const actorRole = 'admin';
    if (body.entity === 'department') {
        const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const dept = {
            id: `dept-${Date.now()}`,
            slug,
            name: body.name,
            description: body.description || '',
            icon: body.icon || 'Package',
            bannerColor: 'from-slate-700 to-slate-900',
            sortOrder: db.departments.length + 1,
            isActive: true,
            deliveryType: body.deliveryType || 'standard',
            returnPolicy: body.returnPolicy || '7 days standard return',
            exchangePolicy: body.exchangePolicy || '7 days size/variant exchange',
            customFieldSchema: body.customFieldSchema || [],
        };
        db.departments.push(dept);
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'CREATE_DEPARTMENT', 'department', dept.id, `Added department ${dept.name}`);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ department: dept }, { status: 201 });
    }
    if (body.entity === 'category') {
        const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const cat = {
            id: `cat-${Date.now()}`,
            departmentId: body.departmentId,
            slug,
            name: body.name,
            sortOrder: db.categories.length + 1,
            isHidden: false,
            isArchived: false,
        };
        db.categories.push(cat);
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'CREATE_CATEGORY', 'category', cat.id, `Added category ${cat.name}`);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ category: cat }, { status: 201 });
    }
    if (body.entity === 'product') {
        const id = `prod-${Date.now()}`;
        const slug = `${body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
        const price = Number(body.basePrice || 0);
        const salePrice = body.salePrice ? Number(body.salePrice) : null;
        const skuPrefix = body.skuCode?.trim() || `SKU-${Date.now().toString().slice(-5)}`;
        let builtVariants = [];
        if (Array.isArray(body.variants) && body.variants.length > 0) {
            builtVariants = body.variants.map((raw, idx) => {
                const vColor = typeof raw.color === 'string' ? raw.color.trim() : '';
                const vColorHex = typeof raw.colorHex === 'string' && raw.colorHex.trim()
                    ? raw.colorHex.trim()
                    : body.departmentId === 'dept-clothing'
                        ? (0, clothing_colors_1.inferClothingColorHex)(vColor)
                        : (0, colors_1.inferColorHex)(vColor);
                const vPrice = Number(raw.price ?? price);
                const vSale = raw.salePrice !== undefined && raw.salePrice !== null && raw.salePrice !== ''
                    ? Number(raw.salePrice)
                    : null;
                const vStock = Math.max(0, Math.floor(Number(raw.stockQty ?? 0)));
                const vImages = Array.isArray(raw.images)
                    ? raw.images.filter((img) => typeof img === 'string' && img.trim().length > 0)
                    : [];
                const vSize = typeof raw.size === 'string' && raw.size.trim() ? raw.size.trim() : undefined;
                const vStorage = typeof raw.storage === 'string' && raw.storage.trim() ? raw.storage.trim() : undefined;
                const autoTitle = (typeof raw.title === 'string' && raw.title.trim()) ||
                    [vColor, vSize || vStorage].filter(Boolean).join(' / ') ||
                    `Variant ${idx + 1}`;
                return {
                    id: `var-${Date.now()}-${idx}`,
                    productId: id,
                    variantCode: (typeof raw.variantCode === 'string' && raw.variantCode.trim()) ||
                        `${skuPrefix}-${idx + 1}`,
                    title: autoTitle,
                    size: vSize,
                    color: vColor || undefined,
                    colorHex: vColorHex,
                    images: vImages,
                    storage: vStorage,
                    unit: raw.unit || body.unit || 'piece',
                    packSize: typeof raw.packSize === 'string' ? raw.packSize : undefined,
                    price: vPrice,
                    salePrice: vSale,
                    stockQty: vStock,
                    reservedQty: 0,
                    lowStockThreshold: Number(raw.lowStockThreshold ?? 5),
                    status: raw.status || (vStock > 0 ? 'active' : 'unavailable'),
                    batchNumber: typeof raw.batchNumber === 'string' ? raw.batchNumber : undefined,
                    expiryDate: typeof raw.expiryDate === 'string' ? raw.expiryDate : undefined,
                };
            });
        }
        else {
            const stockQty = Number(body.initialStock ?? 10);
            const variantId = `var-${Date.now()}`;
            const variantColor = typeof body.color === 'string' ? body.color.trim() : '';
            const variantColorHex = typeof body.colorHex === 'string' && body.colorHex.trim()
                ? body.colorHex.trim()
                : body.departmentId === 'dept-clothing'
                    ? (0, clothing_colors_1.inferClothingColorHex)(variantColor)
                    : (0, colors_1.inferColorHex)(variantColor);
            const variant = {
                id: variantId,
                productId: id,
                variantCode: `${skuPrefix}-DEF`,
                title: body.variantTitle || 'Standard',
                size: body.size || undefined,
                color: variantColor || undefined,
                colorHex: variantColorHex,
                images: [],
                unit: body.unit || 'piece',
                packSize: body.packSize || undefined,
                price,
                salePrice,
                stockQty,
                reservedQty: 0,
                lowStockThreshold: 5,
                status: stockQty > 0 ? 'active' : 'unavailable',
                batchNumber: body.batchNumber || undefined,
                expiryDate: body.expiryDate || undefined,
            };
            if (typeof body.imageUrl === 'string' && body.imageUrl.trim()) {
                if (body.imageUrl.trim().startsWith('/images/')) {
                    variant.images = [body.imageUrl.trim()];
                }
                else {
                    try {
                        const context = (0, product_images_1.productImageContext)(body.name, body.designDescription || body.description || '', variant, body.departmentId);
                        if (body.departmentId === 'dept-clothing') {
                            const candidate = body.imageUrl.trim();
                            const review = await (0, product_images_1.reviewProductImage)(candidate, context);
                            variant.images = await (0, product_images_1.generateClothingImageSet)(context, id, variantId, review.accepted ? Array(4).fill(candidate) : undefined);
                            variant.imageSetVersion = variant.images.length === 4 && variant.images.every(Boolean)
                                ? 'clothing-four-view-v1'
                                : undefined;
                        }
                        else {
                            variant.images = [await (0, product_images_1.validateAndStoreProductImage)(body.imageUrl.trim(), context, id, variantId)];
                        }
                    }
                    catch (error) {
                        const status = error instanceof product_images_1.ProductImageValidationError ? error.status : 502;
                        const message = error instanceof Error ? error.message : 'The product image could not be validated.';
                        return http_1.NextResponse.json({ error: message }, { status });
                    }
                }
            }
            builtVariants = [variant];
        }
        const firstImg = builtVariants.flatMap((v) => v.images || []).find(Boolean);
        const product = {
            id,
            skuCode: skuPrefix,
            departmentId: body.departmentId,
            categoryId: body.categoryId,
            name: body.name,
            slug,
            brand: body.brand || 'OmniMart',
            description: body.description || '',
            basePrice: price,
            salePrice,
            status: body.status || 'active',
            isFeatured: Boolean(body.isFeatured),
            isNewArrival: true,
            promoEligible: body.promoEligible !== false,
            popularityScore: 50,
            tags: body.tags || [],
            searchTerms: body.searchTerms || body.name,
            photos: [],
            thumbnail: firstImg,
            images: [...new Set(builtVariants.flatMap((v) => v.images || []).filter(Boolean))],
            customAttributes: body.customAttributes || {},
            sizeGuideType: body.sizeGuideType || null,
            allowSubstitution: Boolean(body.allowSubstitution),
            weightEstimated: Boolean(body.weightEstimated),
            ratingAvg: 0,
            ratingCount: 0,
            reviews: [],
            variants: builtVariants,
            createdAt: new Date().toISOString(),
        };
        db.products.unshift(product);
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'CREATE_PRODUCT', 'product', product.skuCode, `Created product ${product.name} (${builtVariants.length} variants)`);
        (0, store_1.writeDb)(db);
        (0, product_image_map_1.updateProductImageMapping)(product, Boolean(firstImg));
        return http_1.NextResponse.json({ product }, { status: 201 });
    }
    return http_1.NextResponse.json({ error: 'Unknown entity type' }, { status: 400 });
}
async function PATCH(req) {
    const auth = await (0, auth_1.requireRole)(['ADMIN']);
    if (!auth.ok)
        return auth.response;
    const body = await req.json();
    const db = (0, store_1.readDb)();
    const actorName = auth.user.fullName;
    const actorRole = 'admin';
    if (body.action === 'update_product_full') {
        const product = db.products.find((p) => p.id === body.productId);
        if (!product)
            return http_1.NextResponse.json({ error: 'Product not found' }, { status: 404 });
        if (typeof body.name === 'string' && body.name.trim())
            product.name = body.name.trim();
        if (typeof body.brand === 'string' && body.brand.trim())
            product.brand = body.brand.trim();
        if (typeof body.departmentId === 'string' && body.departmentId)
            product.departmentId = body.departmentId;
        if (typeof body.categoryId === 'string' && body.categoryId)
            product.categoryId = body.categoryId;
        if (typeof body.description === 'string')
            product.description = body.description;
        if (body.basePrice !== undefined)
            product.basePrice = Number(body.basePrice);
        if (body.salePrice !== undefined) {
            product.salePrice = body.salePrice === null || body.salePrice === '' ? null : Number(body.salePrice);
        }
        if (body.status)
            product.status = body.status;
        if (body.sizeGuideType !== undefined)
            product.sizeGuideType = body.sizeGuideType || null;
        if (body.isFeatured !== undefined)
            product.isFeatured = Boolean(body.isFeatured);
        if (Array.isArray(body.variants) && body.variants.length > 0) {
            const existingById = new Map(product.variants.map((v) => [v.id, v]));
            product.variants = body.variants.map((raw, idx) => {
                const existing = typeof raw.id === 'string' ? existingById.get(raw.id) : undefined;
                const vColor = typeof raw.color === 'string' ? raw.color.trim() : '';
                const vColorHex = typeof raw.colorHex === 'string' && raw.colorHex.trim()
                    ? raw.colorHex.trim()
                    : product.departmentId === 'dept-clothing'
                        ? (0, clothing_colors_1.inferClothingColorHex)(vColor)
                        : (0, colors_1.inferColorHex)(vColor);
                const vStock = Math.max(0, Math.floor(Number(raw.stockQty ?? existing?.stockQty ?? 0)));
                const reservedQty = existing?.reservedQty ?? 0;
                const vImages = Array.isArray(raw.images)
                    ? raw.images.filter((img) => typeof img === 'string' && img.trim().length > 0)
                    : existing?.images || [];
                const vSize = typeof raw.size === 'string' && raw.size.trim() ? raw.size.trim() : undefined;
                const vStorage = typeof raw.storage === 'string' && raw.storage.trim() ? raw.storage.trim() : undefined;
                const autoTitle = (typeof raw.title === 'string' && raw.title.trim()) ||
                    [vColor, vSize || vStorage].filter(Boolean).join(' / ') ||
                    existing?.title ||
                    `Variant ${idx + 1}`;
                return {
                    id: existing?.id || `var-${Date.now()}-${idx}`,
                    productId: product.id,
                    variantCode: (typeof raw.variantCode === 'string' && raw.variantCode.trim()) ||
                        existing?.variantCode ||
                        `${product.skuCode}-${idx + 1}`,
                    title: autoTitle,
                    size: vSize,
                    color: vColor || undefined,
                    colorHex: vColorHex,
                    images: vImages,
                    storage: vStorage,
                    unit: raw.unit || existing?.unit || 'piece',
                    packSize: typeof raw.packSize === 'string' ? raw.packSize : existing?.packSize,
                    price: Number(raw.price ?? product.basePrice),
                    salePrice: raw.salePrice !== undefined && raw.salePrice !== null && raw.salePrice !== ''
                        ? Number(raw.salePrice)
                        : null,
                    stockQty: vStock,
                    reservedQty,
                    lowStockThreshold: Number(raw.lowStockThreshold ?? existing?.lowStockThreshold ?? 5),
                    status: raw.status ||
                        (vStock - reservedQty > 0 ? 'active' : 'unavailable'),
                    batchNumber: typeof raw.batchNumber === 'string' ? raw.batchNumber : existing?.batchNumber,
                    expiryDate: typeof raw.expiryDate === 'string' ? raw.expiryDate : existing?.expiryDate,
                };
            });
        }
        const allImgs = [...new Set(product.variants.flatMap((v) => v.images || []).filter(Boolean))];
        if (allImgs.length > 0) {
            product.thumbnail = allImgs[0];
            product.images = allImgs;
        }
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'UPDATE_PRODUCT_VARIANTS', 'product', product.skuCode, `Updated ${product.name} (${product.variants.length} variants)`);
        (0, store_1.writeDb)(db);
        (0, product_image_map_1.updateProductImageMapping)(product, Boolean(allImgs[0]));
        return http_1.NextResponse.json({ product });
    }
    if (body.action === 'set_variant_image') {
        const product = db.products.find((p) => p.id === body.productId);
        const variant = product?.variants.find((v) => v.id === body.variantId);
        if (!product || !variant) {
            return http_1.NextResponse.json({ error: 'Product variant not found' }, { status: 404 });
        }
        if (typeof body.imageUrl !== 'string' || !body.imageUrl.trim()) {
            return http_1.NextResponse.json({ error: 'An image URL is required.' }, { status: 400 });
        }
        variant.colorHex = (typeof body.colorHex === 'string' && body.colorHex.trim())
            ? body.colorHex.trim()
            : variant.colorHex || (product.departmentId === 'dept-clothing'
                ? (0, clothing_colors_1.inferClothingColorHex)(variant.color)
                : (0, colors_1.inferColorHex)(variant.color));
        try {
            const context = (0, product_images_1.productImageContext)(product.name, product.designDescription || product.description, variant, product.departmentId);
            if (product.departmentId === 'dept-clothing') {
                const candidate = body.imageUrl.trim();
                const review = await (0, product_images_1.reviewProductImage)(candidate, context);
                const referenceVariant = product.variants.find((other) => other.id !== variant.id &&
                    other.imageSetVersion === 'clothing-four-view-v1' &&
                    other.images?.length === 4 &&
                    other.images.every(Boolean));
                variant.images = await (0, product_images_1.generateClothingImageSet)(context, product.id, variant.id, referenceVariant?.images || (review.accepted ? Array(4).fill(candidate) : undefined));
                variant.imageSetVersion = variant.images.length === 4 && variant.images.every(Boolean)
                    ? 'clothing-four-view-v1'
                    : undefined;
            }
            else {
                variant.images = [await (0, product_images_1.validateAndStoreProductImage)(body.imageUrl.trim(), context, product.id, variant.id)];
            }
        }
        catch (error) {
            const status = error instanceof product_images_1.ProductImageValidationError ? error.status : 502;
            const message = error instanceof Error ? error.message : 'The product image could not be validated.';
            return http_1.NextResponse.json({ error: message }, { status });
        }
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'SET_VARIANT_IMAGE', 'product_variant', variant.variantCode, `Validated image for ${product.name} / ${variant.title}`);
        (0, store_1.writeDb)(db);
        (0, product_image_map_1.updateProductImageMapping)(product, Boolean(variant.images?.[0]));
        return http_1.NextResponse.json({ product, variant });
    }
    if (body.action === 'adjust_stock') {
        const product = db.products.find((p) => p.id === body.productId);
        const variant = product?.variants.find((v) => v.id === body.variantId);
        if (!product || !variant) {
            return http_1.NextResponse.json({ error: 'Product variant not found' }, { status: 404 });
        }
        const delta = Number(body.deltaQty || 0);
        const reason = body.reason?.trim();
        if (!reason) {
            return http_1.NextResponse.json({ error: 'A reason is required for every manual stock adjustment.' }, { status: 400 });
        }
        const previousQty = variant.stockQty;
        const newQty = Math.max(0, previousQty + delta);
        variant.stockQty = newQty;
        variant.status = newQty - variant.reservedQty > 0 ? 'active' : 'unavailable';
        db.inventoryAdjustments.unshift({
            id: `adj-${Date.now()}`,
            variantId: variant.id,
            productName: product.name,
            variantTitle: variant.title,
            deltaQty: newQty - previousQty,
            previousQty,
            newQty,
            reason,
            adjustedBy: actorName,
            createdAt: new Date().toISOString(),
        });
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'INVENTORY_ADJUSTMENT', 'product_variant', variant.variantCode, `${previousQty} -> ${newQty} (${reason})`);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ product });
    }
    if (body.action === 'update_product_status') {
        const product = db.products.find((p) => p.id === body.productId);
        if (!product)
            return http_1.NextResponse.json({ error: 'Product not found' }, { status: 404 });
        const prev = product.status;
        product.status = body.status;
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'PRODUCT_STATUS_CHANGE', 'product', product.skuCode, `${prev} -> ${product.status}`);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ product });
    }
    if (body.action === 'update_product_price') {
        const product = db.products.find((p) => p.id === body.productId);
        if (!product)
            return http_1.NextResponse.json({ error: 'Product not found' }, { status: 404 });
        const oldPrice = product.basePrice;
        product.basePrice = Number(body.basePrice);
        product.salePrice = body.salePrice ? Number(body.salePrice) : null;
        product.variants.forEach((v) => {
            v.price = product.basePrice;
            v.salePrice = product.salePrice;
        });
        (0, store_1.appendAuditLog)(db, actorName, actorRole, 'PRICE_CHANGE', 'product', product.skuCode, `Base price ${oldPrice} -> ${product.basePrice}`);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ product });
    }
    if (body.action === 'toggle_department') {
        const dept = db.departments.find((d) => d.id === body.departmentId);
        if (!dept)
            return http_1.NextResponse.json({ error: 'Department not found' }, { status: 404 });
        if (body.isActive !== undefined)
            dept.isActive = Boolean(body.isActive);
        if (body.sortOrder !== undefined)
            dept.sortOrder = Number(body.sortOrder);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ department: dept });
    }
    if (body.action === 'toggle_category') {
        const cat = db.categories.find((c) => c.id === body.categoryId);
        if (!cat)
            return http_1.NextResponse.json({ error: 'Category not found' }, { status: 404 });
        if (body.isHidden !== undefined)
            cat.isHidden = Boolean(body.isHidden);
        if (body.isArchived !== undefined)
            cat.isArchived = Boolean(body.isArchived);
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({ category: cat });
    }
    return http_1.NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
async function DELETE(req) {
    const auth = await (0, auth_1.requireRole)(['ADMIN']);
    if (!auth.ok)
        return auth.response;
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('productId');
    const actorName = auth.user.fullName;
    if (!productId) {
        return http_1.NextResponse.json({ error: 'productId required' }, { status: 400 });
    }
    const db = (0, store_1.readDb)();
    const product = db.products.find((p) => p.id === productId);
    if (!product) {
        return http_1.NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }
    // Requirement 4.2: Archive or deactivate products linked to past orders so order history remains intact
    const linkedToOrders = db.orders.some((o) => o.items.some((item) => item.productId === productId));
    if (linkedToOrders) {
        product.status = 'archived';
        (0, store_1.appendAuditLog)(db, actorName, 'admin', 'ARCHIVE_PRODUCT', 'product', product.skuCode, 'Archived instead of hard delete because product is linked to past orders.');
        (0, store_1.writeDb)(db);
        return http_1.NextResponse.json({
            archived: true,
            message: 'Product is linked to past orders, so it was safely archived to preserve order history.',
            product,
        });
    }
    db.products = db.products.filter((p) => p.id !== productId);
    (0, store_1.appendAuditLog)(db, actorName, 'admin', 'DELETE_PRODUCT', 'product', product.skuCode, `Deleted product ${product.name}`);
    (0, store_1.writeDb)(db);
    return http_1.NextResponse.json({ deleted: true });
}
