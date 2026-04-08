import type { VendorCheckEvent } from '../types/vendor';
import { api } from './api-client';
import { consumeSSE } from './sse-consumer';

export async function streamVendorCheck(
  partNumbers: string[],
  onEvent: (event: VendorCheckEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await api.stream(
    '/vendor-check',
    { part_numbers: partNumbers },
    signal,
  );
  await consumeSSE<VendorCheckEvent>(res, onEvent, signal);
}
