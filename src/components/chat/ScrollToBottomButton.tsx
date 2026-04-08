import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ScrollToBottomButtonProps {
  isNearBottom: boolean;
  onClick: () => void;
}

export function ScrollToBottomButton({ isNearBottom, onClick }: ScrollToBottomButtonProps) {
  if (isNearBottom) return null;

  return (
    <button
      onClick={onClick}
      className={cn(
        'fixed bottom-24 right-auto ml-4 z-10',
        'flex items-center justify-center w-9 h-9 rounded-xl',
        'backdrop-blur-xl border',
        'transition-all duration-200',
      )}
      style={{
        backgroundColor: 'var(--btn-bg)',
        borderColor: 'var(--btn-border)',
        color: 'var(--btn-text)',
        boxShadow: '0 4px 20px -4px var(--shadow-color)',
      }}
      aria-label="Scroll to bottom"
    >
      <ChevronDown className="w-4 h-4" />
    </button>
  );
}
