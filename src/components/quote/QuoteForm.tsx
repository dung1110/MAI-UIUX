import { useState } from "react";
import { ArrowLeft, Check, FileText, Loader2, Send, Trash2 } from "lucide-react";
import type { Item } from "../../types/product";
import { saveQuoteRecord, type QuoteRecord } from "./QuoteHistory";

function formatVND(amount: number | undefined): string {
  if (amount == null || isNaN(amount)) return "—";
  return amount.toLocaleString("vi-VN");
}

interface QuoteFormProps {
  items: Item[];
  quantities: Record<string, string>;
  onRemove: (partId: string) => void;
  onQtyChange: (partId: string, val: string) => void;
  onSubmit: (record: QuoteRecord) => void;
  onBack: () => void;
  submitting?: boolean;
  submitted?: boolean;
}

export function QuoteForm({
  items,
  quantities,
  onRemove,
  onQtyChange,
  onSubmit,
  onBack,
  submitting: externalSubmitting,
  submitted: externalSubmitted,
}: QuoteFormProps) {
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const [internalSubmitted, setInternalSubmitted] = useState(false);

  const submitting = externalSubmitting ?? internalSubmitting;
  const submitted = externalSubmitted ?? internalSubmitted;

  const grandTotal = items.reduce((sum, item) => {
    if (item.price == null) return sum;
    const qty = parseInt(quantities[item.part_id] ?? "1", 10);
    return sum + item.price * (isNaN(qty) || qty < 1 ? 1 : qty);
  }, 0);

  const pricedCount = items.filter((i) => i.price != null).length;
  const unpricedCount = items.length - pricedCount;

  const handleSubmit = async () => {
    if (items.length === 0) return;
    setInternalSubmitting(true);
    await new Promise((r) => setTimeout(r, 1800));
    setInternalSubmitting(false);
    setInternalSubmitted(true);

    const record: QuoteRecord = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      items: items.map((item) => {
        const qty = parseInt(quantities[item.part_id] ?? "1", 10);
        const safeQty = isNaN(qty) || qty < 1 ? 1 : qty;
        const hasPrice = item.price != null;
        return {
          part_id: item.part_id,
          part_description: item.part_description,
          part_number: item.part_number,
          UOM: item.UOM,
          price: item.price ?? null,
          qty: safeQty,
          lineTotal: hasPrice ? item.price! * safeQty : null,
        };
      }),
      grandTotal,
      pricedCount,
      unpricedCount,
    };
    saveQuoteRecord(record);
    onSubmit(record);
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
          style={{
            background: "linear-gradient(135deg, #5eead4, #2dd4bf)",
            boxShadow: "0 8px 40px -8px rgba(94,234,212,0.45)",
          }}
        >
          <Check className="w-10 h-10 text-[#0b0a13]" strokeWidth={2.5} />
        </div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: "var(--text-primary)" }}>
          Quote Submitted!
        </h2>
        <p className="text-sm mb-2" style={{ color: "var(--text-secondary)" }}>
          We received your request for {items.length} item{items.length > 1 ? "s" : ""}.
        </p>
        <p className="text-xs mb-8" style={{ color: "var(--text-muted)" }}>
          Our team will contact you within 24 hours.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-all duration-200 active:scale-[0.97]"
          style={{
            backgroundImage: "linear-gradient(135deg, var(--gradient-from), var(--gradient-to))",
            boxShadow: "0 4px 20px -4px var(--shadow-color)",
          }}
        >
          Back to Products
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div
        className="flex items-center gap-4 px-6 py-5"
        style={{
          backgroundColor: "var(--col-header-bg)",
          borderBottom: "1px solid var(--panel-border)",
          backdropFilter: "blur(20px)",
        }}
      >
        <button
          type="button"
          onClick={onBack}
          className="flex items-center justify-center size-9 rounded-xl transition-all duration-200 active:scale-[0.95]"
          style={{
            background: "var(--btn-bg)",
            border: "1px solid var(--btn-border)",
            color: "var(--btn-text)",
            backdropFilter: "blur(12px)",
          }}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              background: "rgba(124,104,238,0.18)",
              border: "1px solid rgba(124,104,238,0.28)",
              boxShadow: "0 0 20px -4px rgba(124,104,238,0.35)",
            }}
          >
            <FileText className="w-4 h-4" style={{ color: "#9e8cfc" }} />
          </div>
          <div>
            <div className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
              Request Quote
            </div>
            <div className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
              {items.length} item{items.length > 1 ? "s" : ""} selected
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-5">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              No items selected.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="mt-3 text-xs font-medium"
              style={{ color: "var(--accent)" }}
            >
              Go back to products
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const qty = parseInt(quantities[item.part_id] ?? "1", 10);
              const safeQty = isNaN(qty) || qty < 1 ? 1 : qty;
              const hasPrice = item.price != null;
              const lineTotal = hasPrice ? item.price! * safeQty : null;
              return (
                <div
                  key={item.part_id}
                  className="rounded-2xl p-4 flex items-start gap-4 transition-all duration-200"
                  style={{
                    background: "var(--card-bg)",
                    border: "1px solid var(--card-border)",
                    boxShadow: "var(--card-shadow)",
                    backdropFilter: "blur(20px)",
                  }}
                >
                  <img
                    src={`https://picsum.photos/seed/${item.part_id}/120/120`}
                    alt={item.part_description}
                    className="w-20 h-20 rounded-xl object-contain shrink-0"
                    style={{ background: "rgba(255,255,255,0.04)" }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold mb-0.5" style={{ color: "var(--accent)" }}>
                          {item.part_id}
                        </p>
                        <p
                          className="text-sm font-semibold leading-tight line-clamp-1"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {item.part_description}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                          {item.part_number} · {item.UOM}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRemove(item.part_id)}
                          className="flex items-center justify-center size-7 rounded-lg transition-all duration-150 hover:bg-red-500/10 active:scale-[0.95]"
                          style={{ color: "var(--text-muted)" }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <span
                          className="text-sm font-bold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {lineTotal != null ? `${formatVND(lineTotal)}₫` : "Giá liên hệ"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-3">
                      <label className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        Qty:
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={quantities[item.part_id] ?? "1"}
                        onChange={(e) => onQtyChange(item.part_id, e.target.value)}
                        className="w-20 rounded-lg px-3 py-1.5 text-xs font-medium text-center outline-none transition-all duration-200"
                        style={{
                          background: "rgba(255,255,255,0.04)",
                          border: "1px solid var(--btn-border)",
                          color: "var(--text-primary)",
                        }}
                      />
                      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {item.UOM}
                      </span>
                      <span className="text-xs ml-auto" style={{ color: "var(--text-muted)" }}>
                        {item.price != null
                          ? `${formatVND(item.price)}₫ / ${item.UOM}`
                          : "Giá liên hệ"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      {items.length > 0 && (
        <div
          className="px-6 py-4 space-y-3"
          style={{
            backgroundColor: "var(--col-header-bg)",
            borderTop: "1px solid var(--panel-border)",
            backdropFilter: "blur(20px)",
          }}
        >
          <div
            className="flex items-center justify-between rounded-xl px-4 py-3"
            style={{
              background: "rgba(158,140,252,0.08)",
              border: "1px solid rgba(158,140,252,0.22)",
            }}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: "var(--text-secondary)" }}>
                Total
              </span>
              <span
                className="text-xs px-2 py-0.5 rounded-md"
                style={{ background: "rgba(158,140,252,0.14)", color: "#9e8cfc" }}
              >
                {items.length} item{items.length > 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex flex-col items-end gap-0.5">
              <span
                className="text-lg font-bold"
                style={{
                  background: "linear-gradient(135deg, #a394ff, #9e8cfc)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                {pricedCount === 0
                  ? "Giá liên hệ"
                  : `${formatVND(grandTotal)}₫`}
              </span>
              {unpricedCount > 0 && pricedCount > 0 && (
                <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                  chưa gồm {unpricedCount} mặt hàng liên hệ
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white transition-all duration-200 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              backgroundImage: "linear-gradient(135deg, #9e8cfc, #7c68ee)",
              boxShadow: "0 4px 28px -4px rgba(158,140,252,0.45)",
            }}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Submit Quote Request
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
