import { memo, useState, useEffect } from 'react';
import { X, PackageX } from 'lucide-react';
import type { ProductPanelItem } from '../../types/product';
import type { VendorResult } from '../../types/vendor';

const MIN_SPINNER_MS = 2000;

interface Props {
  index: number;
  product: ProductPanelItem;
  onRemove: () => void;
}

function parseStock(stock: string | number | undefined): number | null {
  if (stock == null) return null;
  if (typeof stock === 'number') return stock;
  const n = parseInt(stock.replace(/[^0-9]/g, ''), 10);
  return isNaN(n) ? null : n;
}

function formatPrice(price?: number): string {
  if (price == null) return '—';
  return price.toLocaleString('vi-VN') + ' ₫';
}

function getLeadLabel(qty: number, v: VendorResult) {
  const stock = parseStock(v.stock);
  if (stock === null) return { text: 'Liên hệ', cls: 'text-slate-400' };
  if (qty <= stock) return { text: 'Giao ngay', cls: 'text-emerald-400' };
  return { text: `Còn ${stock}`, cls: 'text-amber-400' };
}

/** Animated spinner ring — matches product tab style */
function SpinnerRing({ size = 28 }: { size?: number }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div className="absolute inset-0 rounded-full border-2 border-transparent animate-spin"
        style={{ borderTopColor: 'var(--accent)', borderRightColor: 'var(--accent)' }} />
      <div className="absolute inset-[3px] rounded-full border-2 border-transparent animate-spin"
        style={{ borderBottomColor: 'var(--accent)', animationDirection: 'reverse', animationDuration: '1.5s' }} />
    </div>
  );
}

export const ProductCardQuote = memo(function ProductCardQuote({ index, product, onRemove }: Props) {
  const [showResults, setShowResults] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<number | null>(null);

  const allVendors = Object.values(product.vendorResults);
  const readyVendors = allVendors.filter(v => !v.loading && !v.error && v.price != null);
  const anyLoading = allVendors.some(v => v.loading);
  const allDone = allVendors.length > 0 && !anyLoading;
  // Always show spinner for at least MIN_SPINNER_MS after entering quote tab
  useEffect(() => {
    if (!product.quotedAt) { setShowResults(true); return; }
    const elapsed = Date.now() - product.quotedAt;
    if (elapsed >= MIN_SPINNER_MS) { setShowResults(true); return; }
    // Always wait the full duration — even if data arrives early
    const timer = setTimeout(() => setShowResults(true), MIN_SPINNER_MS - elapsed);
    return () => clearTimeout(timer);
  }, [product.quotedAt]);

  useEffect(() => {
    if (showResults && readyVendors.length > 0 && selectedVendor === null) {
      setSelectedVendor(readyVendors[0].vendor_id);
    }
  }, [showResults, readyVendors.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="rounded-xl overflow-hidden transition-all duration-500"
      style={{
        backgroundColor: 'var(--card-elevated-bg, var(--card-bg))',
        border: '1px solid var(--panel-border)',
        opacity: !showResults ? 0.5 : 1,
        transition: 'opacity 0.4s ease',
      }}
    >
      {/* Product info — bigger, matches product tab size */}
      <div className="flex items-center gap-3 px-4 py-4 relative">
        {/* Full-card spinner — always show during 2s wait */}
        {!showResults && (
          <div className="absolute inset-0 flex items-center justify-center z-10">
            <SpinnerRing size={36} />
          </div>
        )}

        <div className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-sm font-bold"
          style={{ backgroundColor: 'var(--accent)', color: 'white' }}>
          {index}
        </div>
        <div className="w-12 h-12 rounded-xl shrink-0 overflow-hidden" style={{ border: '1px solid var(--panel-border)' }}>
          <img src="/images/sample_image.jpg" alt="" className="w-full h-full object-cover" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold leading-snug line-clamp-2" style={{ color: 'var(--text-primary)' }}>
            {product.part_description}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[12px]" style={{ color: 'var(--text-muted)' }}>{product.part_number}</span>
            {product.brand_name && (
              <span className="text-[11px] px-1.5 py-0.5 rounded font-medium"
                style={{ color: 'var(--accent)', backgroundColor: 'color-mix(in srgb, var(--accent) 12%, transparent)' }}>
                {product.brand_name}
              </span>
            )}
            <span className="text-[12px] font-medium" style={{ color: 'var(--text-secondary)' }}>
              SL: {product.quantity}
            </span>
          </div>
        </div>
        <button type="button" onClick={onRemove}
          className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center opacity-30 hover:opacity-100 z-20"
          style={{ color: 'var(--text-muted)' }}>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Vendor options — bigger buttons */}
      <div className="flex flex-wrap gap-2 px-4 pb-4 justify-end">
        {!showResults ? null : readyVendors.length === 0 && allDone ? (
          <div className="flex items-center gap-2 text-[12px] py-2" style={{ color: 'var(--text-muted)' }}>
            <PackageX className="w-4 h-4" /> Chưa có hàng
          </div>
        ) : (
          <>
            {readyVendors.map(v => {
              const lead = getLeadLabel(product.quantity, v);
              const active = selectedVendor === v.vendor_id;
              return (
                <button key={v.vendor_id} type="button"
                  onClick={() => setSelectedVendor(v.vendor_id)}
                  className="px-4 py-2.5 rounded-xl text-[13px] transition-all"
                  style={{
                    border: active ? '2px solid var(--accent)' : '1px solid var(--panel-border)',
                    backgroundColor: active ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'transparent',
                  }}>
                  <span className="font-bold" style={{ color: 'var(--accent)' }}>{formatPrice(v.price)}</span>
                  {' '}
                  <span className={lead.cls}>{lead.text}</span>
                </button>
              );
            })}
            {anyLoading && (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[12px]"
                style={{ border: '1px dashed var(--panel-border)', color: 'var(--text-muted)' }}>
                <SpinnerRing size={14} /> Đang kiểm...
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
});
