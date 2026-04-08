import { memo } from 'react';
import { X } from 'lucide-react';
import type { ProductPanelItem } from '../../types/product';
import { QuantityStepper } from './quantity-stepper';

interface Props {
  index: number;
  product: ProductPanelItem;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onQuantityChange: (qty: number) => void;
}

export const ProductCardProduct = memo(function ProductCardProduct({
  index, product, isSelected, onSelect, onRemove, onQuantityChange,
}: Props) {
  return (
    <div
      className="flex gap-3 p-3.5 rounded-xl cursor-pointer transition-all duration-200"
      style={{
        backgroundColor: isSelected
          ? 'color-mix(in srgb, var(--accent) 6%, var(--card-elevated-bg, var(--card-bg)))'
          : 'var(--card-elevated-bg, var(--card-bg))',
        border: isSelected ? '2px solid var(--accent)' : '1px solid var(--panel-border)',
        boxShadow: isSelected ? '0 0 20px -4px var(--accent)' : '0 2px 8px -2px var(--shadow-color)',
      }}
      onClick={onSelect}
    >
      {/* Index badge */}
      <div
        className="w-6 h-6 rounded-lg shrink-0 flex items-center justify-center text-[11px] font-bold"
        style={{
          backgroundColor: isSelected ? 'var(--accent)' : 'var(--btn-bg)',
          color: isSelected ? 'white' : 'var(--text-muted)',
          border: isSelected ? 'none' : '1px solid var(--panel-border)',
        }}
      >
        {index}
      </div>

      {/* Product image */}
      <div className="w-12 h-12 rounded-xl shrink-0 overflow-hidden" style={{ border: '1px solid var(--panel-border)' }}>
        <img src="/images/sample_image.jpg" alt="" className="w-full h-full object-cover" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-semibold leading-snug line-clamp-2" style={{ color: 'var(--text-primary)' }}>
          {product.part_description}
        </p>
        <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
          {product.part_number}
        </p>
        {product.brand_name && (
          <span className="inline-block text-[10px] mt-0.5 px-1.5 py-0.5 rounded font-medium"
            style={{ color: 'var(--accent)', backgroundColor: 'color-mix(in srgb, var(--accent) 12%, transparent)' }}>
            {product.brand_name}
          </span>
        )}
      </div>

      {/* Right: quantity + remove */}
      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
        <QuantityStepper value={product.quantity} onChange={onQuantityChange} />
        <button type="button" onClick={onRemove}
          className="w-5 h-5 rounded flex items-center justify-center opacity-30 hover:opacity-100 transition-opacity"
          style={{ color: 'var(--text-muted)' }}>
          <X className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
});
