import { useState, useCallback, useRef } from 'react';
import type { Product, ProductPanelItem } from '../types/product';
import type { VendorResult } from '../types/vendor';
import type { Message } from '../types/chat';

function toProductPanelItem(p: Product): ProductPanelItem {
  return { ...p, status: 'found', selected: false, quantity: 1, vendorResults: {} };
}

export function useProductPanel() {
  const [products, setProducts] = useState<ProductPanelItem[]>([]);
  const [quoteProducts, setQuoteProducts] = useState<ProductPanelItem[]>([]);
  const [currentProductPn, setCurrentProductPn] = useState<string | null>(null);
  const productSessionsRef = useRef<Record<string, { messages: Message[] }>>({});
  const currentPnRef = useRef(currentProductPn);
  currentPnRef.current = currentProductPn;

  // --- Search results: replace selected or append ---
  const addSearchResults = useCallback((results: Product[]) => {
    if (results.length === 0) return;
    setProducts(prev => {
      const curPn = currentPnRef.current;
      // Only replace if exactly one product is selected (not ambiguous)
      const selectedCount = prev.filter(p => p.selected).length;
      if (curPn && selectedCount === 1) {
        const selectedIdx = prev.findIndex(p => p.part_number === curPn);
        if (selectedIdx !== -1 && prev[selectedIdx].status !== 'confirmed') {
          const updated = [...prev];
          updated[selectedIdx] = { ...toProductPanelItem(results[0]), selected: true };
          // Clean up old session
          delete productSessionsRef.current[curPn];
          setCurrentProductPn(results[0].part_number);
          currentPnRef.current = results[0].part_number;
          // Append rest with dedup
          const existingIds = new Set(updated.map(p => p.part_id));
          for (let i = 1; i < results.length; i++) {
            if (!existingIds.has(results[i].part_id)) {
              updated.push(toProductPanelItem(results[i]));
              existingIds.add(results[i].part_id);
            }
          }
          return updated;
        }
      }
      // No single selection — append with dedup
      const existingIds = new Set(prev.map(p => p.part_id));
      const newProducts = results
        .filter(r => !existingIds.has(r.part_id))
        .map(toProductPanelItem);
      return [...prev, ...newProducts];
    });
  }, []);

  // --- Multi-select: click toggles selected on that card, no message swap ---
  const selectProduct = useCallback(
    (partNumber: string): void => {
      setProducts(prev => prev.map(p => {
        if (p.part_number === partNumber) return { ...p, selected: !p.selected };
        return p;
      }));

      // Update context chip: last clicked selected product becomes context
      setProducts(prev => {
        const clicked = prev.find(p => p.part_number === partNumber);
        if (clicked?.selected) {
          setCurrentProductPn(partNumber);
          currentPnRef.current = partNumber;
        } else if (currentPnRef.current === partNumber) {
          // Deselected the current context → pick another selected or null
          const nextSelected = prev.find(p => p.selected && p.part_number !== partNumber);
          setCurrentProductPn(nextSelected?.part_number ?? null);
          currentPnRef.current = nextSelected?.part_number ?? null;
        }
        return prev;
      });
    },
    [],
  );

  const removeProduct = useCallback((partId: number) => {
    setProducts(prev => {
      const p = prev.find(x => x.part_id === partId);
      if (p?.part_number === currentPnRef.current) {
        setCurrentProductPn(null);
        currentPnRef.current = null;
      }
      return prev.filter(x => x.part_id !== partId);
    });
  }, []);

  const selectAllProducts = useCallback(() => {
    setProducts(prev => {
      const allSelected = prev.every(p => p.selected);
      return prev.map(p => ({ ...p, selected: !allSelected }));
    });
    if (currentPnRef.current) {
      setCurrentProductPn(null);
      currentPnRef.current = null;
    }
  }, []);

  // --- Quote management ---
  const addToQuote = useCallback((partNumbers: string[]) => {
    setProducts(prev => {
      const toQuote = prev
        .filter(p => partNumbers.includes(p.part_number))
        .map(p => ({ ...p, quotedAt: Date.now(), vendorResults: {} }));
      setQuoteProducts(qp => {
        const existingPns = new Set(qp.map(p => p.part_number));
        const newItems = toQuote.filter(p => !existingPns.has(p.part_number));
        return [...qp, ...newItems];
      });
      return prev;
    });
  }, []);

  const removeFromQuote = useCallback((partId: number) => {
    setQuoteProducts(prev => prev.filter(p => p.part_id !== partId));
  }, []);

  // --- Vendor results update both lists ---
  const updateVendorResult = useCallback(
    (partNumber: string, vendorId: number, result: Partial<VendorResult>) => {
      const update = (items: ProductPanelItem[]) =>
        items.map(p => {
          if (p.part_number !== partNumber) return p;
          return {
            ...p,
            vendorResults: {
              ...p.vendorResults,
              [vendorId]: { ...p.vendorResults[String(vendorId)], ...result } as VendorResult,
            },
          };
        });
      setProducts(update);
      setQuoteProducts(update);
    },
    [],
  );

  const confirmProduct = useCallback((partId: number) => {
    const update = (items: ProductPanelItem[]) =>
      items.map(p => (p.part_id === partId ? { ...p, status: 'confirmed' as const } : p));
    setProducts(update);
    setQuoteProducts(update);
  }, []);

  const updateQuantity = useCallback((partId: number, quantity: number) => {
    const qty = Math.max(1, Math.min(9999, quantity));
    setProducts(prev => prev.map(p => (p.part_id === partId ? { ...p, quantity: qty } : p)));
  }, []);

  const resetProducts = useCallback(() => {
    setProducts([]);
    setQuoteProducts([]);
    setCurrentProductPn(null);
    currentPnRef.current = null;
    productSessionsRef.current = {};
  }, []);

  return {
    products, quoteProducts, currentProductPn, productSessionsRef,
    addSearchResults, selectProduct, removeProduct, selectAllProducts,
    addToQuote, removeFromQuote, updateVendorResult, confirmProduct,
    updateQuantity, resetProducts, setProducts, setQuoteProducts,
    setCurrentProductPn,
  };
}
