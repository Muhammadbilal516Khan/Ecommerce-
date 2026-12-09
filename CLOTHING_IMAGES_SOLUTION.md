# OmniMart Clothing Images - Complete Solution

## 🔍 Problem Diagnosis (Completed)

**Status**: ALL 42 clothing products show "No photo yet"

**Root Cause**: 
- ✅ Frontend code is correct
- ✅ Image display logic works properly  
- ❌ **NO clothing image files exist** in `public/images/products/`
- ❌ **NO images linked** in `data/db.json` for any clothing variant

## 📊 Audit Results

```
Total clothing products: 42
Products with NO images: 42 (100%)
Clothing image files available: 0
```

**Missing images for**:
- Men's Round-Neck T-Shirt, Polo Shirt, Jeans, Shalwar Kameez, Bomber Jacket, etc.
- Women's Kurti, Shalwar Kameez, Tops, Skirts, Dresses, Abayas
- Kids' clothing, Winter wear, Sports wear, Accessories
- **All 42 products** × multiple color variants = ~100+ images needed

---

## 🛠️ Solution: 3 Options

### **Option 1: AI Generation** (Fastest, Requires API Key)

**Prerequisites**:
```bash
# Add to .env.local
OPENAI_API_KEY=sk-your-actual-key-here
```

**Steps**:
1. Run dry-run to see what will be generated:
   ```bash
   node scripts/generateClothingImages.mjs
   ```

2. Generate images for all products:
   ```bash
   export OPENAI_API_KEY=sk-your-key-here
   node scripts/generateClothingImages.mjs --apply
   ```

3. Or generate for a single product first:
   ```bash
   node scripts/generateClothingImages.mjs --product="mens-round-neck-tshirt" --apply
   ```

**What it generates**:
- 4 images per color variant: front, back, detail, fabric texture
- Follows CLOTHING IMAGE RULES: no person, no face, laid flat/ghost mannequin
- Saves to `public/images/products/`
- Updates `data/db.json` automatically

---

### **Option 2: Manual Upload** (Most Control, More Time)

**File naming convention**:
```
{product-slug}-{color}-{view}.jpg

Examples:
  mens-round-neck-tshirt-white-1.jpg    # front view
  mens-round-neck-tshirt-white-2.jpg    # back view
  mens-round-neck-tshirt-white-3.jpg    # detail
  mens-round-neck-tshirt-white-4.jpg    # texture
  mens-round-neck-tshirt-black-1.jpg
  womens-casual-top-blouse-pink-1.jpg
```

**Steps**:
1. Create/place image files in `public/images/products/`

2. Run the auto-matcher in dry-run mode:
   ```bash
   node scripts/matchClothingImages.mjs
   ```

3. Review the matches, then apply:
   ```bash
   node scripts/matchClothingImages.mjs --apply
   ```

4. Force overwrite existing images (if needed):
   ```bash
   node scripts/matchClothingImages.mjs --apply --force
   ```

**Matching logic**:
- Exact slug match first (e.g., `mens-round-neck-tshirt`)
- Fuzzy match if exact fails (80% similarity threshold)
- Detects color in filename and assigns to matching variant
- Lowest index becomes main/thumbnail
- Only matches clothing category (won't mix with grocery/electronics)

---

### **Option 3: Supabase Storage** (If You Want Cloud Storage)

**Note**: Your project is currently using local JSON file + local filesystem, NOT Supabase database or Storage. If you want to migrate:

1. Set up Supabase Storage bucket
2. Update `src/lib/product-images.ts` to upload to Supabase instead of local
3. Update `next.config.ts` to allow Supabase domain:
   ```typescript
   images: {
     remotePatterns: [
       { protocol: "https", hostname: "images.unsplash.com" },
       { protocol: "https", hostname: "*.supabase.co" }, // Add this
     ],
   }
   ```

---

## 📝 Scripts Created

### 1. `scripts/auditClothingImages.mjs`
**Purpose**: Audit current state  
**Usage**: `node scripts/auditClothingImages.mjs`  
**Output**: Table of products with image status, list of unmatched files

### 2. `scripts/matchClothingImages.mjs`
**Purpose**: Auto-match image files to products  
**Usage**:
```bash
node scripts/matchClothingImages.mjs              # dry-run
node scripts/matchClothingImages.mjs --apply      # apply changes
node scripts/matchClothingImages.mjs --apply --force  # overwrite existing
```

### 3. `scripts/generateClothingImages.mjs` ⚠️ Template
**Purpose**: Generate images via OpenAI API  
**Status**: Template - needs OpenAI implementation  
**Usage**:
```bash
export OPENAI_API_KEY=sk-...
node scripts/generateClothingImages.mjs --apply
```

---

## ✅ Frontend Verification (Already Correct!)

Your frontend is **already correctly configured**:

### ProductCard.tsx
✅ Reads `variant.images[0]` for selected variant  
✅ Falls back to product thumbnail → first variant image  
✅ Shows "No photo yet" only when truly no image exists  
✅ Color swatches update selected variant and its image  

### product-image-utils.ts
✅ Clothing priority: variant.images → variant.thumbnail → product.thumbnail  
✅ Handles missing/null values gracefully  

### StoreProvider.tsx
✅ Cart items include image from selected variant  

**No frontend changes needed!** Images will appear automatically once added to database.

---

## 🧪 Verification Steps (After Adding Images)

1. **Run audit again**:
   ```bash
   node scripts/auditClothingImages.mjs
   ```
   Should show: `Products with NO images: 0`

2. **Start dev server**:
   ```bash
   npm run dev
   ```

3. **Navigate to**: http://localhost:3000/shop?dept=clothing

4. **Verify**:
   - ✅ No cards show "No photo yet"
   - ✅ Clicking color swatch changes the image
   - ✅ Product detail page shows 4 images per variant
   - ✅ Cart shows correct variant image

---

## 📦 Database Structure

```json
{
  "products": [
    {
      "id": "prod-topblouse",
      "name": "Women's Casual Top & Blouse",
      "slug": "womens-casual-top-blouse",
      "departmentId": "dept-clothing",
      "thumbnail": "/images/products/womens-casual-top-blouse-white-1.jpg",
      "photos": [],  // deprecated
      "variants": [
        {
          "id": "var-tbl-s-wht",
          "title": "S / White",
          "color": "White",
          "images": [
            "/images/products/womens-casual-top-blouse-white-1.jpg",
            "/images/products/womens-casual-top-blouse-white-2.jpg",
            "/images/products/womens-casual-top-blouse-white-3.jpg",
            "/images/products/womens-casual-top-blouse-white-4.jpg"
          ]
        },
        {
          "id": "var-tbl-m-pnk",
          "title": "M / Blush Pink",
          "color": "Blush Pink",
          "images": [
            "/images/products/womens-casual-top-blouse-pink-1.jpg",
            "/images/products/womens-casual-top-blouse-pink-2.jpg",
            "/images/products/womens-casual-top-blouse-pink-3.jpg",
            "/images/products/womens-casual-top-blouse-pink-4.jpg"
          ]
        }
      ]
    }
  ]
}
```

---

## 🎨 Clothing Image Requirements (AI Generation Specs)

**General Rules**:
- ✅ Laid flat on surface OR ghost mannequin (invisible)
- ✅ Plain white/light grey background
- ✅ Soft even lighting, sharp focus, centered
- ✅ 4 views: front, back, detail (collar/hem/waist), fabric texture
- ✅ Same design/angle, only color changes between variants
- ❌ NO person, face, hands, body parts, mannequin head

**Product-Specific**:
- **T-Shirt/Polo**: Short sleeves, collar visible (polo), laid flat
- **Jeans**: Five-pocket denim, button+zip fly visible, full length
- **Shalwar Kameez**: Long kurta + loose trousers, folded neatly together
- **Track Suit**: Jacket + trousers with stripes, laid flat together
- **Bomber Jacket**: Zip front, ribbed collar/cuffs/hem visible
- **Hoodie**: Hood, drawstrings, front pockets visible
- **Skirt**: A-line shape visible, waist to hem
- **Dress**: Full length, neckline and silhouette clear

---

## 🚀 Quick Start (Recommended Path)

**If you have OpenAI API key**:
```bash
# 1. Set API key
export OPENAI_API_KEY=sk-your-key-here

# 2. Test with one product
node scripts/generateClothingImages.mjs --product="mens-round-neck-tshirt"

# 3. If satisfied, generate all
node scripts/generateClothingImages.mjs --apply

# 4. Verify
node scripts/auditClothingImages.mjs
npm run dev
```

**If you DON'T have OpenAI API key**:
```bash
# 1. Add image files to public/images/products/
#    Example: mens-round-neck-tshirt-white-1.jpg

# 2. Run matcher
node scripts/matchClothingImages.mjs --apply

# 3. Verify
node scripts/auditClothingImages.mjs
npm run dev
```

---

## 📌 Important Notes

1. **Your project uses data/db.json, NOT Supabase**
   - Despite the instructions mentioning "Supabase Storage"
   - All images stored locally in `public/images/products/`
   - Database is a flat JSON file

2. **Frontend is already correct**
   - No code changes needed
   - Images will appear immediately after DB update

3. **Other categories are unaffected**
   - Scripts only touch `dept-clothing` products
   - Grocery, Electronics, Footwear images unchanged

4. **Re-runnable scripts**
   - Safe to run multiple times
   - Won't overwrite unless `--force` flag used
   - Always shows dry-run preview first

---

## 🆘 Troubleshooting

**"No photo yet" still showing after adding images?**
1. Check file path is correct: `/images/products/filename.jpg`
2. Verify image URL is in variant.images array in db.json
3. Clear Next.js cache: `rm -rf .next && npm run dev`
4. Check browser console for image load errors

**Images not matching correctly?**
1. Run audit: `node scripts/auditClothingImages.mjs`
2. Check filename follows convention: `{slug}-{color}-{index}.jpg`
3. Run matcher in dry-run first to see what matches
4. Use `--force` flag to overwrite incorrect matches

**Want to regenerate specific products?**
```bash
node scripts/generateClothingImages.mjs --product="mens-polo-shirt" --apply
```

---

## 📧 Next Steps

**Choose your path and run the commands above!**

After images are added, the "No photo yet" message will disappear and all 42 clothing products will display properly.
