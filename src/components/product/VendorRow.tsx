import type { VendorResult } from '../../types/vendor';

interface VendorRowProps {
  vendor: VendorResult;
}

function formatPrice(price?: number): string {
  if (price == null) return '—';
  return price.toLocaleString('vi-VN') + ' ₫';
}

export function VendorRow({ vendor }: VendorRowProps) {
  return (
    <div
      className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs"
      style={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--panel-border)' }}
    >
      <span className="font-medium min-w-[70px] truncate" style={{ color: 'var(--text-primary)' }}>
        {vendor.vendor_name}
      </span>

      {vendor.loading ? (
        <span className="flex-1 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <span className="inline-block w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
          Đang kiểm tra...
        </span>
      ) : vendor.error ? (
        <span className="flex-1 truncate text-red-400">{vendor.error}</span>
      ) : (
        <div className="flex-1 flex items-center gap-3">
          {vendor.price != null && (
            <span className="font-semibold" style={{ color: 'var(--accent)' }}>
              {formatPrice(vendor.price)}
            </span>
          )}
          {vendor.stock != null && (
            <span style={{ color: 'var(--text-secondary)' }}>
              Kho: {vendor.stock}
            </span>
          )}
          {vendor.days_to_ship != null && (
            <span style={{ color: 'var(--text-muted)' }}>
              {vendor.days_to_ship}d
            </span>
          )}
          {vendor.url && (
            <a
              href={vendor.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-auto text-blue-400 hover:text-blue-300 underline"
            >
              Link
            </a>
          )}
        </div>
      )}
    </div>
  );
}
