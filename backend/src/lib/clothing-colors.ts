import { inferColorHex } from './colors';

const CLOTHING_COLOR_HEX: Record<string, string> = {
  teal: '#0f766e',
  charcoal: '#364152',
};

export function inferClothingColorHex(color?: string): string | undefined {
  if (!color) return undefined;
  return inferColorHex(color) || CLOTHING_COLOR_HEX[color.trim().toLowerCase()];
}

export function clothingColorHex(color?: string, explicitHex?: string): string | undefined {
  if (explicitHex && /^#[\da-f]{6}$/i.test(explicitHex)) return explicitHex;
  return inferClothingColorHex(color);
}
