import { useState, useCallback, useRef } from 'react';
import type { VendorResult } from '../types/vendor';
import { streamVendorCheck } from '../lib/api-vendor';

type UpdateVendorFn = (
  partNumber: string,
  vendorId: number,
  result: Partial<VendorResult>,
) => void;

export function useVendorCheck(updateVendorResult: UpdateVendorFn) {
  const [isChecking, setIsChecking] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const checkVendors = useCallback(
    async (partNumbers: string[]) => {
      if (partNumbers.length === 0) return;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsChecking(true);

      try {
        await streamVendorCheck(
          partNumbers,
          (event) => {
            if (event.type === 'part_info') {
              for (const v of event.vendors) {
                updateVendorResult(event.part_number, v.vendor_id, {
                  vendor_name: v.vendor_name,
                  vendor_id: v.vendor_id,
                  loading: true,
                });
              }
            } else if (event.type === 'vendor_result') {
              updateVendorResult(event.part_number, event.vendor_id, {
                vendor_name: event.vendor_name,
                vendor_id: event.vendor_id,
                loading: false,
                price: event.price,
                stock: event.stock,
                stock_range: event.stock_range,
                days_to_ship: event.days_to_ship,
                url: event.url,
                error: event.error,
              });
            }
            // 'done' → handled by finally
          },
          controller.signal,
        );
      } catch (e: unknown) {
        if ((e as Error).name === 'AbortError') return;
        console.error('Vendor check error:', e);
      } finally {
        setIsChecking(false);
        abortRef.current = null;
      }
    },
    [updateVendorResult],
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setIsChecking(false);
  }, []);

  return { checkVendors, isChecking, abort };
}
