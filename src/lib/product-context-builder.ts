import type { ProductPanelItem } from '../types/product';

/**
 * Build product context string sent with each chat message.
 * Includes quantities and selected state so LLM can reference accurate info.
 */
export function buildProductContext(
  products: ProductPanelItem[],
  currentProductPn: string | null,
): string {
  if (products.length === 0) return '';

  const allProducts = products
    .map(p => {
      const parts = [`${p.part_number} (${p.brand_name ?? '?'})`];
      if (p.quantity > 1) parts.push(`qty: ${p.quantity}`);
      if (p.selected) parts.push('selected');
      return parts.join(', ');
    })
    .join(' | ');

  let ctx = `All products in panel: ${allProducts}`;

  const active = products.find(p => p.part_number === currentProductPn);
  if (active) {
    ctx += `\n\nUSER HAS SELECTED: ${active.part_number} - ${active.part_description} (${active.brand_name ?? ''}).`;
    ctx += `\nWhen the user says "change brand", "switch to X", "replace with", etc., ONLY apply to THIS selected product (${active.part_number}). Do NOT change other products.`;
  }

  return ctx;
}
