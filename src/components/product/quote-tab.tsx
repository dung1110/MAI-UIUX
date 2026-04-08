import { Search } from 'lucide-react';
import type { ProductPanelItem } from '../../types/product';
import { ProductCardQuote } from './product-card-quote';

interface Props {
  quoteProducts: ProductPanelItem[];
  onRemoveFromQuote: (partId: number) => void;
  onConfirm: (partId: number) => void;
  onOrder: () => void;
}

function QuoteEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6">
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: 'var(--btn-bg)', border: '1px solid var(--panel-border)' }}
      >
        <Search className="w-6 h-6" style={{ color: 'var(--text-muted)' }} />
      </div>
      <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
        Chưa có báo giá
      </p>
      <p className="text-xs max-w-[220px]" style={{ color: 'var(--text-muted)' }}>
        Chọn sản phẩm trong tab Sản phẩm rồi nhấn Báo giá
      </p>
    </div>
  );
}

export function QuoteTab({ quoteProducts, onRemoveFromQuote, onConfirm: _onConfirm, onOrder }: Props) {
  if (quoteProducts.length === 0) return <QuoteEmptyState />;

  const hasConfirmed = quoteProducts.some(p => p.status === 'confirmed');

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col">
      <div className="space-y-1.5 flex-1">
        {quoteProducts.map((product, i) => (
          <ProductCardQuote
            key={product.part_id}
            index={i + 1}
            product={product}
            onRemove={() => onRemoveFromQuote(product.part_id)}
          />
        ))}
      </div>

      {hasConfirmed && (
        <div className="pt-3 pb-1">
          <button
            type="button"
            onClick={onOrder}
            className="w-full py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)', color: 'white' }}
          >
            Đặt hàng ({quoteProducts.filter(p => p.status === 'confirmed').length} SP)
          </button>
        </div>
      )}
    </div>
  );
}
