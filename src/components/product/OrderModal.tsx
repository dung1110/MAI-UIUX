import { useState } from 'react';
import { X, Package } from 'lucide-react';
import type { ProductPanelItem } from '../../types/product';
import { saveOrder, type OrderItem } from '../../lib/order-storage';

interface OrderModalProps {
  products: ProductPanelItem[];
  onClose: () => void;
  onConfirmed: () => void;
}

export function OrderModal({ products, onClose, onConfirmed }: OrderModalProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(products.map(p => [p.part_number, 1])),
  );

  const handleSubmit = () => {
    const items: OrderItem[] = products.map(p => ({
      part_number: p.part_number,
      part_description: p.part_description,
      brand_name: p.brand_name,
      quantity: quantities[p.part_number] ?? 1,
    }));
    saveOrder(items);
    onConfirmed();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 backdrop-blur-sm"
        style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className="relative w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--panel-bg)',
          border: '1px solid var(--panel-border)',
          boxShadow: '0 24px 48px -12px rgba(0,0,0,0.5)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--panel-border)' }}>
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Xác nhận đặt hàng
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/5">
            <X className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        {/* Product list */}
        <div className="max-h-[300px] overflow-y-auto px-5 py-3 space-y-3">
          {products.map(p => (
            <div
              key={p.part_number}
              className="flex items-center gap-3 p-3 rounded-xl"
              style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--panel-border)' }}
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {p.part_number}
                </div>
                <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {p.part_description}
                </div>
              </div>
              <input
                type="number"
                min={1}
                value={quantities[p.part_number] ?? 1}
                onChange={e => setQuantities(prev => ({ ...prev, [p.part_number]: Math.max(1, parseInt(e.target.value) || 1) }))}
                className="w-16 px-2 py-1 rounded-lg text-sm text-center bg-transparent outline-none"
                style={{
                  border: '1px solid var(--panel-border)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex gap-2 px-5 py-4" style={{ borderTop: '1px solid var(--panel-border)' }}>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 rounded-xl text-sm font-medium"
            style={{
              backgroundColor: 'var(--btn-bg)',
              border: '1px solid var(--btn-border)',
              color: 'var(--btn-text)',
            }}
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="flex-1 py-2 rounded-xl text-sm font-semibold"
            style={{
              background: 'linear-gradient(135deg, #22c55e, #16a34a)',
              color: 'white',
            }}
          >
            Xác nhận ({products.length} SP)
          </button>
        </div>
      </div>
    </div>
  );
}
