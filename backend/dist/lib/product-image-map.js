"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.readProductImageMap = readProductImageMap;
exports.isProductImageMappingVerified = isProductImageMappingVerified;
exports.getProductImageMapping = getProductImageMapping;
exports.productWithMappedImages = productWithMappedImages;
exports.updateProductImageMapping = updateProductImageMapping;
const node_crypto_1 = require("node:crypto");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const MAP_PATH = node_path_1.default.join(process.cwd(), 'data', 'product-image-map.json');
function readProductImageMap() {
    try {
        return JSON.parse(node_fs_1.default.readFileSync(MAP_PATH, 'utf8'));
    }
    catch {
        return {};
    }
}
function isProductImageMappingVerified(product, mapping) {
    return Boolean(mapping?.verified === true &&
        mapping.productId === product.id &&
        mapping.productName === product.name &&
        mapping.departmentId === product.departmentId &&
        mapping.categoryId === product.categoryId &&
        mapping.primaryImage);
}
function getProductImageMapping(mappings, product) {
    const compositeKey = `${product.id}::${product.slug}`;
    const composite = mappings[compositeKey];
    if (isProductImageMappingVerified(product, composite)) {
        return composite;
    }
    return mappings[product.id];
}
function productWithMappedImages(product, mapping) {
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
function updateProductImageMapping(product, verified) {
    const mappings = readProductImageMap();
    const variants = Array.isArray(product.variants) ? product.variants : [];
    const selectedVariant = variants.find((variant) => variant.status === 'active' && variant.stockQty - variant.reservedQty > 0) || variants[0];
    const primaryImage = product.departmentId === 'dept-clothing'
        ? selectedVariant?.images?.[0] || ''
        : product.thumbnail || selectedVariant?.images?.[0] || '';
    const galleryImages = [...new Set([
            ...(product.images || []),
            ...variants.flatMap((variant) => variant.images || []),
        ].filter(Boolean))];
    const mapping = {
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
        const filePath = node_path_1.default.resolve(process.cwd(), 'public', primaryImage.slice(1));
        if (filePath.startsWith(`${node_path_1.default.resolve(process.cwd(), 'public')}${node_path_1.default.sep}`) && node_fs_1.default.existsSync(filePath)) {
            mapping.sha256 = (0, node_crypto_1.createHash)('sha256').update(node_fs_1.default.readFileSync(filePath)).digest('hex');
        }
    }
    mappings[product.id] = mapping;
    node_fs_1.default.writeFileSync(MAP_PATH, `${JSON.stringify(mappings, null, 2)}\n`, 'utf8');
}
