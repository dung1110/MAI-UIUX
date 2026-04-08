import type { VendorResult } from './vendor';

// --- Backend-matching types (from Flask API) ---

/** Product as returned by /search and /chat search_results */
export interface Product {
  part_id: number;
  part_number: string;
  part_description: string;
  brand_name: string | null;
  brand_code?: string | null;
  source_query?: string;
}

/** Product with panel state for the FeaturedColumn */
export interface ProductPanelItem extends Product {
  status: 'found' | 'searching' | 'confirmed';
  selected: boolean;
  quantity: number;
  vendorResults: Record<string, VendorResult>;
  /** Timestamp when added to quote tab (for min spinner duration) */
  quotedAt?: number;
}

/** Search result group as returned by /search endpoint */
export interface SearchResultGroup {
  query: string;
  matches: Product[];
}

// --- Legacy types (used by existing UI, will be removed in later phases) ---

export interface FeaturedProduct {
  id: string;
  image: string;
  imageAlt: string;
  badge?: string;
  badgeColor?: string;
  title: string;
  description: string;
  price: string;
  productUrl: string;
}

export interface Item {
  part_id: string;
  part_number: string;
  part_description: string;
  UOM: string;
  Standard: string;
  "Loại đầu": string;
  "Size Ren": string;
  "Bước Ren": string;
  "Chiều dài": string;
  "Chiều dài ren": string;
  "Vật Liệu": string;
  "Xi Mạ": string;
  "Phân Bố Ren": string;
  "Size Khoá": string;
  "Loại Ren": string;
  price?: number;
}
