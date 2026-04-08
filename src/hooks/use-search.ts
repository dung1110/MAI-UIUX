import { useState, useCallback, useRef } from 'react';
import type { Product } from '../types/product';
import { searchProducts } from '../lib/api-search';

export function useSearch() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<Product[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const search = useCallback(async (queries: string[]): Promise<Product[]> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const data = await searchProducts(queries, controller.signal);
      // Flatten: extract matches from all query groups
      const flat: Product[] = [];
      for (const group of data.results) {
        for (const match of group.matches ?? []) {
          (match as Product & { source_query?: string }).source_query = group.query;
          flat.push(match);
        }
      }
      setResults(flat);
      return flat;
    } catch (e: unknown) {
      if ((e as Error).name !== 'AbortError') {
        const msg = (e as Error).message ?? 'Search failed';
        setError(msg);
      }
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const abort = useCallback(() => abortRef.current?.abort(), []);

  return { search, results, loading, error, abort };
}
