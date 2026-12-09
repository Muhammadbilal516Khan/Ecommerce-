"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inferColorHex = inferColorHex;
exports.getColorHex = getColorHex;
const COLOR_HEX_MAP = {
    black: '#1a1713',
    white: '#ffffff',
    red: '#c82333',
    crimson: '#b91c1c',
    blue: '#2563eb',
    navy: '#1e3a8a',
    green: '#15803d',
    emerald: '#0b6658',
    yellow: '#eab308',
    gold: '#b88644',
    orange: '#ea580c',
    pink: '#ec4899',
    blush: '#f4a6b8',
    maroon: '#7f1d1d',
    brown: '#78350f',
    tan: '#c29b61',
    camel: '#c19a6b',
    nude: '#e3bc9a',
    grey: '#6b7280',
    gray: '#6b7280',
    silver: '#cbd5e1',
    purple: '#7e22ce',
    beige: '#d6c7ae',
    cream: '#f5efe2',
    olive: '#4d5d33',
    khaki: '#b8a878',
};
function inferColorHex(color) {
    if (!color)
        return undefined;
    const normalized = color.toLowerCase();
    for (const [name, hex] of Object.entries(COLOR_HEX_MAP)) {
        if (normalized.includes(name))
            return hex;
    }
    return undefined;
}
function getColorHex(color, explicitHex) {
    if (explicitHex && /^#[\da-f]{6}$/i.test(explicitHex))
        return explicitHex;
    return inferColorHex(color) || '#6b7280';
}
