import { FileText, Package, Calendar, ChevronRight } from "lucide-react";

export interface QuoteRecord {
  id: string;
  createdAt: string;
  items: {
    part_id: string;
    part_description: string;
    part_number: string;
    UOM: string;
    price: number | null;
    qty: number;
    lineTotal: number | null;
  }[];
  grandTotal: number;
  pricedCount: number;
  unpricedCount: number;
}

function formatVND(amount: number | undefined): string {
  if (amount == null || isNaN(amount)) return "—";
  return amount.toLocaleString("vi-VN");
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

interface QuoteHistoryProps {
  records: QuoteRecord[];
  onView?: (record: QuoteRecord) => void;
  onBack?: () => void;
}

export function QuoteHistory({ records, onBack, onView }: QuoteHistoryProps) {
  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
          style={{
            background: "rgba(158,140,252,0.1)",
            border: "1px solid rgba(158,140,252,0.2)",
          }}
        >
          <FileText className="w-7 h-7" style={{ color: "#9e8cfc" }} />
        </div>
        <h2 className="text-lg font-bold mb-1.5" style={{ color: "var(--text-primary)" }}>
          Chưa có báo giá nào
        </h2>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          Các đơn báo giá đã gửi sẽ xuất hiện ở đây.
        </p>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 active:scale-[0.97]"
            style={{
              backgroundImage: "linear-gradient(135deg, #9e8cfc, #7c68ee)",
              boxShadow: "0 4px 20px -4px rgba(158,140,252,0.45)",
            }}
          >
            Quay lại sản phẩm
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center gap-3 px-5 py-4"
        style={{
          backgroundColor: "var(--col-header-bg)",
          borderBottom: "1px solid var(--panel-border)",
          backdropFilter: "blur(20px)",
        }}
      >
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: "rgba(158,140,252,0.18)",
            border: "1px solid rgba(158,140,252,0.28)",
            boxShadow: "0 0 20px -4px rgba(158,140,252,0.35)",
          }}
        >
          <FileText className="w-4 h-4" style={{ color: "#9e8cfc" }} />
        </div>
        <div>
          <div className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Lịch sử báo giá
          </div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
            {records.length} đơn đã gửi
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="space-y-3">
          {records.map((record) => (
            <button
              key={record.id}
              type="button"
              onClick={() => onView?.(record)}
              className="w-full rounded-2xl p-4 flex items-start gap-4 text-left transition-all duration-200 hover:scale-[1.01] active:scale-[0.99]"
              style={{
                background: "var(--card-bg)",
                border: "1px solid var(--card-border)",
                boxShadow: "var(--card-shadow)",
                backdropFilter: "blur(20px)",
              }}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: "rgba(158,140,252,0.12)",
                  border: "1px solid rgba(158,140,252,0.2)",
                }}
              >
                <FileText className="w-4 h-4" style={{ color: "#9e8cfc" }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold mb-0.5" style={{ color: "var(--accent)" }}>
                      #{record.id}
                    </p>
                    <p
                      className="text-sm font-semibold leading-tight line-clamp-1"
                      style={{ color: "var(--text-primary)" }}
                    >
                      Yêu cầu báo giá #{record.id.slice(-6).toUpperCase()}
                    </p>
                    <p className="text-xs mt-0.5 flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
                      <Calendar className="w-3 h-3" />
                      {formatDate(record.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className="text-sm font-bold"
                      style={{
                        background: "linear-gradient(135deg, #a394ff, #9e8cfc)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      }}
                    >
                      {record.pricedCount === 0
                        ? "Liên hệ"
                        : `${formatVND(record.grandTotal)}₫`}
                    </span>
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded-md"
                      style={{
                        background: "rgba(94,234,212,0.1)",
                        color: "#5eead4",
                      }}
                    >
                      <Package className="w-2.5 h-2.5 inline-block mr-0.5" />
                      {record.items.length} SP
                    </span>
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 shrink-0 mt-1" style={{ color: "var(--text-muted)" }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function getQuoteHistory(): QuoteRecord[] {
  try {
    return JSON.parse(localStorage.getItem("mecsu_quote_history") ?? "[]");
  } catch {
    return [];
  }
}

export function saveQuoteRecord(record: QuoteRecord): void {
  const existing = getQuoteHistory();
  existing.unshift(record);
  localStorage.setItem("mecsu_quote_history", JSON.stringify(existing));
}
