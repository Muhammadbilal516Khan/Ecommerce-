/**
 * relink-new-catalog-images.mjs
 *
 * The 400 new-catalog products lost their image references in data/db.json
 * (thumbnail / images / variant images became empty) while the actual image
 * files still exist under public/images/products/new-catalog/<dept>/<slug>-*.svg.
 *
 * This script rebuilds the references from the catalog definition, using only
 * files that exist on disk, and leaves everything else in the DB untouched.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { DEPARTMENTS } from './new-catalog-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const DB_PATH = path.join(ROOT, 'data', 'db.json');
const IMG_BASE = path.join(ROOT, 'public', 'images', 'products', 'new-catalog');

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

const db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
const byId = new Map(db.products.map((p) => [p.id, p]));

let relinked = 0, missingFiles = [], missingPrimary = [];
const usedPrimaries = new Set();

for (const deptDef of DEPARTMENTS) {
  const deptDir = path.join(IMG_BASE, deptDef.slug);
  for (const product of deptDef.products) {
    const slug = slugify(product.n);
    const pid = `np-${deptDef.slug}-${String(deptDef.products.indexOf(product) + 1).padStart(3, '0')}`;
    const rec = byId.get(pid);
    if (!rec) { missingPrimary.push(pid); continue; }

    const colors = product.c?.length ? product.c : null;
    const url = (f) => `/images/products/new-catalog/${deptDef.slug}/${f}`;
    const exists = (f) => fs.existsSync(path.join(deptDir, f));

    // shared gallery views
    const gallery = ['detail', 'packaging', 'lifestyle'].map((v) => `${slug}-${v}.svg`).filter(exists).map(url);
    // front views per colorway
    const frontByColor = new Map();
    if (colors) {
      for (const c of colors) {
        const f = `${slug}-front-${slugify(c.name)}.svg`;
        if (exists(f)) frontByColor.set(c.name, url(f));
      }
    }
    const defaultFront = `${slug}-front.svg`;
    if (exists(defaultFront)) frontByColor.set('__default', url(defaultFront));

    // rebuild variants
    const variants = rec.variants || [];
    for (const v of variants) {
      const colorName = v.color;
      const front = (colorName && frontByColor.get(colorName)) || frontByColor.get('__default') ||
        (colors ? [...frontByColor.values()][0] : null);
      if (!front) { missingFiles.push(`${pid}: no front image found`); continue; }
      v.images = [front, ...gallery];
    }

    const firstFront = (variants[0]?.images || [])[0] || [...frontByColor.values()][0];
    if (!firstFront) { missingPrimary.push(pid); continue; }
    if (usedPrimaries.has(firstFront)) { missingPrimary.push(`${pid}: primary ${firstFront} already used`); continue; }
    usedPrimaries.add(firstFront);

    rec.thumbnail = firstFront;
    rec.images = [...new Set([...variants.flatMap((v) => v.images || [])])];
    rec.photos = [];
    relinked += 1;
  }
}

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
console.log('Products relinked:', relinked);
console.log('Missing image files:', missingFiles.length);
console.log('Primary conflicts/missing:', missingPrimary.length);
missingFiles.concat(missingPrimary).slice(0, 20).forEach((m) => console.log(' -', m));
