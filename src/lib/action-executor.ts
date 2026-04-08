/**
 * Executes validated UI actions from LLM against the product panel.
 * Replaces regex-based chat-action-dispatcher for action execution.
 */
import type { UIAction } from '../types/chat-action';
import type { ProductPanelItem } from '../types/product';

export interface ActionContext {
  products: ProductPanelItem[];
  quoteProducts: ProductPanelItem[];
  removeProduct: (partId: number) => void;
  updateQuantity: (partId: number, qty: number) => void;
  addToQuote: (partNumbers: string[]) => void;
  selectProduct: (pn: string) => void;
  setActiveTab: (tab: 'products' | 'quote') => void;
  navigateHome: () => void;
  toast: (msg: string, type: 'info' | 'error' | 'success') => void;
}

/**
 * Execute a list of UI actions. Validates part_number against panel state.
 * Caps at 20 actions to prevent abuse.
 */
export function executeActions(actions: UIAction[], ctx: ActionContext): void {
  const capped = actions.slice(0, 20);

  for (const action of capped) {
    switch (action.action_type) {
      case 'remove_product': {
        const product = _findProduct(action.part_number, ctx);
        if (!product) {
          ctx.toast('Không tìm thấy sản phẩm để xoá', 'error');
          break;
        }
        ctx.removeProduct(product.part_id);
        ctx.toast(`Đã xoá ${product.part_number}`, 'info');
        break;
      }
      case 'set_quantity': {
        const product = _findProduct(action.part_number, ctx);
        if (!product || action.quantity == null) break;
        ctx.updateQuantity(product.part_id, action.quantity);
        ctx.toast(`Số lượng ${product.part_number}: ${action.quantity}`, 'info');
        break;
      }
      case 'switch_tab': {
        if (action.tab) {
          ctx.setActiveTab(action.tab);
        }
        break;
      }
      case 'navigate': {
        if (action.target === 'home') {
          ctx.navigateHome();
        }
        break;
      }
      case 'add_to_quote': {
        if (action.part_number) {
          const product = _findProduct(action.part_number, ctx);
          const pn = product?.part_number ?? action.part_number;
          // Set quantity before adding to quote if provided
          if (product && action.quantity != null && action.quantity > 0) {
            ctx.updateQuantity(product.part_id, action.quantity);
          }
          ctx.addToQuote([pn]);
          ctx.setActiveTab('quote');
          const qtyLabel = action.quantity ? ` (${action.quantity} cái)` : '';
          ctx.toast(`Đã thêm ${pn} vào báo giá${qtyLabel}`, 'info');
        } else {
          // Add all selected products to quote
          const selected = ctx.products.filter(p => p.selected);
          if (selected.length > 0) {
            // Set quantity on all selected if provided
            if (action.quantity != null && action.quantity > 0) {
              selected.forEach(p => ctx.updateQuantity(p.part_id, action.quantity!));
            }
            ctx.addToQuote(selected.map(p => p.part_number));
            ctx.setActiveTab('quote');
            const qtyLabel = action.quantity ? ` (${action.quantity} cái)` : '';
            ctx.toast(`Đã thêm ${selected.length} sản phẩm vào báo giá${qtyLabel}`, 'info');
          }
        }
        break;
      }
      case 'select_product': {
        if (action.part_number) {
          const product = _findProduct(action.part_number, ctx);
          if (product) ctx.selectProduct(product.part_number);
        }
        break;
      }
    }
  }
}

/**
 * Find product by part_number with fuzzy matching.
 * Tries exact match first, then normalized match (ignore spaces, hyphens, case).
 */
function _findProduct(
  partNumber: string | null,
  ctx: ActionContext,
): ProductPanelItem | undefined {
  if (!partNumber) return undefined;

  const all = [...ctx.products, ...ctx.quoteProducts];

  // Exact match
  const exact = all.find(p => p.part_number === partNumber);
  if (exact) return exact;

  // Normalized match: strip spaces, hyphens, case-insensitive
  const norm = _normalize(partNumber);
  return all.find(p => _normalize(p.part_number) === norm);
}

function _normalize(s: string): string {
  return s.replace(/[\s\-_]/g, '').toLowerCase();
}
