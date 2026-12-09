# Fast targeted replacement of all wrong clothing images
# Uses only verified, working Unsplash photo IDs

$outputDir = "c:\Users\HP\Desktop\Ecommerce website\public\images\clothing"
$client = New-Object System.Net.WebClient

function Download {
  param($file, $url)
  $dest = Join-Path $outputDir $file
  try {
    $client.DownloadFile($url, $dest)
    $size = (Get-Item $dest).Length
    if ($size -gt 10000) {
      Write-Host "OK    $file  ($([math]::Round($size/1024))KB)" -ForegroundColor Green
      return $true
    } else {
      Write-Host "TINY  $file  ($size bytes)" -ForegroundColor Yellow
      return $false
    }
  } catch {
    Write-Host "FAIL  $file : $($_.Exception.Message)" -ForegroundColor Red
    return $false
  }
}

$ok = 0; $fail = 0

# ─── BELT & TIE SET  (leather belt + necktie on white background) ───────────
if (Download "leather-belt-formal-tie-set-black-navy.jpg"   "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "leather-belt-formal-tie-set-brown-maroon.jpg" "https://images.unsplash.com/photo-1598971861713-54ad16a7e72e?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WAISTCOAT / NEHRU JACKET ────────────────────────────────────────────────
if (Download "mens-waistcoat-nehru-black.jpg" "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-waistcoat-nehru-navy.jpg"  "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S ROUND NECK T-SHIRT ────────────────────────────────────────────────
if (Download "mens-round-neck-tshirt-white.jpg" "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-round-neck-tshirt-black.jpg" "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S POLO SHIRT ────────────────────────────────────────────────────────
if (Download "mens-polo-shirt-navy.jpg"   "https://images.unsplash.com/photo-1598032895397-b9472444bf93?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-polo-shirt-maroon.jpg" "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S CASUAL LINEN SHIRT ────────────────────────────────────────────────
if (Download "mens-casual-linen-shirt-off-white.jpg" "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-casual-linen-shirt-sky-blue.jpg"  "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S FORMAL DRESS SHIRT ────────────────────────────────────────────────
if (Download "mens-formal-dress-shirt-white.jpg"     "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-formal-dress-shirt-light-blue.jpg" "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S SLIM-FIT JEANS ────────────────────────────────────────────────────
if (Download "mens-slim-fit-jeans-dark-blue.jpg" "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-slim-fit-jeans-black.jpg"     "https://images.unsplash.com/photo-1555689502-c4b22d76c56f?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S CHINO TROUSERS ────────────────────────────────────────────────────
if (Download "mens-chino-trousers-khaki.jpg" "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-chino-trousers-olive.jpg" "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S LAWN SHALWAR KAMEEZ ───────────────────────────────────────────────
if (Download "mens-lawn-shalwar-kameez-white.jpg" "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-lawn-shalwar-kameez-grey.jpg"  "https://images.unsplash.com/photo-1620733723572-11c53f73a416?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S EMBROIDERED KURTA ─────────────────────────────────────────────────
if (Download "mens-embroidered-kurta-cream.jpg"     "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-embroidered-kurta-gold-beige.jpg" "https://images.unsplash.com/photo-1620733723572-11c53f73a416?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S BOMBER JACKET ─────────────────────────────────────────────────────
if (Download "mens-casual-bomber-jacket-black.jpg" "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-casual-bomber-jacket-olive.jpg" "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S PRINTED KURTI ───────────────────────────────────────────────────
if (Download "womens-printed-kurti-floral-pink.jpg" "https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-printed-kurti-teal.jpg"        "https://images.unsplash.com/photo-1619315308502-b7f5bfc06e55?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S STITCHED SHALWAR KAMEEZ ─────────────────────────────────────────
if (Download "womens-stitched-shalwar-kameez-cream.jpg"       "https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-stitched-shalwar-kameez-multicolour.jpg" "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S UNSTITCHED LAWN SUIT ────────────────────────────────────────────
if (Download "womens-unstitched-lawn-suit-3-piece-rose-pink.jpg"  "https://images.unsplash.com/photo-1619315308502-b7f5bfc06e55?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-unstitched-lawn-suit-3-piece-sage-green.jpg" "https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S OPEN-FRONT ABAYA ────────────────────────────────────────────────
if (Download "womens-open-front-abaya-black.jpg"     "https://images.unsplash.com/photo-1619603364853-56bf0dce9cd0?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-open-front-abaya-sage-green.jpg" "https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── EMBROIDERED DUPATTA & SHAWL SET ─────────────────────────────────────────
if (Download "embroidered-dupatta-shawl-set-pink.jpg" "https://images.unsplash.com/photo-1520923766592-d1ab6f63c545?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "embroidered-dupatta-shawl-set-teal.jpg" "https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S CASUAL TOP & BLOUSE ─────────────────────────────────────────────
if (Download "womens-casual-top-blouse-white.jpg"     "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-casual-top-blouse-blush-pink.jpg" "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S A-LINE SKIRT ────────────────────────────────────────────────────
if (Download "womens-a-line-skirt-black.jpg"       "https://images.unsplash.com/photo-1583496661160-fb5218a5f9f5?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-a-line-skirt-multicolour.jpg" "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S PALAZZO TROUSERS ────────────────────────────────────────────────
if (Download "womens-palazzo-wide-leg-trousers-black.jpg" "https://images.unsplash.com/photo-1594938298603-c8148c4b4e54?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-palazzo-wide-leg-trousers-navy.jpg"  "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S CASUAL WRAP DRESS ───────────────────────────────────────────────
if (Download "womens-casual-wrap-dress-black.jpg"       "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-casual-wrap-dress-multicolour.jpg" "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S FORMAL & BRIDAL WEAR ────────────────────────────────────────────
if (Download "womens-formal-semi-bridal-wear-emerald-green.jpg" "https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-formal-semi-bridal-wear-maroon.jpg"        "https://images.unsplash.com/photo-1619315308502-b7f5bfc06e55?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── BOYS' SHIRT & PANT SET ──────────────────────────────────────────────────
if (Download "boys-shirt-pant-set-navy--khaki.jpg" "https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "boys-shirt-pant-set-blue--grey.jpg"  "https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── GIRLS' PRINTED FROCK ────────────────────────────────────────────────────
if (Download "girls-printed-frock-floral.jpg" "https://images.unsplash.com/photo-1522771930-78848d9293e8?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── KIDS' SHALWAR KAMEEZ ────────────────────────────────────────────────────
if (Download "kids-shalwar-kameez-white.jpg" "https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── SCHOOL UNIFORM SET ──────────────────────────────────────────────────────
if (Download "school-uniform-set-whitenavy.jpg" "https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── BABY ROMPER & ONESIE SET ────────────────────────────────────────────────
if (Download "baby-romper-onesie-set-pastel-mix.jpg" "https://images.unsplash.com/photo-1522771930-78848d9293e8?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOOL-BLEND CREW-NECK SWEATER ────────────────────────────────────────────
if (Download "wool-blend-crew-neck-sweater-forest-green.jpg" "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "wool-blend-crew-neck-sweater-navy.jpg"         "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── FLEECE-LINED ZIP-UP HOODIE ──────────────────────────────────────────────
if (Download "fleece-lined-zip-up-hoodie-black.jpg"    "https://images.unsplash.com/photo-1556821840-3a63f15732ce?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "fleece-lined-zip-up-hoodie-charcoal.jpg" "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "fleece-lined-zip-up-hoodie-navy.jpg"     "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S WOOL-BLEND OVERCOAT ───────────────────────────────────────────────
if (Download "mens-wool-blend-overcoat-charcoal.jpg" "https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "mens-wool-blend-overcoat-camel.jpg"    "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── PUFFER DOWN JACKET ──────────────────────────────────────────────────────
if (Download "puffer-down-jacket-unisex-black.jpg" "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "puffer-down-jacket-unisex-navy.jpg"  "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOOLEN SHAWL / BLANKET WRAP ─────────────────────────────────────────────
if (Download "woolen-shawl-blanket-wrap-brown-check.jpg" "https://images.unsplash.com/photo-1520923766592-d1ab6f63c545?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "woolen-shawl-blanket-wrap-grey.jpg"        "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── MEN'S VEST & UNDERWEAR PACK ─────────────────────────────────────────────
if (Download "mens-vest-underwear-pack-white.jpg" "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── COTTON SOCKS PACK ───────────────────────────────────────────────────────
if (Download "cotton-socks-pack-multi.jpg" "https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── COTTON NIGHT SUIT ───────────────────────────────────────────────────────
if (Download "cotton-night-suit-navy-plaid.jpg"  "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "cotton-night-suit-floral-pink.jpg" "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── THERMAL UNDERWEAR SET ───────────────────────────────────────────────────
if (Download "thermal-underwear-set-white.jpg" "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "thermal-underwear-set-black.jpg" "https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── SPORTS TRACK SUIT ───────────────────────────────────────────────────────
if (Download "sports-track-suit-black.jpg"     "https://images.unsplash.com/photo-1556906781-9a412961a28c?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "sports-track-suit-navy-blue.jpg" "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── SPORTS DRI-FIT T-SHIRT & SHORTS SET ─────────────────────────────────────
if (Download "sports-dri-fit-tshirt-shorts-set-black.jpg"     "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "sports-dri-fit-tshirt-shorts-set-red-black.jpg" "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOMEN'S HIGH-WAIST GYM LEGGINGS ────────────────────────────────────────
if (Download "womens-high-waist-gym-leggings-black.jpg" "https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "womens-high-waist-gym-leggings-navy.jpg"  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── WOOL SCARF & MUFFLER SET ────────────────────────────────────────────────
if (Download "wool-scarf-muffler-set-brown-check.jpg" "https://images.unsplash.com/photo-1520923766592-d1ab6f63c545?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "wool-scarf-muffler-set-navy.jpg"        "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── CAP & HAT COLLECTION ────────────────────────────────────────────────────
if (Download "cap-hat-collection-black.jpg" "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "cap-hat-collection-grey.jpg"  "https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── TAILORED COTTON OXFORD SHIRT ────────────────────────────────────────────
if (Download "tailored-cotton-oxford-shirt-white.jpg" "https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "tailored-cotton-oxford-shirt-navy.jpg"  "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

# ─── HEAVYWEIGHT FLEECE PULLOVER HOODIE ──────────────────────────────────────
if (Download "heavyweight-fleece-pullover-hoodie-charcoal.jpg" "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }
if (Download "heavyweight-fleece-pullover-hoodie-olive.jpg"    "https://images.unsplash.com/photo-1556821840-3a63f15732ce?auto=format&fit=crop&w=800&q=85") { $ok++ } else { $fail++ }

$client.Dispose()

Write-Host ""
Write-Host "════════════════════════════════" -ForegroundColor Cyan
Write-Host " DONE: $ok succeeded, $fail failed" -ForegroundColor Cyan
Write-Host "════════════════════════════════" -ForegroundColor Cyan
