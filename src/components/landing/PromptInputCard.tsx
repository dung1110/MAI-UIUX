import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Paperclip, ArrowUp, Hash, X, FileText, Image as ImageIcon } from 'lucide-react';

const VERSION = 'M.AI Core v3.0';
const ALLOWED_EXTS = ['xlsx', 'pdf', 'png', 'jpg', 'jpeg'];

export interface PromptInputCardRef {
  setValue: (value: string) => void;
}

interface PromptInputCardProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  onFileUpload?: (files: File[]) => void;
}

export const PromptInputCard = forwardRef<PromptInputCardRef, PromptInputCardProps>(
  function PromptInputCard({ value, onChange, onSubmit, onFileUpload }, ref) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);

  useImperativeHandle(ref, () => ({
    setValue: (v: string) => { onChange(v); textareaRef.current?.focus(); },
  }), [onChange]);

  const addFiles = (files: File[]) => {
    const valid = files.filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
      return ALLOWED_EXTS.includes(ext) || f.type.startsWith('image/');
    });
    if (valid.length > 0) setPendingFiles(prev => [...prev, ...valid]);
  };

  const handleSubmit = () => {
    if (pendingFiles.length > 0 && onFileUpload) {
      onFileUpload(pendingFiles);
      setPendingFiles([]);
    }
    if (!value.trim() && pendingFiles.length === 0) return;
    onSubmit?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length > 0) { e.preventDefault(); addFiles(files); }
  };

  const canSend = value.trim() || pendingFiles.length > 0;

  return (
    <div
      className="mx-auto max-w-3xl rounded-[2rem] border bg-[#0e1829] p-4"
      style={{
        borderColor: 'rgba(59,130,246,0.18)',
        boxShadow: '0 0 40px -10px rgba(59,130,246,0.15), 0 8px 32px -8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
      onDragOver={e => e.preventDefault()}
      onDrop={e => { e.preventDefault(); if (e.dataTransfer?.files) addFiles(Array.from(e.dataTransfer.files)); }}
    >
      {/* Pending files */}
      {pendingFiles.length > 0 && (
        <div className="flex gap-1.5 flex-wrap mb-2">
          {pendingFiles.map((f, i) => (
            <div key={`${f.name}-${i}`}
              className="flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-lg text-[11px] font-medium"
              style={{ backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', color: '#94a3b8' }}>
              {f.type.startsWith('image/') ? <ImageIcon className="w-3 h-3" /> : <FileText className="w-3 h-3" />}
              <span className="max-w-[100px] truncate">{f.name}</span>
              <button type="button" onClick={() => setPendingFiles(prev => prev.filter((_, j) => j !== i))}
                className="w-4 h-4 rounded flex items-center justify-center hover:bg-white/10">
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        placeholder="Nhập yêu cầu của bạn..."
        rows={2}
        className="h-[72px] w-full resize-none overflow-hidden border-0 bg-transparent text-base text-slate-100 placeholder-slate-500 outline-none md:text-lg"
        style={{ lineHeight: '1.6' }}
      />

      <div className="border-t border-white/[0.06]" />

      <div className="flex items-center justify-between gap-3 pt-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => fileInputRef.current?.click()}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition-all hover:bg-white/[0.06] hover:text-slate-300"
            title="Đính kèm tệp">
            <Paperclip size={17} strokeWidth={1.8} />
          </button>
          <input ref={fileInputRef} type="file" accept={ALLOWED_EXTS.map(e => `.${e}`).join(',')}
            multiple className="hidden"
            onChange={e => { if (e.target.files?.length) { addFiles(Array.from(e.target.files)); e.target.value = ''; } }} />
          <div className="h-4 w-px bg-white/[0.08]" />
          <div className="flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.04] px-2.5 py-1 text-xs font-medium text-slate-400">
            <Hash size={11} strokeWidth={2} className="text-blue-400" />
            {VERSION}
          </div>
        </div>
        <button type="button" onClick={handleSubmit} disabled={!canSend}
          className="flex h-9 w-9 items-center justify-center rounded-full text-white transition-all disabled:cursor-not-allowed disabled:opacity-30"
          style={{ background: canSend ? 'linear-gradient(135deg, #3b82f6, #2563eb)' : undefined }}
          title="Gửi">
          <ArrowUp size={18} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
});
