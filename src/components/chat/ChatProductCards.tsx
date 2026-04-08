/**
 * Product card list rendered below assistant messages when search results are attached.
 * Shows first 6 products with "Xem thêm" expand button.
 * Cards are compact references — click to highlight in panel.
 */
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ChatProductCard } from './ChatProductCard';
import type { Product, ProductPanelItem } from '../../types/product';

interface ChatProductCardsProps {
  products: Product[];
  panelProducts: ProductPanelItem[];
  onSelect: (pn: string) => void;
}

const VISIBLE_LIMIT = 6;

export function ChatProductCards({ products, panelProducts, onSelect }: ChatProductCardsProps) {
  const [expanded, setExpanded] = useState(false);

  if (products.length === 0) return null;

  // Deduplicate by part_number
  const seen = new Set<string>();
  const unique = products.filter(p => {
    if (seen.has(p.part_number)) return false;
    seen.add(p.part_number);
    return true;
  });

  const visible = expanded ? unique : unique.slice(0, VISIBLE_LIMIT);
  const hiddenCount = unique.length - VISIBLE_LIMIT;

  return (
    <div className="flex flex-col gap-1.5 mt-2 mb-1 max-w-[82%]">
      {visible.map(product => (
        <ChatProductCard
          key={product.part_id}
          product={product}
          panelItem={panelProducts.find(p => p.part_number === product.part_number)}
          onSelect={onSelect}
        />
      ))}

      {hiddenCount > 0 && (
        <button
          type="button"
          onClick={() => setExpanded(prev => !prev)}
          className="flex items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-medium transition-all hover:brightness-110"
          style={{ backgroundColor: 'var(--btn-bg)', color: 'var(--text-muted)' }}
        >
          {expanded ? (
            <>Thu gọn <ChevronUp className="w-3 h-3" /></>
          ) : (
            <>Xem thêm {hiddenCount} sản phẩm <ChevronDown className="w-3 h-3" /></>
          )}
        </button>
      )}
    </div>
  );
}
