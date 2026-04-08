const SUGGESTIONS = [
  'Bulong inox 304 din933 M10x30',
  'Vòng Bi SKF 6002',
  'Phe Gài Trục Thép 65Mn DIN471 D36x1.75',
  'Con Đội 2 Tấn SATA 97801A',
  'Cuộn Dây Điện Tự Rút 3 Lõi 3x1.5mm2x10m Sata 98025',
  'Bút Thử Điện Kiểm Tra Bình Ắc Quy Sata 62504',
];

interface SuggestionBarProps {
  onSelect?: (text: string) => void;
}

export function SuggestionBar({ onSelect }: SuggestionBarProps) {
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <span className="text-sm font-medium text-slate-500/70">Thử ngay:</span>
      <div className="flex flex-wrap justify-center gap-2">
        {SUGGESTIONS.map((text, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSelect?.(text)}
            className="rounded-full border border-white/[0.06] bg-white/[0.02] px-4 py-2 text-sm text-slate-500 transition-colors duration-200 hover:border-blue-500/30 hover:bg-blue-500/10 hover:text-blue-300"
            style={{ lineHeight: '1.4' }}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
