import { cn } from "../../lib/utils";

interface CardShellProps {
  children: React.ReactNode;
  className?: string;
  elevated?: boolean;
}

export function CardShell({ children, className, elevated }: CardShellProps) {
  return (
    <div
      className={cn(
        "flex flex-col rounded-2xl overflow-hidden",
        elevated ? "card-shell--elevated" : "transition-all duration-200 hover:-translate-y-0.5",
        className,
      )}
      style={
        elevated
          ? undefined
          : {
              backgroundColor: "var(--card-bg)",
              border: "1px solid var(--card-border)",
              boxShadow: "var(--card-shadow)",
            }
      }
    >
      {children}
    </div>
  );
}
