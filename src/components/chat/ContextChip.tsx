import { X } from 'lucide-react';
import type { ProductPanelItem } from '../../types/product';

interface ContextChipProps {
  products: ProductPanelItem[];
  onDeselect: (pn: string) => void;
}

const MAX_VISIBLE = 5;

export function ContextChip({ products, onDeselect }: ContextChipProps) {
  if (products.length === 0) return null;

  const visible = products.slice(0, MAX_VISIBLE);
  const overflow = products.length - MAX_VISIBLE;

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {visible.map(p => (
        <div
          key={p.part_number}
          className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium max-w-[140px]"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--accent) 15%, transparent)',
            border: '1px solid color-mix(in srgb, var(--accent) 30%, transparent)',
            color: 'var(--accent)',
          }}
        >
          <span className="truncate">{p.part_number}</span>
          <button
            type="button"
            onClick={() => onDeselect(p.part_number)}
            className="shrink-0 w-3.5 h-3.5 rounded flex items-center justify-center hover:bg-white/10"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      ))}
      {overflow > 0 && (
        <span
          className="px-2 py-0.5 rounded text-[11px] font-medium"
          style={{ color: 'var(--text-muted)', backgroundColor: 'var(--btn-bg)' }}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
