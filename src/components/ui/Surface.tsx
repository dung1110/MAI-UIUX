import { cn } from '../../lib/utils';

interface SurfaceProps {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'aside';
}

export function Surface({ children, className, as: Tag = 'div' }: SurfaceProps) {
  return (
    <Tag
      className={cn(
        'rounded-2xl bg-[var(--panel-bg)] border border-[var(--panel-border)]',
        className,
      )}
    >
      {children}
    </Tag>
  );
}
