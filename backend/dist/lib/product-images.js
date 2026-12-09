"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProductImageValidationError = exports.CLOTHING_IMAGE_VIEWS = exports.PRODUCT_IMAGE_VIEWS = void 0;
exports.reviewProductImage = reviewProductImage;
exports.generateClothingImageSet = generateClothingImageSet;
exports.generateProductImageSet = generateProductImageSet;
exports.reviewAndStoreProductImage = reviewAndStoreProductImage;
exports.validateAndStoreProductImage = validateAndStoreProductImage;
exports.productImageContext = productImageContext;
const crypto_1 = require("crypto");
const promises_1 = require("fs/promises");
const path_1 = __importDefault(require("path"));
const OPENAI_API_URL = 'https://api.openai.com/v1';
const MAX_IMAGE_ATTEMPTS = 3;
exports.PRODUCT_IMAGE_VIEWS = ['front', 'back', 'detail', 'material'];
exports.CLOTHING_IMAGE_VIEWS = ['front', 'back', 'detail', 'fabric'];
class ProductImageValidationError extends Error {
    status;
    constructor(message, status = 422) {
        super(message);
        this.name = 'ProductImageValidationError';
        this.status = status;
    }
}
exports.ProductImageValidationError = ProductImageValidationError;
function openAiKey() {
    const key = process.env.OPENAI_API_KEY;
    if (!key) {
        throw new ProductImageValidationError('Image validation requires OPENAI_API_KEY on the server. No image was saved.', 503);
    }
    return key;
}
function isClothing(context) {
    return context.departmentId === 'dept-clothing' || /clothing|apparel|garment/i.test(context.category || '');
}
function imagePrompt(context, view, editType) {
    const color = context.colorHex
        ? `${context.color || 'the requested color'} (${context.colorHex})`
        : context.color || 'the product color shown in the supplied design reference';
    const avoid = context.mustNotLookLike
        ? `Do not resemble: ${Array.isArray(context.mustNotLookLike) ? context.mustNotLookLike.join(', ') : context.mustNotLookLike}.`
        : '';
    const category = context.category ? `Category: ${context.category}.` : '';
    const viewPrompt = {
        front: 'FRONT view: show the complete product from its standard front-facing catalog angle.',
        back: 'BACK view: show the back of the exact same product, with the same framing and plain background.',
        detail: 'DETAIL view: show a close view of a real detail on the exact same product, with no separate objects.',
        material: isClothing(context)
            ? 'FABRIC view: show a close view of the same garment fabric and print, visibly part of the garment; no separate swatch.'
            : 'MATERIAL view: show a close view of the same product material or finish, with no separate objects.',
    };
    if (isClothing(context)) {
        const common = [
            `Create a photorealistic ecommerce catalog image of exactly one ${context.productName}.`,
            category,
            context.productDescription ? `Preserve these product details: ${context.productDescription}` : '',
            avoid,
            `The garment's dominant color must be ${color}.`,
            'Use a neat flat lay or invisible ghost-mannequin presentation on a plain white or very light grey background. Show no people, faces, skin, body parts, hands, models, or visible mannequin form.',
            'Show only the exact garment or exact coordinated set named in the product. No other clothing, accessories, props, text, logos, collage, or decorative scene.',
            view ? viewPrompt[view] : '',
        ].filter(Boolean);
        if (editType === 'color') {
            return [
                'Edit the provided reference image. Change only the garment color to the requested variant color.',
                `Requested color: ${color}.`,
                category,
                context.productDescription ? `Preserve these product details: ${context.productDescription}` : '',
                avoid,
                'Preserve the exact garment design, cut, silhouette, seams, print, embroidery, fabric texture, camera angle, crop, lighting, and background. Do not add or remove garment details.',
                'Keep one flat-lay garment or exact named set on the same plain white or light grey background. Show no people, faces, skin, body parts, hands, models, or visible mannequin form.',
                view ? viewPrompt[view] : '',
            ].join(' ');
        }
        if (editType === 'view') {
            return [
                'Use the provided image as the exact garment design reference.',
                `Requested variant color: ${color}.`,
                category,
                context.productDescription ? `Preserve these product details: ${context.productDescription}` : '',
                avoid,
                'Preserve the garment cut, silhouette, seams, print, embroidery, fabric, and requested variant color. Change the camera view only to the requested view.',
                'Keep one flat-lay garment or exact named set on the same plain white or light grey background. Show no people, faces, skin, body parts, hands, models, or visible mannequin form.',
                view ? viewPrompt[view] : '',
            ].join(' ');
        }
        return common.join(' ');
    }
    return [
        editType === 'color'
            ? `Edit the supplied image of ${context.productName}. Change only the product's color to ${color}. Preserve its exact design, shape, material, camera angle, crop, lighting, and background.`
            : editType === 'view'
                ? `Use the supplied image as the exact design reference for ${context.productName}. Change only the view to ${view || 'the requested view'} while preserving the requested color ${color}, design, shape, and materials.`
                : `Create a clean ecommerce product photograph of exactly one ${context.productName}.`,
        category,
        context.productDescription ? `Product details: ${context.productDescription}` : '',
        avoid,
        context.color || context.colorHex ? `The product's dominant color must closely match ${color}.` : 'Preserve the product color shown in the reference image.',
        'Show exactly one complete product on a plain white or light grey background. Center it, use realistic materials, and include no people, faces, other products, props, text, logos, collage, or decorative scene.',
        view ? viewPrompt[view] : '',
    ].filter(Boolean).join(' ');
}
async function asVisionInput(image) {
    if (image.startsWith('data:image/'))
        return image;
    if (/^https?:\/\//i.test(image))
        return image;
    const relativePath = image.replace(/^\/+/, '');
    const publicRoot = path_1.default.resolve(process.cwd(), 'public');
    const filePath = path_1.default.resolve(publicRoot, relativePath);
    if (!filePath.startsWith(`${publicRoot}${path_1.default.sep}`)) {
        throw new ProductImageValidationError('Image path must point to an asset inside public/.');
    }
    let bytes;
    try {
        bytes = await (0, promises_1.readFile)(filePath);
    }
    catch {
        throw new ProductImageValidationError(`Could not read image asset: ${image}`);
    }
    const extension = path_1.default.extname(filePath).toLowerCase();
    const mimeType = extension === '.webp' ? 'image/webp' : extension === '.png' ? 'image/png' : 'image/jpeg';
    return `data:${mimeType};base64,${bytes.toString('base64')}`;
}
function responseOutputText(response) {
    if (typeof response.output_text === 'string')
        return response.output_text;
    const output = Array.isArray(response.output) ? response.output : [];
    for (const item of output) {
        if (!item || typeof item !== 'object')
            continue;
        const content = item.content;
        if (!Array.isArray(content))
            continue;
        for (const part of content) {
            if (part && typeof part === 'object' && typeof part.text === 'string') {
                return part.text;
            }
        }
    }
    throw new Error('Vision model returned no structured review.');
}
async function reviewProductImage(image, context) {
    const apiKey = openAiKey();
    let imageUrl;
    try {
        imageUrl = await asVisionInput(image);
    }
    catch (error) {
        if (error instanceof ProductImageValidationError && error.status === 422) {
            return { accepted: false, reason: error.message };
        }
        throw error;
    }
    const clothing = isClothing(context);
    const validColorHex = Boolean(context.colorHex && /^#[\da-f]{6}$/i.test(context.colorHex));
    const hasExpectedColor = validColorHex || Boolean(context.color?.trim());
    const expectedColor = validColorHex ? context.colorHex : context.color || 'not specified';
    const instructions = [
        'Review this ecommerce image against the requested product and variant.',
        `The main subject must clearly be: ${context.productName}.`,
        context.category ? `Product category: ${context.category}.` : '',
        context.productDescription ? `Product design/details: ${context.productDescription}.` : '',
        context.mustNotLookLike
            ? `Reject if the image resembles: ${Array.isArray(context.mustNotLookLike) ? context.mustNotLookLike.join(', ') : context.mustNotLookLike}.`
            : '',
        clothing
            ? 'The main subject must be the named garment or its exact coordinated set. Exactly one garment/set must be shown.'
            : 'Count visible products: exactly one product must be shown.',
        hasExpectedColor
            ? `Expected dominant product color: ${expectedColor}. Do not infer the expected color from the image itself.`
            : 'No variant color is defined. Treat color matching as not applicable and do not reject for color.',
        clothing
            ? 'For clothing, require one complete flat-lay garment or exact named set on a plain white or light grey background. Reject any person, face, skin, body part, hand, or visible mannequin form.'
            : 'A clean product-only image is required; people and faces are not allowed.',
        'Be conservative: if a requirement is unclear, mark it false. Return a short reason for every failed check.',
    ].join('\n');
    const response = await fetch(`${OPENAI_API_URL}/responses`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: process.env.OPENAI_IMAGE_REVIEW_MODEL || 'gpt-4.1-mini',
            store: false,
            input: [{
                    role: 'user',
                    content: [
                        { type: 'input_text', text: instructions },
                        { type: 'input_image', image_url: imageUrl, detail: 'high' },
                    ],
                }],
            text: {
                format: {
                    type: 'json_schema',
                    name: 'product_image_review',
                    strict: true,
                    schema: {
                        type: 'object',
                        additionalProperties: false,
                        properties: {
                            mainSubjectMatches: { type: 'boolean' },
                            singleProduct: { type: 'boolean' },
                            noPersonOrFaceBody: { type: 'boolean' },
                            singleGarmentOrSet: { type: 'boolean' },
                            dominantColorMatches: { type: 'boolean' },
                            clothingPhotoCompliant: { type: 'boolean' },
                            dominantColor: { type: 'string' },
                            reason: { type: 'string' },
                        },
                        required: [
                            'mainSubjectMatches',
                            'singleProduct',
                            'noPersonOrFaceBody',
                            'singleGarmentOrSet',
                            'dominantColorMatches',
                            'clothingPhotoCompliant',
                            'dominantColor',
                            'reason',
                        ],
                    },
                },
            },
        }),
    });
    const body = await response.json();
    if (!response.ok) {
        const error = body.error;
        if (response.status === 400) {
            return { accepted: false, reason: error?.message || 'The image could not be analyzed.' };
        }
        throw new ProductImageValidationError(error?.message || 'The vision model could not review this image.', response.status === 401 || response.status === 403 ? 503 : 502);
    }
    let review;
    try {
        review = JSON.parse(responseOutputText(body));
    }
    catch {
        throw new ProductImageValidationError('The vision model returned an unreadable image review.', 502);
    }
    const hasValidColorHex = Boolean(context.colorHex && /^#[\da-f]{6}$/i.test(context.colorHex));
    const accepted = review.mainSubjectMatches &&
        review.singleProduct &&
        (!context.colorHex || hasValidColorHex) &&
        (!hasValidColorHex && !context.color ? true : review.dominantColorMatches) &&
        (!clothing || (review.clothingPhotoCompliant && review.noPersonOrFaceBody && review.singleGarmentOrSet));
    return {
        accepted,
        reason: accepted ? 'All image checks passed.' : review.reason || [
            !review.mainSubjectMatches && 'main subject does not match product name',
            !review.singleProduct && 'image does not show exactly one product',
            clothing && !review.noPersonOrFaceBody && 'image contains a person, face, skin, body part, or hand',
            clothing && !review.singleGarmentOrSet && 'image does not show exactly one garment or named set',
            context.colorHex && !hasValidColorHex && 'variant colorHex is invalid',
            (hasValidColorHex || context.color) && !review.dominantColorMatches && 'dominant color does not match the variant color',
            clothing && !review.clothingPhotoCompliant && 'clothing image must be a single flat-lay or ghost-mannequin garment on a plain background, with no people or faces',
        ].filter(Boolean).join('; '),
        dominantColor: review.dominantColor,
    };
}
async function generateProductImage(context, view, referenceImage, editType) {
    const referenceData = referenceImage ? await asVisionInput(referenceImage) : undefined;
    const response = await fetch(`${OPENAI_API_URL}/images/${referenceData ? 'edits' : 'generations'}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${openAiKey()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: process.env.OPENAI_IMAGE_GENERATION_MODEL || 'gpt-image-2.5-flare',
            ...(referenceData ? { images: [{ image_url: referenceData }] } : {}),
            prompt: imagePrompt(context, view, editType),
            size: '1024x1024',
            quality: 'medium',
            n: 1,
            output_format: 'png',
        }),
    });
    const body = await response.json();
    if (!response.ok || !body.data?.[0]?.b64_json) {
        throw new ProductImageValidationError(body.error?.message || 'Image generation did not return an image.', 502);
    }
    return `data:image/png;base64,${body.data[0].b64_json}`;
}
async function generateClothingImageSet(context, productId, variantId, referenceImages) {
    if (!isClothing(context)) {
        throw new ProductImageValidationError('Four-view generation is only available for clothing products.', 400);
    }
    return (await generateProductImageSet(context, productId, variantId, referenceImages)).images;
}
async function generateProductImageSet(context, productId, variantId, referenceImages) {
    const images = [];
    const failures = [];
    for (let index = 0; index < exports.PRODUCT_IMAGE_VIEWS.length; index += 1) {
        const view = exports.PRODUCT_IMAGE_VIEWS[index];
        const referenceImage = referenceImages
            ? referenceImages[index]
            : index > 0 ? images[0] || undefined : undefined;
        if (referenceImages && !referenceImage) {
            images.push('');
            failures.push(`${view}: corresponding reference view is unavailable.`);
            continue;
        }
        const editType = referenceImages ? 'color' : index > 0 && referenceImage ? 'view' : undefined;
        let acceptedImage = '';
        for (let attempt = 1; attempt <= MAX_IMAGE_ATTEMPTS; attempt += 1) {
            try {
                const candidate = await generateProductImage(context, view, referenceImage, editType);
                const review = await reviewProductImage(candidate, context);
                if (review.accepted) {
                    acceptedImage = await persistGeneratedImage(candidate, productId, variantId);
                    break;
                }
                failures.push(`${view} attempt ${attempt}: ${review.reason}`);
            }
            catch (error) {
                if (error instanceof ProductImageValidationError && error.status === 503)
                    throw error;
                failures.push(`${view} attempt ${attempt}: ${error instanceof Error ? error.message : String(error)}`);
            }
        }
        if (!acceptedImage)
            failures.push(`${view}: no accepted image after ${MAX_IMAGE_ATTEMPTS} attempts.`);
        images.push(acceptedImage);
    }
    return { images, failures };
}
async function reviewAndStoreProductImage(candidate, context, productId, variantId) {
    const review = await reviewProductImage(candidate, context);
    if (!review.accepted)
        return { image: '', reason: review.reason };
    const image = candidate.startsWith('data:image/')
        ? await persistGeneratedImage(candidate, productId, variantId)
        : candidate;
    return { image, reason: 'All image checks passed.' };
}
async function persistGeneratedImage(dataUrl, productId, variantId) {
    const match = dataUrl.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/);
    if (!match)
        throw new ProductImageValidationError('Generated image had an unsupported format.', 502);
    const extension = match[1] === 'jpeg' ? 'jpg' : match[1];
    const fileName = `omnimart-${productId}-${variantId}-${(0, crypto_1.randomUUID)()}.${extension}`.replace(/[^a-zA-Z0-9._-]/g, '-');
    const outputDirectory = path_1.default.join(process.cwd(), 'public', 'images', 'products');
    await (0, promises_1.mkdir)(outputDirectory, { recursive: true });
    await (0, promises_1.writeFile)(path_1.default.join(outputDirectory, fileName), Buffer.from(match[2], 'base64'));
    return `/images/products/${fileName}`;
}
async function validateAndStoreProductImage(sourceImage, context, productId, variantId) {
    let candidate = sourceImage?.trim() || undefined;
    const failures = [];
    for (let attempt = 1; attempt <= MAX_IMAGE_ATTEMPTS; attempt += 1) {
        if (!candidate)
            candidate = await generateProductImage(context);
        let result;
        try {
            result = await reviewProductImage(candidate, context);
        }
        catch (error) {
            if (!(error instanceof ProductImageValidationError) || error.status !== 422)
                throw error;
            result = { accepted: false, reason: error.message };
        }
        if (result.accepted) {
            return candidate.startsWith('data:image/')
                ? persistGeneratedImage(candidate, productId, variantId)
                : candidate;
        }
        failures.push(`Attempt ${attempt}: ${result.reason}`);
        candidate = undefined;
    }
    throw new ProductImageValidationError(`Image rejected after ${MAX_IMAGE_ATTEMPTS} checks. ${failures.join(' ')}`, 422);
}
function productImageContext(productName, productDescription, variant, departmentId, productDetails) {
    return {
        productName,
        productDescription,
        departmentId,
        category: productDetails?.category,
        mustNotLookLike: productDetails?.mustNotLookLike,
        color: variant.color,
        colorHex: variant.colorHex,
    };
}
