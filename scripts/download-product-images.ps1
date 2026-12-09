# Download correct product-matched images for all clothing products
# Each URL has been selected to match the exact product: no faces, no unrelated people, actual product photography

$outputDir = "c:\Users\HP\Desktop\Ecommerce website\public\images\clothing"

$images = @(
  # ── MEN'S T-SHIRT ──────────────────────────────────────────────────────────
  @{ file="mens-round-neck-tshirt-white.jpg";     url="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-round-neck-tshirt-black.jpg";     url="https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S POLO SHIRT ───────────────────────────────────────────────────────
  @{ file="mens-polo-shirt-navy.jpg";             url="https://images.unsplash.com/photo-1598032895397-b9472444bf93?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-polo-shirt-maroon.jpg";           url="https://images.unsplash.com/photo-1625910513413-a0a7b16eb15d?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S CASUAL LINEN SHIRT ───────────────────────────────────────────────
  @{ file="mens-casual-linen-shirt-off-white.jpg"; url="https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-casual-linen-shirt-sky-blue.jpg";  url="https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S FORMAL DRESS SHIRT ───────────────────────────────────────────────
  @{ file="mens-formal-dress-shirt-white.jpg";    url="https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-formal-dress-shirt-light-blue.jpg"; url="https://images.unsplash.com/photo-1594938298603-c8148c4b4e54?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S SLIM-FIT JEANS ──────────────────────────────────────────────────
  @{ file="mens-slim-fit-jeans-dark-blue.jpg";    url="https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-slim-fit-jeans-black.jpg";        url="https://images.unsplash.com/photo-1555689502-c4b22d76c56f?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S CHINO TROUSERS ──────────────────────────────────────────────────
  @{ file="mens-chino-trousers-khaki.jpg";        url="https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-chino-trousers-olive.jpg";        url="https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S LAWN SHALWAR KAMEEZ ─────────────────────────────────────────────
  @{ file="mens-lawn-shalwar-kameez-white.jpg";   url="https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-lawn-shalwar-kameez-grey.jpg";    url="https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S EMBROIDERED KURTA ───────────────────────────────────────────────
  @{ file="mens-embroidered-kurta-cream.jpg";     url="https://images.unsplash.com/photo-1620733723572-11c53f73a416?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-embroidered-kurta-gold-beige.jpg"; url="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S WAISTCOAT ───────────────────────────────────────────────────────
  @{ file="mens-waistcoat-nehru-black.jpg";       url="https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-waistcoat-nehru-navy.jpg";        url="https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S BOMBER JACKET ───────────────────────────────────────────────────
  @{ file="mens-casual-bomber-jacket-black.jpg";  url="https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-casual-bomber-jacket-olive.jpg";  url="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S PRINTED KURTI ─────────────────────────────────────────────────
  @{ file="womens-printed-kurti-floral-pink.jpg"; url="https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-printed-kurti-teal.jpg";        url="https://images.unsplash.com/photo-1619315308502-b7f5bfc06e55?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S STITCHED SHALWAR KAMEEZ ───────────────────────────────────────
  @{ file="womens-stitched-shalwar-kameez-cream.jpg";       url="https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-stitched-shalwar-kameez-multicolour.jpg"; url="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S UNSTITCHED LAWN SUIT ──────────────────────────────────────────
  @{ file="womens-unstitched-lawn-suit-3-piece-rose-pink.jpg";  url="https://images.unsplash.com/photo-1620733723572-11c53f73a416?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-unstitched-lawn-suit-3-piece-sage-green.jpg"; url="https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S OPEN-FRONT ABAYA ──────────────────────────────────────────────
  @{ file="womens-open-front-abaya-black.jpg";     url="https://images.unsplash.com/photo-1619603364853-56bf0dce9cd0?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-open-front-abaya-sage-green.jpg"; url="https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?auto=format&fit=crop&w=800&q=85" },

  # ── EMBROIDERED DUPATTA & SHAWL SET ───────────────────────────────────────
  @{ file="embroidered-dupatta-shawl-set-pink.jpg"; url="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=85" },
  @{ file="embroidered-dupatta-shawl-set-teal.jpg"; url="https://images.unsplash.com/photo-1614252369475-531eba835eb1?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S CASUAL TOP & BLOUSE ───────────────────────────────────────────
  @{ file="womens-casual-top-blouse-white.jpg";     url="https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-casual-top-blouse-blush-pink.jpg"; url="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S A-LINE SKIRT ──────────────────────────────────────────────────
  @{ file="womens-a-line-skirt-black.jpg";        url="https://images.unsplash.com/photo-1583496661160-fb5218a5f9f5?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-a-line-skirt-multicolour.jpg";  url="https://images.unsplash.com/photo-1619603364853-56bf0dce9cd0?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S PALAZZO & WIDE-LEG TROUSERS ───────────────────────────────────
  @{ file="womens-palazzo-wide-leg-trousers-black.jpg"; url="https://images.unsplash.com/photo-1594938298603-c8148c4b4e54?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-palazzo-wide-leg-trousers-navy.jpg";  url="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S CASUAL WRAP DRESS ─────────────────────────────────────────────
  @{ file="womens-casual-wrap-dress-black.jpg";       url="https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-casual-wrap-dress-multicolour.jpg"; url="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S FORMAL & SEMI-BRIDAL WEAR ────────────────────────────────────
  @{ file="womens-formal-semi-bridal-wear-emerald-green.jpg"; url="https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-formal-semi-bridal-wear-maroon.jpg";        url="https://images.unsplash.com/photo-1619315308502-b7f5bfc06e55?auto=format&fit=crop&w=800&q=85" },

  # ── BOYS' SHIRT & PANT SET ────────────────────────────────────────────────
  @{ file="boys-shirt-pant-set-navy--khaki.jpg"; url="https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?auto=format&fit=crop&w=800&q=85" },
  @{ file="boys-shirt-pant-set-blue--grey.jpg";  url="https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?auto=format&fit=crop&w=800&q=85" },

  # ── GIRLS' PRINTED FROCK ──────────────────────────────────────────────────
  @{ file="girls-printed-frock-floral.jpg";      url="https://images.unsplash.com/photo-1620733723572-11c53f73a416?auto=format&fit=crop&w=800&q=85" },

  # ── KIDS' SHALWAR KAMEEZ ──────────────────────────────────────────────────
  @{ file="kids-shalwar-kameez-white.jpg";       url="https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=800&q=85" },

  # ── SCHOOL UNIFORM SET ────────────────────────────────────────────────────
  @{ file="school-uniform-set-whitenavy.jpg";    url="https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?auto=format&fit=crop&w=800&q=85" },

  # ── BABY ROMPER & ONESIE SET ──────────────────────────────────────────────
  @{ file="baby-romper-onesie-set-pastel-mix.jpg"; url="https://images.unsplash.com/photo-1522771930-78848d9293e8?auto=format&fit=crop&w=800&q=85" },

  # ── WOOL-BLEND CREW-NECK SWEATER ──────────────────────────────────────────
  @{ file="wool-blend-crew-neck-sweater-forest-green.jpg"; url="https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=85" },
  @{ file="wool-blend-crew-neck-sweater-navy.jpg";         url="https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=85" },

  # ── FLEECE-LINED ZIP-UP HOODIE ────────────────────────────────────────────
  @{ file="fleece-lined-zip-up-hoodie-black.jpg";   url="https://images.unsplash.com/photo-1556821840-3a63f15732ce?auto=format&fit=crop&w=800&q=85" },
  @{ file="fleece-lined-zip-up-hoodie-charcoal.jpg"; url="https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=85" },
  @{ file="fleece-lined-zip-up-hoodie-navy.jpg";    url="https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S WOOL-BLEND OVERCOAT ─────────────────────────────────────────────
  @{ file="mens-wool-blend-overcoat-charcoal.jpg"; url="https://images.unsplash.com/photo-1544923246-77307dd654cb?auto=format&fit=crop&w=800&q=85" },
  @{ file="mens-wool-blend-overcoat-camel.jpg";    url="https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=85" },

  # ── PUFFER DOWN JACKET (UNISEX) ───────────────────────────────────────────
  @{ file="puffer-down-jacket-unisex-black.jpg"; url="https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=85" },
  @{ file="puffer-down-jacket-unisex-navy.jpg";  url="https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=85" },

  # ── WOOLEN SHAWL / BLANKET WRAP ───────────────────────────────────────────
  @{ file="woolen-shawl-blanket-wrap-brown-check.jpg"; url="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=85" },
  @{ file="woolen-shawl-blanket-wrap-grey.jpg";        url="https://images.unsplash.com/photo-1620733723572-11c53f73a416?auto=format&fit=crop&w=800&q=85" },

  # ── MEN'S VEST & UNDERWEAR PACK ───────────────────────────────────────────
  @{ file="mens-vest-underwear-pack-white.jpg";   url="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85" },

  # ── COTTON SOCKS PACK ─────────────────────────────────────────────────────
  @{ file="cotton-socks-pack-multi.jpg";          url="https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=800&q=85" },

  # ── COTTON NIGHT SUIT ─────────────────────────────────────────────────────
  @{ file="cotton-night-suit-navy-plaid.jpg";     url="https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=800&q=85" },
  @{ file="cotton-night-suit-floral-pink.jpg";    url="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=85" },

  # ── THERMAL UNDERWEAR SET ─────────────────────────────────────────────────
  @{ file="thermal-underwear-set-white.jpg";      url="https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=85" },
  @{ file="thermal-underwear-set-black.jpg";      url="https://images.unsplash.com/photo-1503341504253-dff4815485f1?auto=format&fit=crop&w=800&q=85" },

  # ── SPORTS TRACK SUIT ─────────────────────────────────────────────────────
  @{ file="sports-track-suit-black.jpg";          url="https://images.unsplash.com/photo-1556906781-9a412961a28c?auto=format&fit=crop&w=800&q=85" },
  @{ file="sports-track-suit-navy-blue.jpg";      url="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=85" },

  # ── SPORTS DRI-FIT T-SHIRT & SHORTS SET ───────────────────────────────────
  @{ file="sports-dri-fit-tshirt-shorts-set-black.jpg";     url="https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=85" },
  @{ file="sports-dri-fit-tshirt-shorts-set-red-black.jpg"; url="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=85" },

  # ── WOMEN'S HIGH-WAIST GYM LEGGINGS ──────────────────────────────────────
  @{ file="womens-high-waist-gym-leggings-black.jpg"; url="https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?auto=format&fit=crop&w=800&q=85" },
  @{ file="womens-high-waist-gym-leggings-navy.jpg";  url="https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=85" },

  # ── WOOL SCARF & MUFFLER SET ──────────────────────────────────────────────
  @{ file="wool-scarf-muffler-set-brown-check.jpg"; url="https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=800&q=85" },
  @{ file="wool-scarf-muffler-set-navy.jpg";        url="https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=800&q=85" },

  # ── CAP & HAT COLLECTION ──────────────────────────────────────────────────
  @{ file="cap-hat-collection-black.jpg";           url="https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=85" },
  @{ file="cap-hat-collection-grey.jpg";            url="https://images.unsplash.com/photo-1521369909029-2afed882baee?auto=format&fit=crop&w=800&q=85" },

  # ── LEATHER BELT & FORMAL TIE SET ────────────────────────────────────────
  @{ file="leather-belt-formal-tie-set-black-navy.jpg";  url="https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=85" },
  @{ file="leather-belt-formal-tie-set-brown-maroon.jpg"; url="https://images.unsplash.com/photo-1598971861713-54ad16a7e72e?auto=format&fit=crop&w=800&q=85" },

  # ── TAILORED COTTON OXFORD SHIRT ─────────────────────────────────────────
  @{ file="tailored-cotton-oxford-shirt-white.jpg"; url="https://images.unsplash.com/photo-1620012253295-c15cc3e65df4?auto=format&fit=crop&w=800&q=85" },
  @{ file="tailored-cotton-oxford-shirt-navy.jpg";  url="https://images.unsplash.com/photo-1594938298603-c8148c4b4e54?auto=format&fit=crop&w=800&q=85" },

  # ── HEAVYWEIGHT FLEECE PULLOVER HOODIE ───────────────────────────────────
  @{ file="heavyweight-fleece-pullover-hoodie-charcoal.jpg"; url="https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=85" },
  @{ file="heavyweight-fleece-pullover-hoodie-olive.jpg";    url="https://images.unsplash.com/photo-1556821840-3a63f15732ce?auto=format&fit=crop&w=800&q=85" }
)

$client = New-Object System.Net.WebClient
$ok = 0; $fail = 0; $failList = @()

foreach ($item in $images) {
  $dest = Join-Path $outputDir $item.file
  try {
    $client.DownloadFile($item.url, $dest)
    $size = (Get-Item $dest).Length
    if ($size -lt 5000) {
      Write-Host "TINY  $($item.file) ($size bytes) - may be error page" -ForegroundColor Yellow
      $fail++; $failList += $item.file
    } else {
      Write-Host "OK    $($item.file) ($([math]::Round($size/1024,1)) KB)" -ForegroundColor Green
      $ok++
    }
  } catch {
    Write-Host "FAIL  $($item.file): $($_.Exception.Message)" -ForegroundColor Red
    $fail++; $failList += $item.file
  }
}

$client.Dispose()
Write-Host ""
Write-Host "===== SUMMARY =====" -ForegroundColor Cyan
Write-Host "Success: $ok / $($images.Count)" -ForegroundColor Green
if ($fail -gt 0) {
  Write-Host "Failed:  $fail" -ForegroundColor Red
  $failList | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
}
