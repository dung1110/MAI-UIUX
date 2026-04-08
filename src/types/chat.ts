import type { Product } from './product';
import type { UIAction } from './chat-action';

export type MessageRole = 'user' | 'assistant';

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: Date;
  isStreaming?: boolean;
}

/**
 * SSE events from /chat endpoint.
 *
 * `search_results`: flat array of Product (backend flattens query groups and
 * adds `source_query` to each match). This differs from the /search endpoint
 * which returns `SearchResultGroup[]`.
 *
 * `actions`: LLM-dispatched UI actions (replaces regex matching).
 */
export type ChatSSEEvent =
  | { type: 'text'; content: string }
  | { type: 'search_results'; results: Product[]; quantities?: Record<string, number> }
  | { type: 'actions'; actions: UIAction[] }
  | { type: 'error'; message: string }
  | { type: 'done' };
