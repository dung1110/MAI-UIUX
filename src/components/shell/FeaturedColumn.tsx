import { useState } from 'react';
import { ShoppingBag, FileText } from 'lucide-react';
import { gradientPrimary } from '../../lib/glass';
import { ProductTab } from '../product/product-tab';
import { QuoteTab } from '../product/quote-tab';
import type { ProductPanelItem } from '../../types/product';

type TabId = 'products' | 'quote';

interface FeaturedColumnProps {
  className?: string;
  style?: React.CSSProperties;
  products: ProductPanelItem[];
  quoteProducts: ProductPanelItem[];
  currentProductPn: string | null;
  isCheckingVendors: boolean;
  isSearching: boolean;
  onSelectProduct: (pn: string) => void;
  onRemoveProduct: (partId: number) => void;
  onQuantityChange: (partId: number, qty: number) => void;
  onSelectAll: () => void;
  onGetQuote: () => void;
  onRemoveFromQuote: (partId: number) => void;
  onConfirmProduct: (partId: number) => void;
  onOrder: () => void;
  activeTabOverride?: TabId | null;
  onTabChange?: () => void;
}

export function FeaturedColumn({
  className, style, products, quoteProducts,
  isCheckingVendors, isSearching, onSelectProduct, onRemoveProduct, onQuantityChange,
  onSelectAll, onGetQuote, onRemoveFromQuote, onConfirmProduct, onOrder,
  activeTabOverride,
  onTabChange,
}: FeaturedColumnProps) {
  const [activeTab, setActiveTab] = useState<TabId>('products');
  const tab = activeTabOverride ?? activeTab;

  const handleTabClick = (id: TabId) => {
    setActiveTab(id);
    if (activeTabOverride) onTabChange?.();
  };

  const selectedCount = products.filter(p => p.selected).length;
  const allSelected = products.length > 0 && products.every(p => p.selected);

  const handleGetQuote = () => {
    onGetQuote();
    setActiveTab('quote');
  };

  return (
    <div
      className={`flex flex-col h-full ${className ?? ''}`}
      style={{ backgroundColor: 'var(--col-bg)', ...style }}
    >
      {/* Header */}
      <div
        className="shrink-0 px-5 py-4"
        style={{ backgroundColor: 'var(--col-header-bg)', borderBottom: '1px solid var(--panel-border)' }}
      >
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${gradientPrimary}`}>
            <ShoppingBag className="w-4 h-4" style={{ color: 'var(--text-primary)' }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {tab === 'products' ? 'Sản phẩm' : 'Báo giá'}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {tab === 'products' && products.length > 0 && (
              <button
                type="button"
                onClick={onSelectAll}
                className="px-2.5 py-1.5 rounded-xl text-xs font-medium transition-all active:scale-[0.97]"
                style={{ background: 'var(--btn-bg)', border: '1px solid var(--btn-border)', color: 'var(--btn-text)' }}
              >
                {allSelected ? 'Bỏ chọn' : 'Chọn tất cả'}
              </button>
            )}
            {tab === 'products' && selectedCount > 0 && (
              <button
                type="button"
                onClick={handleGetQuote}
                disabled={isCheckingVendors}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-[0.97] disabled:opacity-50"
                style={{ backgroundImage: 'linear-gradient(135deg, var(--gradient-from), var(--gradient-to))', color: 'white' }}
              >
                <FileText className="w-3 h-3" />
                Báo giá ({selectedCount})
              </button>
            )}
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex gap-1 mt-3 p-0.5 rounded-xl" style={{ backgroundColor: 'var(--btn-bg)' }}>
          {([
            { id: 'products' as TabId, label: 'Sản phẩm', count: products.length, activeColor: 'rgba(56, 152, 236, 0.15)', activeBorder: 'rgba(56, 152, 236, 0.3)' },
            { id: 'quote' as TabId, label: 'Báo giá', count: quoteProducts.length, activeColor: 'rgba(234, 179, 8, 0.15)', activeBorder: 'rgba(234, 179, 8, 0.3)' },
          ]).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleTabClick(t.id)}
              className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all duration-200"
              style={{
                backgroundColor: tab === t.id ? t.activeColor : 'transparent',
                color: tab === t.id ? 'var(--text-primary)' : 'var(--text-muted)',
                boxShadow: tab === t.id ? `0 1px 4px rgba(0,0,0,0.2), inset 0 0 0 1px ${t.activeBorder}` : 'none',
              }}
            >
              {t.label}{t.count > 0 ? ` (${t.count})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {tab === 'products' ? (
        <ProductTab
          products={products}
          isSearching={isSearching}
          onSelectProduct={onSelectProduct}
          onRemoveProduct={onRemoveProduct}
          onQuantityChange={onQuantityChange}
        />
      ) : (
        <QuoteTab
          quoteProducts={quoteProducts}
          onRemoveFromQuote={onRemoveFromQuote}
          onConfirm={onConfirmProduct}
          onOrder={onOrder}
        />
      )}
    </div>
  );
}
