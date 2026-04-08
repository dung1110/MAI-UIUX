import type { Message } from './chat';
import type { ProductPanelItem } from './product';

export interface Session {
  id: string;
  title: string;
  messages: Message[];
  products: ProductPanelItem[];
  quoteProducts: ProductPanelItem[];
  productSessions: Record<string, { messages: Message[] }>;
  currentProductPn: string | null;
  createdAt: number;
  updatedAt: number;
}
