import { memo } from 'react';
import { X, Check } from 'lucide-react';
import type { ProductPanelItem } from '../../types/product';
import { VendorRow } from './VendorRow';

interface ProductCardProps {
  product: ProductPanelItem;
  isActive: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onToggle: () => void;
  onConfirm: () => void;
}

const STATUS_LABELS: Record<string, { text: string; color: string }> = {
  found: { text: 'Tìm thấy', color: 'var(--accent)' },
  searching: { text: 'Đang tìm...', color: 'var(--text-muted)' },
  confirmed: { text: 'Đã xác nhận', color: '#22c55e' },
};

export const ProductCard = memo(function ProductCard({
  product,
  isActive,
  onSelect,
  onRemove,
  onToggle,
  onConfirm,
}: ProductCardProps) {
  const vendors = Object.values(product.vendorResults);
  const hasVendors = vendors.length > 0;
  const statusInfo = STATUS_LABELS[product.status] ?? STATUS_LABELS.found;

  return (
    <div
      className="rounded-xl overflow-hidden transition-all duration-200"
      style={{
        backgroundColor: 'var(--card-elevated-bg, var(--card-bg))',
        border: isActive
          ? '2px solid var(--accent)'
          : '1px solid var(--panel-border)',
        boxShadow: isActive
          ? '0 0 20px -4px var(--shadow-color)'
          : '0 2px 8px -2px var(--shadow-color)',
        cursor: 'pointer',
      }}
      onClick={onSelect}
    >
      {/* Header row */}
      <div className="flex items-start gap-2 p-3">
        {/* Checkbox */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className="mt-0.5 shrink-0 w-4 h-4 rounded border flex items-center justify-center transition-colors"
          style={{
            borderColor: product.selected ? 'var(--accent)' : 'var(--panel-border)',
            backgroundColor: product.selected ? 'var(--accent)' : 'transparent',
          }}
        >
          {product.selected && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
        </button>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="text-sm font-semibold truncate"
              style={{ color: 'var(--text-primary)' }}
            >
              {product.part_number}
            </span>
            <span
              className="text-[10px] px-1.5 py-0.5 rounded-full font-medium shrink-0"
              style={{
                color: statusInfo.color,
                backgroundColor: `color-mix(in srgb, ${statusInfo.color} 15%, transparent)`,
              }}
            >
              {statusInfo.text}
            </span>
          </div>
          {product.brand_name && (
            <span className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
              {product.brand_name}
            </span>
          )}
          <p
            className="text-xs mt-0.5 line-clamp-2 leading-snug"
            style={{ color: 'var(--text-muted)' }}
          >
            {product.part_description}
          </p>
        </div>

        {/* Remove */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center opacity-40 hover:opacity-100 transition-opacity"
          style={{ color: 'var(--text-muted)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Vendor results */}
      {hasVendors && (
        <div className="px-3 pb-2 space-y-1" onClick={(e) => e.stopPropagation()}>
          {vendors.map(v => (
            <VendorRow key={v.vendor_id} vendor={v} />
          ))}
        </div>
      )}

      {/* Confirm button — shown after vendor results, before confirmation */}
      {hasVendors && product.status !== 'confirmed' && (
        <div className="px-3 pb-3" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={onConfirm}
            className="w-full py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-[0.98]"
            style={{
              backgroundImage: 'linear-gradient(135deg, var(--gradient-from), var(--gradient-to))',
              color: 'white',
            }}
          >
            Xác nhận
          </button>
        </div>
      )}
    </div>
  );
});
