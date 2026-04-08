import { Minus, Plus } from 'lucide-react';

interface QuantityStepperProps {
  value: number;
  onChange: (v: number) => void;
}

export function QuantityStepper({ value, onChange }: QuantityStepperProps) {
  return (
    <div
      className="inline-flex items-center rounded-lg overflow-hidden"
      style={{ border: '1px solid var(--panel-border)' }}
      onClick={e => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        className="w-6 h-6 flex items-center justify-center transition-colors hover:bg-white/5 disabled:opacity-30"
        style={{ color: 'var(--text-muted)' }}
      >
        <Minus className="w-3 h-3" />
      </button>
      <input
        type="number"
        min={1}
        max={9999}
        value={value}
        onChange={e => onChange(parseInt(e.target.value) || 1)}
        className="w-10 h-6 text-center text-xs bg-transparent outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        style={{ color: 'var(--text-primary)' }}
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="w-6 h-6 flex items-center justify-center transition-colors hover:bg-white/5"
        style={{ color: 'var(--text-muted)' }}
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  );
}
