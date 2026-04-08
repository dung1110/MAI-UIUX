import type { ChatSSEEvent } from '../types/chat';
import { api } from './api-client';
import { consumeSSE } from './sse-consumer';

export async function streamChat(
  messages: { role: string; content: string }[],
  productContext: string,
  onEvent: (event: ChatSSEEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await api.stream(
    '/chat',
    { messages, product_context: productContext },
    signal,
  );
  await consumeSSE<ChatSSEEvent>(res, onEvent, signal);
}
