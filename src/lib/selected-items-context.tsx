import { createContext, useContext, useState } from 'react';
import type { Item } from '../types/product';

interface SelectedItemsContextValue {
  selectedIds: Set<string>;
  selectedItems: Item[];
  toggle: (partId: string) => void;
  selectAll: (partIds: string[]) => void;
  clearAll: () => void;
}

const SelectedItemsContext = createContext<SelectedItemsContextValue | null>(null);

export function SelectedItemsProvider({
  children,
  initialItems = [],
}: {
  children: React.ReactNode;
  initialItems?: Item[];
}) {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const selectedItems = initialItems.filter((item) => selectedIds.has(item.part_id));

  const toggle = (partId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(partId)) {
        next.delete(partId);
      } else {
        next.add(partId);
      }
      return next;
    });
  };

  const selectAll = (partIds: string[]) => {
    setSelectedIds(new Set(partIds));
  };

  const clearAll = () => {
    setSelectedIds(new Set());
  };

  return (
    <SelectedItemsContext.Provider
      value={{ selectedIds, selectedItems, toggle, selectAll, clearAll }}
    >
      {children}
    </SelectedItemsContext.Provider>
  );
}

export function useSelectedItems(): SelectedItemsContextValue {
  const ctx = useContext(SelectedItemsContext);
  if (!ctx) throw new Error('useSelectedItems must be used inside <SelectedItemsProvider>');
  return ctx;
}