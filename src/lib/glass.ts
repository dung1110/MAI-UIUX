/**
 * Glassmorphism utilities — theme-aware via CSS variables on [data-theme].
 * Deep navy + blue accent palette matching the landing page.
 */
export const glassPanel = [
  'transition-all duration-200',
].join(' ');

export const glassButton = [
  'border text-sm font-medium transition-all duration-200',
].join(' ');

export const glassChatInput = [
  'border transition-all duration-200',
].join(' ');

export const glassChatInputFocus = [
  'shadow-[0_0_32px_-8px_var(--shadow-color),inset_0_1px_0_0_var(--inset-border)]',
].join(' ');

export const glassIconButton = [
  'rounded-lg transition-all duration-200',
].join(' ');

/** Primary gradient button — blue, always white text */
export const gradientPrimary = [
  'bg-gradient-to-b from-[var(--gradient-from)] to-[var(--gradient-to)]',
  'border border-[var(--panel-border)]',
  'text-white',
  'shadow-[0_4px_24px_-4px_var(--shadow-color)]',
  'transition-all duration-200',
].join(' ');
