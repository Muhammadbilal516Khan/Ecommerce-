"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadMiddleware = void 0;
exports.handleAdminUpload = handleAdminUpload;
const node_crypto_1 = __importDefault(require("node:crypto"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const multer_1 = __importDefault(require("multer"));
const auth_1 = require("../lib/auth.js");
const ALLOWED_TYPES = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/avif': 'avif',
};
const MAX_BYTES = 8 * 1024 * 1024; // 8 MB
exports.uploadMiddleware = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: MAX_BYTES },
}).single('file');
async function handleAdminUpload(req, res) {
    const auth = await (0, auth_1.requireRole)(['ADMIN']);
    if (!auth.ok) {
        auth.response.sendTo(res);
        return;
    }
    try {
        const file = req.file;
        if (!file) {
            res.status(400).json({ error: 'No image file provided.' });
            return;
        }
        const ext = ALLOWED_TYPES[file.mimetype.toLowerCase()];
        if (!ext) {
            res.status(400).json({
                error: 'Unsupported image type. Please upload JPG, PNG, WebP, or AVIF.',
            });
            return;
        }
        const uploadDir = node_path_1.default.join(process.cwd(), 'uploads');
        node_fs_1.default.mkdirSync(uploadDir, { recursive: true });
        const baseName = file.originalname
            .replace(/\.[^.]+$/, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 40) || 'product';
        const fileName = `${baseName}-${Date.now()}-${node_crypto_1.default.randomBytes(3).toString('hex')}.${ext}`;
        node_fs_1.default.writeFileSync(node_path_1.default.join(uploadDir, fileName), file.buffer);
        res.status(201).json({ url: `/images/uploads/${fileName}` });
    }
    catch (err) {
        res.status(500).json({
            error: err instanceof Error ? err.message : 'Image upload failed.',
        });
    }
}
