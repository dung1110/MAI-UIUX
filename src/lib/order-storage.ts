export interface OrderItem {
  part_number: string;
  part_description: string;
  brand_name: string | null;
  quantity: number;
}

export interface Order {
  id: string;
  items: OrderItem[];
  createdAt: number;
}

const STORAGE_KEY = 'bearing_orders';

export function saveOrder(items: OrderItem[]): Order {
  const order: Order = {
    id: `order-${Date.now()}`,
    items,
    createdAt: Date.now(),
  };
  const existing = getOrders();
  existing.unshift(order);
  // Keep last 100 orders
  if (existing.length > 100) existing.length = 100;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  return order;
}

export function getOrders(): Order[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}
