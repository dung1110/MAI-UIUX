import { PromptInputCard, type PromptInputCardRef } from './PromptInputCard';
import { SuggestionBar } from './SuggestionBar';
import { Zap } from 'lucide-react';
import { useRef } from 'react';

interface HeroSectionProps {
  suggestionValue?: string;
  onSuggestionChange?: (value: string) => void;
  onSubmit?: () => void;
  onFileUpload?: (files: File[]) => void;
  inputCardRef?: React.RefObject<HTMLDivElement | null>;
}

export function HeroSection({
  suggestionValue,
  onSuggestionChange,
  onSubmit,
  onFileUpload,
  inputCardRef,
}: HeroSectionProps) {
  const promptCardRef = useRef<PromptInputCardRef>(null);

  const handleSuggestion = (text: string) => {
    promptCardRef.current?.setValue(text);
  };

  return (
    <section className="relative z-10 mx-auto max-w-4xl px-5 text-center">
      {/* Announcement badge */}
      <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-1.5 text-sm text-blue-300">
        <Zap size={13} className="text-blue-400" strokeWidth={2.5} />
        <span className="font-medium">Giải pháp AI tối ưu cho ngành MRO</span>
        <span className="text-blue-400 opacity-70">Tìm hiểu thêm →</span>
      </div>

      {/* Headline */}
      <h1 className="mb-6 text-5xl font-bold leading-[1.1] tracking-tight md:text-6xl lg:text-7xl">
        <span className="text-white">Tìm Sản Phẩm Nhanh</span>
        <br />
        <span
          style={{
            background: 'linear-gradient(135deg, #93c5fd 0%, #3b82f6 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Chọn Nhà Cung Cấp Tốt
        </span>
      </h1>

      {/* Description — subtler to let input card be the focal point */}
      <p className="mx-auto mb-12 max-w-2xl text-lg text-slate-400 md:text-xl leading-relaxed">
        Tải lên danh sách Excel, ảnh tem mác hoặc gõ yêu cầu.
        AI của chúng tôi sẽ số hóa, quét tồn kho và báo giá từ 500+ nhà cung cấp ngay lập tức.
      </p>

      {/* Prompt card — hero focal point with ambient glow */}
      <div className="relative" ref={inputCardRef as React.RefObject<HTMLDivElement>}>
        {/* Ambient glow behind the card */}
        <div
          aria-hidden="true"
          className="absolute -inset-6 -z-10 rounded-[3rem]"
          style={{
            background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(59,130,246,0.12) 0%, transparent 70%)',
            filter: 'blur(20px)',
          }}
        />
        <PromptInputCard
          ref={promptCardRef}
          value={suggestionValue ?? ''}
          onChange={(v) => onSuggestionChange?.(v)}
          onSubmit={onSubmit}
          onFileUpload={onFileUpload}
        />
      </div>

      {/* Suggestions */}
      <SuggestionBar onSelect={handleSuggestion} />
    </section>
  );
}
