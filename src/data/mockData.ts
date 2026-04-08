import type { MessageRole } from '../types/chat';
import type { FeaturedProduct } from '../types/product';

// ─── Chat ────────────────────────────────────────────────────────────────────
export const MOCK_MESSAGES: Array<{
  id: string;
  role: MessageRole;
  content: string;
  createdAt: Date;
}> = [
  {
    id: '1',
    role: 'assistant',
    content:
      "I'm MAI Assistant, your AI assistant. I can help you with coding, design, analysis, writing, and more. How can I assist you today?",
    createdAt: new Date(),
  },
];

// ─── Featured Products ────────────────────────────────────────────────────────
export const MOCK_PRODUCTS: FeaturedProduct[] = [
  {
    id: '1',
    image: '/images/product-1.jpg',
    imageAlt: 'Product 1',
    badge: undefined,
    badgeColor: undefined,
    title: 'Nike Air Max 270',
    description: "Men's Running Shoes",
    price: '$150.00',
    productUrl: '#',
  },
  {
    id: '2',
    image: '/images/product-2.jpg',
    imageAlt: 'Product 2',
    badge: undefined,
    badgeColor: undefined,
    title: 'Sony WH-1000XM4',
    description: 'Wireless Noise Canceling Headphones',
    price: '$348.00',
    productUrl: '#',
  },
  {
    id: '3',
    image: '/images/product-3.jpg',
    imageAlt: 'Product 3',
    badge: undefined,
    badgeColor: undefined,
    title: 'Apple Watch Series 9',
    description: '45mm Midnight Aluminum Case',
    price: '$429.00',
    productUrl: '#',
  },
  {
    id: '4',
    image: '/images/product-4.jpg',
    imageAlt: 'Product 4',
    badge: undefined,
    badgeColor: undefined,
    title: 'Dyson Airwrap',
    description: 'Complete Long Multi-Styler',
    price: '$499.99',
    productUrl: '#',
  },
  {
    id: '5',
    image: '/images/product-5.jpg',
    imageAlt: 'Product 5',
    badge: undefined,
    badgeColor: undefined,
    title: 'MacBook Pro 16"',
    description: 'M3 Max, 36GB, 1TB SSD',
    price: '$2,499.00',
    productUrl: '#',
  },
  {
    id: '6',
    image: '/images/product-6.jpg',
    imageAlt: 'Product 6',
    badge: undefined,
    badgeColor: undefined,
    title: 'Apple Watch Ultra 2',
    description: '49mm Titanium Case',
    price: '$799.00',
    productUrl: '#',
  },
  {
    id: '7',
    image: 'https://picsum.photos/seed/7/600/600',
    imageAlt: 'Product 7',
    badge: undefined,
    badgeColor: undefined,
    title: 'iPad Pro M4',
    description: '13-inch Liquid Retina XDR Display',
    price: '$1,299.00',
    productUrl: '#',
  },
  {
    id: '8',
    image: 'https://picsum.photos/seed/8/600/600',
    imageAlt: 'Product 8',
    badge: undefined,
    badgeColor: undefined,
    title: 'AirPods Pro 2',
    description: 'Active Noise Cancellation, USB-C',
    price: '$249.00',
    productUrl: '#',
  },
  {
    id: '9',
    image: 'https://picsum.photos/seed/9/600/600',
    imageAlt: 'Product 9',
    badge: undefined,
    badgeColor: undefined,
    title: 'Samsung Galaxy S24 Ultra',
    description: '256GB, Titanium Black',
    price: '$1,199.00',
    productUrl: '#',
  },
];
