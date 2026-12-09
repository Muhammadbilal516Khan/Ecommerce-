"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inferClothingColorHex = inferClothingColorHex;
exports.clothingColorHex = clothingColorHex;
const colors_1 = require("./colors");
const CLOTHING_COLOR_HEX = {
    teal: '#0f766e',
    charcoal: '#364152',
};
function inferClothingColorHex(color) {
    if (!color)
        return undefined;
    return (0, colors_1.inferColorHex)(color) || CLOTHING_COLOR_HEX[color.trim().toLowerCase()];
}
function clothingColorHex(color, explicitHex) {
    if (explicitHex && /^#[\da-f]{6}$/i.test(explicitHex))
        return explicitHex;
    return inferClothingColorHex(color);
}
