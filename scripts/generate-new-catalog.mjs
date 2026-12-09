/**
 * generate-new-catalog.mjs
 * Injects 10 new departments, their subcategories and 400 products into
 * data/db.json. Product images stay unset until verified photography exists.
 *
 * Run: node scripts/generate-new-catalog.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEPARTMENTS } from './new-catalog-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'db.json');
const IMAGE_MAP_PATH = path.join(ROOT, 'data', 'product-image-map.json');

/* ----------------------------- utilities ------------------------------ */

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rngFrom(seed) {
  let s = seed || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/* ------------------------- silhouette classes -------------------------- */

const GLYPH_CLASS = {
  // bottles, tubes, jars and cosmetic vessels
  bottle: ['dropper', 'pump', 'bottle', 'spray', 'shampoo', 'attar', 'perfume', 'sippy', 'dispenser', 'paste', 'spoton', 'fishfood', 'deostick', 'tube', 'balm', 'gelpen', 'liner', 'marker', 'pen', 'fountain', 'highlighter', 'ballpoint', 'calligraphy', 'pencil', 'crayons', 'pencils', 'stick', 'pencilcase', 'staples', 'tape', 'correction', 'dispenser', 'mineralblock', 'seedmix', 'litter', 'hay', 'treats', 'chewbone', 'petfood', 'poopbags', 'wipes'],
  jar: ['jar', 'palette', 'compact', 'paints', 'lipstick', 'mascara', 'comb', 'notes', 'pouches', 'groomkit', 'firstaid', 'geometry', 'toolkit', 'repairkit', 'kit', 'bundle', 'brushset', 'clips', 'cards', 'labels', 'cloth', 'teether', 'sorter', 'abacus', 'blocks', 'tower', 'stack', 'stacker', 'stones', 'cones', 'busyboard', 'cards'],
  box: ['boxfile', 'boardgame', 'bundle', 'lunchbox', 'cashbox', 'register', 'giftset', 'figure', 'doll', 'dollhouse', 'jigsaw', 'puzzle', 'chess', 'carrom', 'rccar', 'rcexcavator', 'rchover', 'drone', 'robot', 'teddy', 'ballpit', 'microscope', 'calculator', 'printcalc', 'gauge', 'phonemount', 'cardholder', 'signstand', 'folder', 'file', 'concertina', 'suspension', 'boxfile'],
  bag: ['petfood', 'duffel', 'backpack', 'hikingpack', 'handbag', 'diaperbag', 'toiletrybag', 'packable', 'sling', 'briefcase', 'laundrybag', 'carrier', 'organizer', 'seatback', 'tray', 'trays', 'sorter', 'rack', 'deskorg', 'penholder', 'riser', 'tray', 'gapsfiller'],
  flat: ['book', 'journal', 'notebook', 'diary', 'paper', 'sketchpad', 'canvas', 'clothbook', 'deskpad', 'mat', 'sunshade', 'swaddle', 'towel', 'yogamat', 'wipes', 'shawl', 'socks', 'gloves', 'wraps', 'straps', 'bands', 'rope', 'leash', 'collar', 'belt', 'cuff', 'lanyard', 'hairpins', 'anklet', 'choker', 'beadnecklace', 'chain', 'tennis', 'pearls', 'nameplate', 'charms', 'beads', 'pendant', 'necklaceset', 'ranihaar', 'mathapatti', 'suspension', 'suspension', 'tray', 'mat'],
  ball: ['football', 'volleyball', 'basketball', 'gymball', 'pingpong', 'cricketball', 'shuttle', 'volleyball'],
  apparel: ['onesie', 'kidshirt', 'frock', 'dungaree', 'booties', 'pyjama', 'shorts', 'tee', 'leggings', 'sportsbra', 'raincoat', 'harness', 'wrap', 'pakol', 'cap', 'sportsbra', 'swaddle'],
  tool: ['dumbbell', 'kettlebell', 'plate', 'bat', 'racket', 'hockeystick', 'ladder', 'pushup', 'abroller', 'gripper', 'roller', 'cuffs', 'blaster', 'inflator', 'escape', 'punch', 'punchbag', 'clipper', 'brush', 'brushhair', 'brushpet', 'stapler', 'punch', 'scissors', 'spoonset', 'goggles', 'studs', 'hoops', 'jhumka', 'chandbali', 'drops', 'cuff', 'bangles', 'kada', 'rings', 'gemring', 'statementring', 'signet', 'stack', 'ring', 'evileye', 'watch', 'bottle', 'trimmer', 'razor', 'scale', 'inflator', 'tyrepair', 'jumpstarter', 'dashcam', 'vacuum', 'shredder', 'laminator', 'whiteboard', 'dryer', 'iron', 'steamer', 'blender', 'cooler', 'treadmill', 'bench', 'scooter', 'tricycle', 'stroller', 'walker', 'playard', 'highchair', 'carseat', 'crate', 'birdcage', 'hamstercage', 'aquarium', 'cattree', 'scratchpost', 'tent', 'suitcase', 'cabinbag', 'kidscase', 'softbag', 'fountain', 'lock', 'cubes', 'hook', 'hooks', 'cover', 'bodycover', 'floormats', 'seatcover', 'wheelcover', 'neckrest', 'cushion', 'neckpillow', 'eyemask', 'footrest', 'diffuser', 'aspirator', 'thermometer', 'steamer', 'sterilizer', 'pump', 'feeder', 'bowl', 'petbowl', 'petbed', 'pettoy', 'rccar', 'bin', 'triangle', 'carseat', 'ridecar', 'roller', 'sprinkler', 'sooter'],
};

const CLASS_SETS = Object.entries(GLYPH_CLASS);
function glyphClass(glyph) {
  for (const [cls, keys] of CLASS_SETS) if (keys.includes(glyph)) return cls;
  return 'misc';
}

/* --------------------------- SVG rendering ---------------------------- */

const BG = { light: '#f6f5f2', mid: '#eeece8', dark: '#e4e1dc' };

/** Deterministic pleasant palette for products without explicit colorways. */
const NAME_PALETTE = ['#0b6658', '#31517d', '#8a4f6d', '#a86432', '#6d5a9e', '#2f6f8f', '#9c7448', '#4f6f4a', '#a3453f', '#5b7fa3', '#7c6a45', '#3f7a72'];

function esc(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function shade(hex, amt) {
  const n = parseInt(hex.replace('#', ''), 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp((n >> 16) + amt), g = clamp(((n >> 8) & 255) + amt), b = clamp((n & 255) + amt);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function silhouette(cls, hex, rnd, view) {
  const c = hex, c2 = shade(hex, 42), c3 = shade(hex, -34);
  const detail = view === 'detail';
  const wrap = (inner) => `<g transform="translate(400 430) ${detail ? 'scale(1.75) translate(-40 30)' : ''}">${inner}</g>`;
  const C = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
  const labelBand = (y, w) => `<rect x="${-w / 2 + 8}" y="${y}" width="${w - 16}" height="34" rx="6" fill="#ffffff" opacity="0.92"/>`;
  switch (cls) {
    case 'bottle': {
      const h = 190 + rnd() * 60;
      return wrap(`
        <rect x="-34" y="${-h}" width="68" height="${h - 40}" rx="18" fill="${c}"/>
        <rect x="-20" y="${-h - 42}" width="40" height="46" rx="8" fill="${c3}"/>
        ${labelBand(-h + 66, 68)}
        <rect x="-14" y="${-h + 74}" width="28" height="8" rx="3" fill="${c3}" opacity="0.8"/>
        <rect x="-10" y="${-h + 88}" width="20" height="6" rx="3" fill="${c3}" opacity="0.5"/>
        <ellipse cx="0" cy="-40" rx="38" ry="10" fill="${c2}" opacity="0.6"/>`);
    }
    case 'jar': {
      const w = 150 + rnd() * 40;
      return wrap(`
        <rect x="${-w / 2}" y="-130" width="${w}" height="150" rx="20" fill="${c}"/>
        <rect x="${-w / 2 + 8}" y="-152" width="${w - 16}" height="26" rx="8" fill="${c3}"/>
        ${labelBand(-80, w)}
        <rect x="${-w / 4}" y="-72" width="${w / 2}" height="9" rx="4" fill="${c3}" opacity="0.75"/>
        <rect x="${-w / 4 + 6}" y="-58" width="${w / 2 - 12}" height="6" rx="3" fill="${c3}" opacity="0.45"/>`);
    }
    case 'box': {
      const w = 170 + rnd() * 30, h = 130 + rnd() * 40;
      return wrap(`
        <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="10" fill="${c}"/>
        <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h * 0.28}" rx="10" fill="${c2}"/>
        ${labelBand(-h / 2 - 14, w)}
        <rect x="${-w / 4}" y="${-h / 2 - 6}" width="${w / 2}" height="8" rx="4" fill="${c3}" opacity="0.8"/>
        <rect x="${w / 2 - 26}" y="${-h - 16}" width="10" height="10" rx="2" fill="${c3}"/>`);
    }
    case 'bag': {
      const w = 170 + rnd() * 30, h = 150 + rnd() * 30;
      return wrap(`
        <path d="M ${-w / 2} -30 L ${-w / 2 + 6} ${-h} L ${w / 2 - 6} ${-h} L ${w / 2} -30 Q 0 -6 ${-w / 2} -30 Z" fill="${c}"/>
        <path d="M ${-w / 4} ${-h - 4} q ${w / 4} -46 ${w / 2} 0" fill="none" stroke="${c3}" stroke-width="9" stroke-linecap="round"/>
        <rect x="${-w / 2 + 16}" y="${-h + 34}" width="${w - 32}" height="40" rx="8" fill="#ffffff" opacity="0.9"/>
        <rect x="${-w / 4}" y="${-h + 48}" width="${w / 2}" height="10" rx="4" fill="${c3}" opacity="0.8"/>`);
    }
    case 'flat': {
      const w = 220 + rnd() * 40, h = 150 + rnd() * 40;
      return wrap(`
        <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="8" fill="${c}"/>
        <rect x="${-w / 2}" y="${-h}" width="26" height="${h}" rx="8" fill="${c3}"/>
        <rect x="${-w / 2 + 42}" y="${-h + 22}" width="${w * 0.5}" height="12" rx="5" fill="#ffffff" opacity="0.9"/>
        <rect x="${-w / 2 + 42}" y="${-h + 44}" width="${w * 0.36}" height="9" rx="4" fill="#ffffff" opacity="0.6"/>
        <circle cx="${w / 2 - 40}" cy="${-h + 40}" r="14" fill="${c2}"/>`);
    }
    case 'ball': {
      const r = 120 + rnd() * 30;
      const seams = [0, 60, 120].map((a) =>
        `<path d="M ${-r} 0 a ${r} ${r} 0 0 0 ${2 * r} 0" fill="none" stroke="${shade(hex, -60)}" stroke-width="7" transform="rotate(${a})" opacity="0.55"/>`
      ).join('');
      return wrap(`${C(0, -r, r, c)}${seams}${C(-r * 0.35, -r * 1.3, r * 0.18, '#ffffff')}`);
    }
    case 'apparel': {
      return wrap(`
        <path d="M -70 -190 q 70 24 140 0 l 30 44 -24 16 0 120 q -76 22 -152 0 l 0 -120 -24 -16 Z" fill="${c}"/>
        <rect x="-8" y="-166" width="16" height="60" rx="6" fill="${c3}"/>
        <rect x="-64" y="-64" width="128" height="40" rx="10" fill="${c2}" opacity="0.8"/>
        <circle cx="-40" cy="-46" r="6" fill="#ffffff" opacity="0.9"/>
        <circle cx="0" cy="-46" r="6" fill="#ffffff" opacity="0.9"/>
        <circle cx="40" cy="-46" r="6" fill="#ffffff" opacity="0.9"/>`);
    }
    case 'tool': {
      const len = 200 + rnd() * 60;
      return wrap(`
        <rect x="${-len / 2}" y="-24" width="${len}" height="24" rx="10" fill="${c3}"/>
        <rect x="${-len / 2 - 26}" y="-64" width="44" height="72" rx="12" fill="${c}"/>
        <rect x="${len / 2 - 18}" y="-64" width="44" height="72" rx="12" fill="${c}"/>
        <rect x="${-len / 2 + 20}" y="-20" width="${len - 40}" height="10" rx="5" fill="${c2}" opacity="0.6"/>`);
    }
    case 'device': {
      const w = 200 + rnd() * 40, h = 140 + rnd() * 40;
      return wrap(`
        <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="16" fill="${c}"/>
        <rect x="${-w / 2 + 14}" y="${-h + 12}" width="${w - 28}" height="${h * 0.42}" rx="8" fill="#20242a" opacity="0.82"/>
        <rect x="${-w / 2 + 26}" y="${-h + 24}" width="${w - 52}" height="${h * 0.18}" rx="4" fill="${c2}" opacity="0.55"/>
        <rect x="${-w / 2 + 14}" y="${-h + h * 0.6}" width="${w - 28}" height="10" rx="5" fill="${c3}" opacity="0.7"/>
        <rect x="${-w / 2 + 14}" y="${-h + h * 0.74}" width="${(w - 28) * 0.6}" height="10" rx="5" fill="${c3}" opacity="0.5"/>
        ${C(-w / 2 + 34, -24, 7, c2)} ${C(-w / 2 + 56, -24, 7, c3)}`);
    }
    case 'frame': {
      const w = 210 + rnd() * 30, h = 250 + rnd() * 30;
      return wrap(`
        <rect x="${-w / 2}" y="${-h}" width="${w}" height="${h}" rx="18" fill="${c}"/>
        <rect x="${-w / 2 + 10}" y="${-h + 10}" width="${w - 20}" height="${h - 20}" rx="12" fill="${c2}" opacity="0.7"/>
        <rect x="-34" y="${-h - 30}" width="68" height="26" rx="12" fill="${c3}"/>
        ${C(-w / 2 + 30, -h + 40, 16, '#2c3138')} ${C(w / 2 - 30, -h + 40, 16, '#2c3138')}
        <rect x="${-w / 2 + 24}" y="-70" width="${w - 48}" height="42" rx="8" fill="#ffffff" opacity="0.85"/>`);
    }
    case 'misc':
    default: {
      return wrap(`
        ${C(0, -110, 96, c)}
        <rect x="-96" y="-150" width="192" height="42" rx="18" fill="${c2}" opacity="0.8"/>
        <rect x="-56" y="-96" width="112" height="52" rx="12" fill="#ffffff" opacity="0.9"/>
        <rect x="-40" y="-82" width="80" height="10" rx="5" fill="${c3}" opacity="0.8"/>
        <rect x="-30" y="-64" width="60" height="7" rx="3" fill="${c3}" opacity="0.5"/>`);
    }
  }
}

function renderSvg({ product, dept, subcat, colorway, view }) {
  const seed = hashSeed(`${product.n}|${view}|${colorway?.name || 'classic'}`);
  const rnd = rngFrom(seed);
  const hex = colorway?.hex || NAME_PALETTE[hashSeed(product.n) % NAME_PALETTE.length];
  const cls = glyphClass(product.g);
  const viewLabels = {
    front: 'Front View',
    detail: 'Detail View',
    packaging: 'Packaging View',
    lifestyle: 'Styled View',
  };
  const bgTint = view === 'lifestyle' ? shade('#f6f5f2', rnd() > 0.5 ? 6 : -4) : BG.light;
  const glyph = silhouette(cls, hex, rnd, view);
  const code = (seed % 9000 + 1000).toString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="800" height="800" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(product.n)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${bgTint}"/>
      <stop offset="1" stop-color="${BG.dark}"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.35"/>
      <stop offset="0.5" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="800" height="800" fill="url(#bg)"/>
  <rect width="800" height="800" fill="url(#sheen)"/>
  <ellipse cx="400" cy="470" rx="240" ry="34" fill="#1a1713" opacity="0.07"/>
  ${glyph}
  <text x="48" y="66" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="3" fill="#1a1713" opacity="0.75">${esc(product.b.toUpperCase())}</text>
  <text x="400" y="620" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="700" fill="#1a1713" text-anchor="middle">${esc(product.n)}</text>
  <text x="400" y="660" font-family="Segoe UI, Arial, sans-serif" font-size="22" fill="#5f5a52" text-anchor="middle">${esc(dept.name)} &#183; ${esc(subcat.name)}</text>
  ${colorway ? `<text x="400" y="695" font-family="Segoe UI, Arial, sans-serif" font-size="20" fill="#5f5a52" text-anchor="middle">Colorway: ${esc(colorway.name)}</text>` : ''}
  <rect x="48" y="736" width="200" height="36" rx="18" fill="#1a1713" opacity="0.85"/>
  <text x="148" y="760" font-family="Segoe UI, Arial, sans-serif" font-size="16" fill="#faf7f1" text-anchor="middle">${esc(viewLabels[view])}</text>
  <text x="752" y="760" font-family="Consolas, monospace" font-size="16" fill="#9a938a" text-anchor="end">REF ${code}</text>
  <rect x="16" y="16" width="768" height="768" rx="14" fill="none" stroke="#1a1713" stroke-opacity="0.08" stroke-width="2"/>
</svg>`;
}

/* --------------------------- DB generation ---------------------------- */

const DEPT_CODES = {
  'dept-beauty': ['BTY', 'Skincare Essentials'],
  'dept-baby-kids': ['BBY', 'Baby Care'],
  'dept-sports-fitness': ['SPT', 'Sports Gear'],
  'dept-books-stationery': ['BKS', 'Books & Stationery'],
  'dept-toys-games': ['TOY', 'Toys & Games'],
  'dept-automotive': ['AUT', 'Auto Accessories'],
  'dept-pets': ['PET', 'Pet Supplies'],
  'dept-jewelry': ['JWL', 'Jewelry & Accessories'],
  'dept-office': ['OFF', 'Office Supplies'],
  'dept-travel': ['TRV', 'Travel & Luggage'],
};

const UNIT_MAP = { piece: 'piece', pack: 'pack', bottle: 'bottle', pair: 'pack', bag: 'pack' };

function buildDescription(product, dept, subcat) {
  const openers = {
    'cat-bty-skincare': 'A skincare essential for daily routines.',
    'cat-bty-makeup': 'A makeup must-have for everyday glam.',
    'cat-bty-haircare': 'Hair care made simple and effective.',
    'cat-bty-fragrance': 'Signature scent and grooming, done right.',
    'cat-bby-clothing': 'Comfortable everyday wear for little ones.',
    'cat-bby-feeding': 'Practical feeding and nursing support.',
    'cat-bby-care': 'Gentle everyday care for delicate baby skin.',
    'cat-bby-gear': 'Thoughtful gear that makes parenting easier.',
    'cat-spt-fitness': 'Built for consistent home and gym training.',
    'cat-spt-team': 'Match-ready gear for team sports.',
    'cat-spt-apparel': 'Activewear engineered for movement.',
    'cat-bks-books': 'A carefully selected title for readers.',
    'cat-bks-notebooks': 'Smooth paper in a dependable everyday format.',
    'cat-bks-pens': 'Writing instruments with a smooth, skip-free flow.',
    'cat-bks-school': 'School and art supplies built to last the term.',
    'cat-toy-learning': 'Play that builds real skills.',
    'cat-toy-games': 'Family game time, sorted.',
    'cat-toy-action': 'Action-packed play for kids and collectors.',
    'cat-toy-outdoor': 'Outdoor energy, safely spent.',
    'cat-auto-interior': 'Interior comfort and organization for daily drives.',
    'cat-auto-cleaning': 'Showroom-level car care at home.',
    'cat-auto-utility': 'Roadside confidence for every journey.',
    'cat-pet-dog': 'Everything dogs need to thrive.',
    'cat-pet-cat': 'Cat-approved comfort and care.',
    'cat-pet-small': 'Supplies for feathered and tiny friends.',
    'cat-pet-grooming': 'Keep coats healthy and homes clean.',
    'cat-jwl-necklaces': 'A statement piece for festive and daily wear.',
    'cat-jwl-earrings': 'Finish every look with the right pair.',
    'cat-jwl-rings': 'Rings for every mood and occasion.',
    'cat-jwl-bracelets': 'Wrist wear and finishing accessories.',
    'cat-off-organizers': 'A tidier, faster desk.',
    'cat-off-paper': 'Paper goods that feed every printer.',
    'cat-off-machines': 'Office machines that earn their desk space.',
    'cat-off-writesupplies': 'Desk consumables that keep workflows moving.',
    'cat-trv-suitcases': 'Luggage built for the journey, not just the flight.',
    'cat-trv-bags': 'Dependable travel bags for every trip style.',
    'cat-trv-accessories': 'Small travel accessories with outsized utility.',
  };
  const opener = openers[subcat.id] || 'A dependable everyday pick.';
  const colorLine = product.c?.length ? ` Available in ${product.c.map((c) => c.name).join(', ')}.` : '';
  const sizeLine = product.sz?.length ? ` Offered in ${product.sz.join(', ')}.` : '';
  return `${opener} ${product.x}${colorLine}${sizeLine} Sold as ${product.pk || 'a single unit'} under the ${dept.name} department, ${subcat.name} selection.`.trim();
}

function buildCustomAttrs(dept, product, subcat) {
  const attrs = {};
  const keys = dept.customFieldSchema.map((s) => s.key);
  const values = [product.x, subcat.name, product.pk || 'Standard', (product.c?.length ? product.c.map((c) => c.name).join(', ') : 'Standard')];
  keys.forEach((k, i) => { if (values[i]) attrs[k] = values[i]; });
  return attrs;
}

function variantUnit(product) {
  return UNIT_MAP[product.u] || 'piece';
}

function makeVariantId(product, idx) { return `var-${slugify(product.n)}-${idx + 1}`; }

/* ------------------------------- main --------------------------------- */

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const imageMap = JSON.parse(fs.readFileSync(IMAGE_MAP_PATH, 'utf8'));
const now = Date.now();
const existingProductIds = new Set(db.products.map((p) => p.id));
const existingSkus = new Set(db.products.map((p) => p.skuCode));
const existingCategoryIds = new Set(db.categories.map((c) => c.id));
const existingDeptIds = new Set(db.departments.map((d) => d.id));

const report = { departments: [], categoriesAdded: 0, productsAdded: 0, imagesWritten: 0, images: [] };
const catSortBase = Math.max(...db.categories.map((c) => c.sortOrder || 0), 100);

for (const deptDef of DEPARTMENTS) {
  if (!existingDeptIds.has(deptDef.id)) {
    db.departments.push({
      id: deptDef.id, slug: deptDef.slug, name: deptDef.name, description: deptDef.description,
      icon: deptDef.icon, bannerColor: deptDef.bannerColor, sortOrder: deptDef.sortOrder,
      isActive: true, deliveryType: deptDef.deliveryType,
      returnPolicy: deptDef.returnPolicy, exchangePolicy: deptDef.exchangePolicy,
      customFieldSchema: deptDef.customFieldSchema,
    });
    existingDeptIds.add(deptDef.id);
    report.departments.push(deptDef.id);
  }

  const deptObj = db.departments.find((d) => d.id === deptDef.id);
  deptObj.isActive = true;

  deptDef.subcategories.forEach((sub, i) => {
    if (!existingCategoryIds.has(sub.id)) {
      db.categories.push({
        id: sub.id, departmentId: deptDef.id, slug: sub.slug, name: sub.name,
        sortOrder: catSortBase + i + 1, isHidden: false, isArchived: false,
      });
      existingCategoryIds.add(sub.id);
      report.categoriesAdded += 1;
    }
  });

  const [deptCode] = DEPT_CODES[deptDef.id];
  deptDef.products.forEach((product, idx) => {
    const slug = slugify(product.n);
    const pid = `np-${deptDef.slug}-${String(idx + 1).padStart(3, '0')}`;
    if (existingProductIds.has(pid)) return;
    const subcat = deptDef.subcategories.find((s) => s.id === product.sub);
    const sku = `${deptCode}-${slugify(product.b).slice(0, 3).toUpperCase()}-${String(idx + 1).padStart(3, '0')}`;
    let skuFinal = sku;
    while (existingSkus.has(skuFinal)) skuFinal = `${skuFinal}X`;

    const colors = product.c?.length ? product.c : null;
    const sizes = product.sz?.length ? product.sz : null;
    const variantSpecs = [];
    if (colors && sizes) {
      for (const c of colors) for (const sz of sizes) variantSpecs.push({ title: `${c.name} / ${sz}`, color: c, size: sz });
    } else if (colors) {
      for (const c of colors) variantSpecs.push({ title: c.name, color: c });
    } else if (sizes) {
      for (const sz of sizes) variantSpecs.push({ title: sz, size: sz });
    } else {
      variantSpecs.push({ title: product.pk || 'Standard' });
    }

    const stockBase = 18 + (hashSeed(pid) % 55);
    const variants = variantSpecs.map((spec, vi) => {
      return {
        id: makeVariantId(product, vi),
        productId: pid,
        variantCode: `${skuFinal}-${vi + 1}`,
        title: spec.title,
        size: spec.size,
        color: spec.color?.name,
        colorHex: spec.color?.hex,
        images: [],
        unit: variantUnit(product),
        packSize: product.pk || spec.title,
        price: product.p,
        salePrice: product.s,
        stockQty: Math.max(4, stockBase - vi * 3),
        reservedQty: 0,
        lowStockThreshold: 5,
        status: 'active',
      };
    });

    const created = new Date(now - (idx + 1) * 36e5 * 7).toISOString();
    db.products.push({
      id: pid, skuCode: skuFinal, departmentId: deptDef.id, categoryId: product.sub,
      name: product.n, slug, brand: product.b,
      description: buildDescription(product, deptDef, subcat),
      subCategory: subcat.name,
      basePrice: product.p, salePrice: product.s, status: 'active',
      isFeatured: Boolean(product.feat), isNewArrival: Boolean(product.new),
      promoEligible: true, popularityScore: 60 + (hashSeed(slug) % 39),
      tags: [subcat.name.toLowerCase(), deptDef.name.toLowerCase(), ...product.n.toLowerCase().split(/\s+/).slice(0, 4)],
      searchTerms: `${product.n} ${product.b} ${subcat.name} ${deptDef.name} ${product.x}`.toLowerCase(),
      photos: [],
      images: [],
      customAttributes: buildCustomAttrs(deptDef, product, subcat),
      sizeGuideType: null, allowSubstitution: false, weightEstimated: false,
      ratingAvg: Math.round((3.9 + (hashSeed(slug + 'r') % 10) / 10) * 10) / 10,
      ratingCount: 8 + (hashSeed(slug + 'c') % 260),
      reviews: [],
      variants,
      createdAt: created,
    });
    imageMap[pid] = {
      productId: pid,
      productName: product.n,
      departmentId: deptDef.id,
      categoryId: product.sub,
      primaryImage: '',
      galleryImages: [],
      variantImages: Object.fromEntries(variants.map((variant) => [variant.id, []])),
      verified: false,
    };
    existingProductIds.add(pid);
    existingSkus.add(skuFinal);
    report.productsAdded += 1;
  });
}

db.categories.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
db.products.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
fs.writeFileSync(IMAGE_MAP_PATH, JSON.stringify(imageMap, null, 2), 'utf8');
fs.writeFileSync(
  path.join(ROOT, 'data', 'new-catalog-injection-report.json'),
  JSON.stringify({ completedAt: new Date().toISOString(), ...report, imageCount: report.images.length }, null, 2),
  'utf8'
);
console.log(`Departments added: ${report.departments.length}`);
console.log(`Categories added: ${report.categoriesAdded}`);
console.log(`Products added: ${report.productsAdded}`);
console.log(`Image files written: ${report.imagesWritten} (total referenced: ${report.images.length})`);
