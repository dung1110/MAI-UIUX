import { useEffect, useState } from 'react';
import { Monitor, Moon, Palette, Sun } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useTheme, type AppearancePreferences } from '../../lib/theme-context';

interface AppearanceModalProps {
  open: boolean;
  onClose: () => void;
  onSave?: (prefs: AppearancePreferences) => void;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function ThemePreview({ variant }: { variant: 'system' | 'light' | 'dark' }) {
  if (variant === 'system') {
    return (
      <div className="relative flex h-full w-full overflow-hidden rounded-[10px] bg-[#0b1223]">
        <div
          className="flex h-full w-[24%] shrink-0 flex-col items-center gap-1 border-r border-blue-500/10 py-1.5"
          style={{ background: 'rgba(8, 14, 30, 0.96)' }}
        >
          <div
            className="size-2 rounded-md shadow-[0_0_8px_rgba(59,130,246,0.55)]"
            style={{ background: '#3b82f6' }}
          />
          <div className="size-2 rounded-md bg-white/[0.12]" />
          <div className="size-2 rounded-md bg-white/[0.12]" />
          <div className="mt-auto h-2 w-3 rounded-sm bg-gradient-to-r from-[#3b82f6] to-[#2563eb]" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1 p-1">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-3 flex-1 rounded-md border border-blue-500/10"
                style={{ background: 'rgba(11, 18, 35, 0.88)' }}
              />
            ))}
          </div>
          <div
            className="relative min-h-[18px] flex-1 overflow-hidden rounded-lg border border-blue-500/10"
            style={{
              background:
                'linear-gradient(145deg, rgba(59,130,246,0.25) 0%, rgba(37,99,235,0.12) 55%, rgba(11,18,35,0.5) 100%)',
            }}
          >
            <div className="absolute bottom-1 right-1 h-1.5 w-6 rounded-sm bg-white/30" />
            <svg
              className="absolute bottom-1 left-1 h-2 w-[45%] text-[#60a5fa]/80"
              viewBox="0 0 40 12"
              fill="none"
              preserveAspectRatio="none"
            >
              <path
                d="M0 10 L8 6 L16 8 L24 3 L32 5 L40 2"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="flex gap-0.5">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-2 flex-1 rounded border border-blue-500/[0.08]"
                style={{ background: 'rgba(11, 18, 35, 0.78)' }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (variant === 'light') {
    return (
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[10px]">
        <div className="h-[26%] bg-[#f5f5f7]" />
        <div className="flex-1 bg-white" />
      </div>
    );
  }
  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-[10px]">
      <div className="h-[26%] bg-[#0e1829]" />
      <div className="flex-1 bg-[#0b1223]" />
    </div>
  );
}

function ThemeOption({
  selected,
  onSelect,
  variant,
  icon: Icon,
  label,
}: {
  selected: boolean;
  onSelect: () => void;
  variant: 'system' | 'light' | 'dark';
  icon: typeof Monitor;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'group relative flex w-full flex-col items-stretch gap-2 text-left',
        'rounded-2xl p-[3px] transition-all duration-300',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1223]',
        selected
          ? 'bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 shadow-[0_8px_32px_-6px_rgba(59,130,246,0.45)]'
          : 'bg-white/[0.07] hover:bg-white/[0.10]',
      )}
    >
      <div className="relative overflow-hidden rounded-[11px] bg-[#0d0f14]/[0.65] backdrop-blur-xl">
        <div className="aspect-[4/3] overflow-hidden">
          <ThemePreview variant={variant} />
        </div>
        {selected && (
          <div className="absolute right-2 top-2 flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-600 shadow-[0_2px_8px_rgba(59,130,246,0.5)]">
            <svg className="size-2.5 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
              <polyline points="2,6 5,9 10,3" />
            </svg>
          </div>
        )}
      </div>

      <div className="flex items-center justify-center gap-1.5 pb-2">
        <Icon
          className={cn(
            'size-3.5 shrink-0 transition-colors duration-200',
            selected ? 'text-white' : 'text-[#4b5168]',
          )}
          strokeWidth={2}
        />
        <span
          className={cn(
            'text-xs font-medium transition-colors duration-200',
            selected ? 'text-white' : 'text-[#4b5168]',
          )}
        >
          {label}
        </span>
      </div>
    </button>
  );
}

function RowToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-white/[0.03] px-4 py-3 backdrop-blur-sm transition-colors duration-200 hover:bg-white/[0.05]">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-[#d4d8ec]">{title}</div>
        <div className="mt-0.5 text-xs text-[#4b5168]">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-7 w-12 shrink-0 rounded-full transition-all duration-300',
          checked
            ? 'bg-gradient-to-r from-blue-500 to-blue-600 shadow-[0_0_16px_-2px_rgba(59,130,246,0.5)]'
            : 'bg-[#1e2030]',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-6 rounded-full shadow-[0_2px_6px_rgba(0,0,0,0.35)] transition-all duration-300',
            checked
              ? 'left-[1.4rem] bg-white shadow-[0_2px_8px_rgba(0,0,0,0.3)]'
              : 'left-0.5 bg-[#3f4257]',
          )}
        />
      </button>
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export function AppearanceModal({ open, onClose, onSave }: AppearanceModalProps) {
  const { theme } = useTheme();

  const [interfaceTheme, setInterfaceTheme] = useState<'system' | 'light' | 'dark'>(theme.interfaceTheme);
  const [backgroundOn, setBackgroundOn] = useState(theme.backgroundCustomization);
  const [chatColorOn, setChatColorOn] = useState(theme.chatColorCustomization);

  // Sync from context when modal opens
  useEffect(() => {
    if (open) {
      setInterfaceTheme(theme.interfaceTheme);
      setBackgroundOn(theme.backgroundCustomization);
      setChatColorOn(theme.chatColorCustomization);
    }
  }, [open, theme]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSave = () => {
    onSave?.({
      interfaceTheme,
      backgroundCustomization: backgroundOn,
      chatColorCustomization: chatColorOn,
    });
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/60 backdrop-blur-[3px]"
        aria-label="Close"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="appearance-title"
        onClick={(e) => e.stopPropagation()}
        className="relative z-[1] w-full max-w-[28rem] overflow-hidden rounded-2xl"
        style={{
          background: 'rgba(11,18,35,0.94)',
          backdropFilter: 'blur(40px)',
          border: '1px solid rgba(59,130,246,0.12)',
          boxShadow: '0 32px 80px -12px rgba(0,0,0,0.65), 0 0 0 1px rgba(59,130,246,0.06) inset',
        }}
      >
        {/* Top gradient accent line */}
        <div
          className="h-px w-full"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(59,130,246,0.7) 30%, rgba(96,165,250,0.7) 70%, transparent)',
          }}
        />

        <div className="p-6 sm:p-8">
          {/* Header */}
          <div className="mb-7 flex items-center gap-3">
            <div
              className="flex size-10 items-center justify-center rounded-xl"
              style={{
                background: 'rgba(59,130,246,0.12)',
                border: '1px solid rgba(59,130,246,0.2)',
                boxShadow: '0 0 20px -4px rgba(59,130,246,0.3)',
              }}
            >
              <Palette className="size-5 text-[#3b82f6]" strokeWidth={1.75} />
            </div>
            <h2 id="appearance-title" className="text-xl font-bold tracking-tight text-[#d4d8ec]">
              Appearance
            </h2>
          </div>

          {/* Theme section */}
          <section className="mb-7">
            <div className="mb-4">
              <h3 className="text-sm font-semibold text-[#d4d8ec]">Interface Theme</h3>
              <p className="mt-1 text-xs text-[#4b5168]">
                System: deep glass + lavender accent (Stakent-style). Light / Dark: classic palettes.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <ThemeOption
                variant="system"
                selected={interfaceTheme === 'system'}
                onSelect={() => setInterfaceTheme('system')}
                icon={Monitor}
                label="System"
              />
              <ThemeOption
                variant="light"
                selected={interfaceTheme === 'light'}
                onSelect={() => setInterfaceTheme('light')}
                icon={Sun}
                label="Light"
              />
              <ThemeOption
                variant="dark"
                selected={interfaceTheme === 'dark'}
                onSelect={() => setInterfaceTheme('dark')}
                icon={Moon}
                label="Dark"
              />
            </div>
          </section>

          {/* Toggles section */}
          <section
            className="mb-8 space-y-2"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div className="pt-5">
              <h3 className="mb-3 text-sm font-semibold text-[#d4d8ec]">Customization</h3>
              <div className="space-y-2">
                <RowToggle
                  title="Background"
                  description="Enable background customization"
                  checked={backgroundOn}
                  onChange={setBackgroundOn}
                />
                <RowToggle
                  title="Chat Color"
                  description="Enable custom chat bubble colors"
                  checked={chatColorOn}
                  onChange={setChatColorOn}
                />
              </div>
            </div>
          </section>

          {/* Footer */}
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className={cn(
                'rounded-xl border px-5 py-2.5 text-sm font-medium',
                'border-white/[0.09] bg-white/[0.04] text-[#8a8fad]',
                'backdrop-blur-md transition-all duration-200',
                'hover:border-white/[0.16] hover:bg-white/[0.08] hover:text-[#d4d8ec]',
              )}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className={cn(
                'rounded-xl px-5 py-2.5 text-sm font-semibold text-white',
                'transition-all duration-200',
                'bg-gradient-to-r from-blue-500 to-blue-600',
                'shadow-[0_4px_20px_-4px_rgba(59,130,246,0.45)]',
                'hover:from-blue-400 hover:to-blue-500',
                'hover:shadow-[0_6px_28px_-4px_rgba(59,130,246,0.6)]',
                'active:scale-[0.97]',
              )}
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
