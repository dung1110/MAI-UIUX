/**
 * Single compact product reference card shown below assistant messages.
 * Click = select/highlight product in panel. Shows part_number, brand, description only.
 * Per validated plan: no qty stepper, no quote button — reference only.
 */
import type { Product, ProductPanelItem } from '../../types/product';
import { Package } from 'lucide-react';

interface ChatProductCardProps {
  product: Product;
  panelItem?: ProductPanelItem;
  onSelect: (pn: string) => void;
}

export function ChatProductCard({ product, panelItem, onSelect }: ChatProductCardProps) {
  const desc = product.part_description
    ? product.part_description.length > 60
      ? product.part_description.slice(0, 57) + '...'
      : product.part_description
    : '';

  return (
    <button
      type="button"
      onClick={() => onSelect(product.part_number)}
      className="flex items-center gap-2.5 w-full text-left px-3 py-2 rounded-xl transition-all duration-150 hover:brightness-110 active:scale-[0.98]"
      style={{
        backgroundColor: 'var(--chat-assistant-bg)',
        border: `1px solid ${panelItem?.selected ? 'var(--accent)' : 'var(--panel-border)'}`,
      }}
    >
      <div
        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
        style={{ backgroundColor: 'var(--btn-bg)' }}
      >
        <Package className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {product.part_number}
          </span>
          {product.brand_name && (
            <span
              className="text-[10px] px-1.5 py-0.5 rounded-md font-medium shrink-0"
              style={{ backgroundColor: 'var(--btn-bg)', color: 'var(--text-muted)' }}
            >
              {product.brand_name}
            </span>
          )}
        </div>
        {desc && (
          <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {desc}
          </div>
        )}
      </div>
    </button>
  );
}
