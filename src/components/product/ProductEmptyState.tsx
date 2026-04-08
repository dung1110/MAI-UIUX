import { Search } from 'lucide-react';

interface Props {
  isSearching?: boolean;
}

export function ProductEmptyState({ isSearching }: Props) {
  if (isSearching) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center px-6">
        <div className="relative w-16 h-16 mb-4">
          <div
            className="absolute inset-0 rounded-full border-2 border-transparent animate-spin"
            style={{ borderTopColor: 'var(--accent)', borderRightColor: 'var(--accent)' }}
          />
          <div
            className="absolute inset-1 rounded-full border-2 border-transparent animate-spin"
            style={{ borderBottomColor: 'var(--accent)', animationDirection: 'reverse', animationDuration: '1.5s' }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <Search className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          </div>
        </div>
        <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
          Đang tìm kiếm...
        </p>
        <p className="text-xs max-w-[220px]" style={{ color: 'var(--text-muted)' }}>
          Đang quét cơ sở dữ liệu sản phẩm
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6">
      <div
        className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4"
        style={{ background: 'var(--btn-bg)', border: '1px solid var(--panel-border)' }}
      >
        <Search className="w-6 h-6" style={{ color: 'var(--text-muted)' }} />
      </div>
      <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
        Chưa có sản phẩm
      </p>
      <p className="text-xs max-w-[200px]" style={{ color: 'var(--text-muted)' }}>
        Tìm kiếm hoặc chat để thêm sản phẩm vào danh sách
      </p>
    </div>
  );
}
