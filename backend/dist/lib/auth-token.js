"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SESSION_COOKIE_NAME = void 0;
exports.getAuthSecret = getAuthSecret;
exports.signSessionToken = signSessionToken;
exports.verifySessionToken = verifySessionToken;
exports.hashSessionToken = hashSessionToken;
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
exports.SESSION_COOKIE_NAME = 'omnimart_session';
let cachedSecret = null;
function getAuthSecret() {
    if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
        return process.env.SESSION_SECRET;
    }
    if (cachedSecret)
        return cachedSecret;
    const dataDir = path_1.default.join(process.cwd(), 'data');
    const secretPath = path_1.default.join(dataDir, '.auth-secret');
    try {
        if (!fs_1.default.existsSync(dataDir)) {
            fs_1.default.mkdirSync(dataDir, { recursive: true });
        }
        if (fs_1.default.existsSync(secretPath)) {
            const existing = fs_1.default.readFileSync(secretPath, 'utf-8').trim();
            if (existing.length >= 32) {
                cachedSecret = existing;
                return existing;
            }
        }
        const generated = crypto_1.default.randomBytes(32).toString('hex');
        fs_1.default.writeFileSync(secretPath, generated, 'utf-8');
        cachedSecret = generated;
        return generated;
    }
    catch {
        // Fallback deterministic only if filesystem is read-only
        cachedSecret = crypto_1.default.createHash('sha256').update(process.cwd() + ':omnimart-fallback').digest('hex');
        return cachedSecret;
    }
}
function signSessionToken(payload) {
    const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
    const sig = crypto_1.default
        .createHmac('sha256', getAuthSecret())
        .update(encoded)
        .digest('base64url');
    return `${encoded}.${sig}`;
}
function verifySessionToken(token) {
    if (!token || typeof token !== 'string')
        return null;
    const parts = token.split('.');
    if (parts.length !== 2)
        return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig)
        return null;
    const expectedSig = crypto_1.default
        .createHmac('sha256', getAuthSecret())
        .update(encoded)
        .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length)
        return null;
    if (!crypto_1.default.timingSafeEqual(sigBuf, expectedBuf))
        return null;
    try {
        const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8'));
        if (!decoded || !decoded.sid || !decoded.uid || !decoded.mr || !decoded.exp)
            return null;
        if (decoded.exp <= Date.now())
            return null;
        return decoded;
    }
    catch {
        return null;
    }
}
function hashSessionToken(token) {
    return crypto_1.default.createHash('sha256').update(token).digest('hex');
}
