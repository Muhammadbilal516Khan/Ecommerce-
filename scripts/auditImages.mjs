import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const baseUrl = (process.env.OMNIMART_BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const catalogUrl = `${baseUrl}/api/admin/catalog`;
const auditUrl = `${baseUrl}/api/admin/images/audit`;
const reportPath = path.join(process.cwd(), 'data', 'clothing-image-audit.json');

async function readJson(response) {
  return response.json().catch(() => ({}));
}

const catalogResponse = await fetch(catalogUrl).catch((error) => {
  console.error(`Could not reach ${catalogUrl}. Start OmniMart first.`);
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});

if (!catalogResponse.ok) {
  const result = await readJson(catalogResponse);
  console.error(result.error || `Catalog request failed with HTTP ${catalogResponse.status}.`);
  process.exit(1);
}

const catalog = await readJson(catalogResponse);
const clothingProducts = (catalog.products || []).filter((product) => product.departmentId === 'dept-clothing');
const report = {
  completedAt: new Date().toISOString(),
  departmentId: 'dept-clothing',
  scannedProducts: clothingProducts.length,
  reviewedImages: 0,
  failedImages: 0,
  generatedVariants: 0,
  mismatchedImages: [],
  generationFailures: [],
};

for (let index = 0; index < clothingProducts.length; index += 1) {
  const product = clothingProducts[index];
  console.log(`[${index + 1}/${clothingProducts.length}] Auditing ${product.name}`);
  const response = await fetch(auditUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId: product.id }),
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
  const result = await readJson(response);
  report.reviewedImages += result.reviewedImages || 0;
  report.generatedVariants += result.generatedVariants || 0;
  report.mismatchedImages.push(...(result.mismatchedImages || []));
  report.generationFailures.push(...(result.generationFailures || []));
  if (!response.ok) {
    report.failedImages = report.mismatchedImages.length;
    await mkdir(path.dirname(reportPath), { recursive: true });
    await writeFile(reportPath, JSON.stringify(report, null, 2), 'utf-8');
    console.error(result.error || `Audit failed with HTTP ${response.status}.`);
    console.error(`Partial report saved to ${reportPath}.`);
    process.exit(1);
  }
}

report.failedImages = report.mismatchedImages.length;
await mkdir(path.dirname(reportPath), { recursive: true });
await writeFile(reportPath, JSON.stringify(report, null, 2), 'utf-8');

console.log(`Scanned ${report.scannedProducts} clothing products.`);
console.log(`Vision-reviewed ${report.reviewedImages} clothing images.`);
console.log(`Failed image audit: ${report.failedImages}`);
for (const failure of report.mismatchedImages) {
  console.log(`- ${failure.productName} / ${failure.variantTitle} / ${failure.color || 'color missing'}`);
  console.log(`  ${failure.image}`);
  console.log(`  ${failure.reason}`);
}
console.log(`Generated four-view sets for ${report.generatedVariants} clothing variants.`);
if (report.generationFailures.length) {
  console.log(`Image coming soon for ${report.generationFailures.length} view(s) after validation/generation failure:`);
  for (const failure of report.generationFailures) {
    console.log(`- ${failure.productName} / ${failure.variantTitle} / ${failure.color} / ${failure.view}: ${failure.reason}`);
  }
}
console.log(`Audit report: ${reportPath}`);
