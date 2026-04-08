import { useLayoutEffect, useRef, useState, useCallback } from 'react';
import { ArrowUp, Paperclip, X, FileText, Image as ImageIcon } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ContextChip } from './ContextChip';
import type { ProductPanelItem } from '../../types/product';

const TEXTAREA_MAX_PX = 192;
const TEXTAREA_MIN_PX = 24;
const ALLOWED_EXTS = ['xlsx', 'pdf', 'png', 'jpg', 'jpeg'];

interface ComposerProps {
  onSubmit: (text: string) => void;
  disabled?: boolean;
  selectedProducts?: ProductPanelItem[];
  onDeselectProduct?: (pn: string) => void;
  onFileUpload?: (files: FileList) => void;
  placeholder?: string;
}

export function Composer({
  onSubmit, disabled, selectedProducts = [], onDeselectProduct, onFileUpload,
  placeholder = 'Nhập yêu cầu của bạn...',
}: ComposerProps) {
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(el.scrollHeight, TEXTAREA_MIN_PX), TEXTAREA_MAX_PX)}px`;
  }, [value]);

  const addFiles = useCallback((files: File[]) => {
    const valid = files.filter(f => {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
      return ALLOWED_EXTS.includes(ext) || f.type.startsWith('image/');
    });
    if (valid.length > 0) setPendingFiles(prev => [...prev, ...valid]);
  }, []);

  const handleSubmit = () => {
    if (disabled) return;
    const hasFiles = pendingFiles.length > 0;
    const hasText = value.trim().length > 0;
    if (!hasFiles && !hasText) return;

    // Upload files first
    if (hasFiles && onFileUpload) {
      const dt = new DataTransfer();
      pendingFiles.forEach(f => dt.items.add(f));
      onFileUpload(dt.files);
      setPendingFiles([]);
    }

    // Then send text if any
    if (hasText) {
      onSubmit(value.trim());
      setValue('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const files: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length > 0) { e.preventDefault(); addFiles(files); }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragging(false);
    if (e.dataTransfer?.files) addFiles(Array.from(e.dataTransfer.files));
  };

  const canSend = (value.trim() || pendingFiles.length > 0) && !disabled;

  const fileIcon = (f: File) =>
    f.type.startsWith('image/') ? <ImageIcon className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />;

  return (
    <div className="px-4 pb-4 pt-2">
      {selectedProducts.length > 0 && onDeselectProduct && (
        <div className="mb-2">
          <ContextChip products={selectedProducts} onDeselect={onDeselectProduct} />
        </div>
      )}

      <div
        data-composer
        className={cn('relative flex flex-col rounded-2xl overflow-hidden border transition-all duration-200')}
        style={{
          backgroundColor: 'var(--composer-bg)',
          boxShadow: focused
            ? '0 0 28px -8px var(--shadow-color), inset 0 1px 0 0 var(--inset-border)'
            : 'inset 0 1px 0 0 var(--inset-border)',
          borderColor: dragging ? 'var(--accent)' : focused ? 'var(--btn-hover-border)' : 'var(--panel-border)',
          opacity: disabled ? 0.7 : 1,
        }}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {/* Drag overlay */}
        {dragging && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'color-mix(in srgb, var(--accent) 10%, transparent)', border: '2px dashed var(--accent)' }}>
            <span className="text-sm font-medium" style={{ color: 'var(--accent)' }}>Thả file vào đây</span>
          </div>
        )}

        {/* Pending files preview */}
        {pendingFiles.length > 0 && (
          <div className="flex gap-1.5 flex-wrap px-3 pt-2.5">
            {pendingFiles.map((f, i) => (
              <div key={`${f.name}-${i}`}
                className="flex items-center gap-1.5 pl-2 pr-1 py-1 rounded-lg text-[11px] font-medium"
                style={{ backgroundColor: 'var(--btn-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-secondary)' }}>
                {fileIcon(f)}
                <span className="max-w-[120px] truncate">{f.name}</span>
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
          onChange={e => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onPaste={handlePaste}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          className="w-full bg-transparent resize-none outline-none overflow-y-auto leading-relaxed px-4 pt-3 pb-2"
          style={{ minHeight: TEXTAREA_MIN_PX, maxHeight: TEXTAREA_MAX_PX, color: 'var(--text-primary)' }}
        />

        <div className="flex items-center justify-between gap-2 px-3 pb-3">
          <button type="button" onClick={() => fileInputRef.current?.click()}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all hover:bg-white/5"
            style={{ color: 'var(--text-muted)' }} title="Đính kèm file">
            <Paperclip className="h-4 w-4" strokeWidth={2} />
          </button>
          <input ref={fileInputRef} type="file" accept={ALLOWED_EXTS.map(e => `.${e}`).join(',')}
            multiple className="hidden"
            onChange={e => { if (e.target.files?.length) { addFiles(Array.from(e.target.files)); e.target.value = ''; } }} />
          <button type="button" onClick={handleSubmit} disabled={!canSend}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all active:scale-[0.97]"
            style={canSend
              ? { backgroundImage: 'linear-gradient(135deg, var(--gradient-btn-from), var(--gradient-btn-to))', border: '1px solid var(--panel-border)', color: 'white', boxShadow: '0 4px 20px -4px var(--shadow-color)' }
              : { backgroundColor: 'var(--btn-bg)', border: '1px solid var(--panel-border)', color: 'var(--text-muted)', cursor: 'not-allowed' }}>
            <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>
      <p className="text-center text-xs mt-2.5 px-2" style={{ color: 'var(--text-muted)' }}>
        MAI Assistant có thể mắc lỗi. Hãy kiểm tra lại thông tin quan trọng.
      </p>
    </div>
  );
}
