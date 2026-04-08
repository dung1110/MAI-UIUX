/** Single vendor result for a part (UI state, not a wire type) */
export interface VendorResult {
  vendor_name: string;
  vendor_id: number;
  loading: boolean;
  error?: string;
  price?: number;
  stock?: string | number;
  stock_range?: string;
  days_to_ship?: number;
  series_name?: string;
  product_name?: string;
  url?: string;
}

/** Vendor mapping inside part_info event */
export interface VendorMapping {
  vendor_id: number;
  vendor_name: string;
}

/**
 * SSE events from /vendor-check endpoint.
 *
 * part_info: emitted once per part_number. `part_id` is absent when product
 * not found in DB (vendors will be empty in that case).
 *
 * vendor_result: emitted per vendor per part. Spreads vendor API response,
 * so fields like price/stock/url depend on the vendor adapter.
 */
export type VendorCheckEvent =
  | {
      type: 'part_info';
      idx: number;
      part_number: string;
      part_description: string;
      brand_name?: string;
      part_id?: number;
      vendors: VendorMapping[];
      vendor_count: number;
    }
  | {
      type: 'vendor_result';
      idx: number;
      part_number: string;
      vendor_id: number;
      vendor_name: string;
      price?: number;
      stock?: string | number;
      stock_range?: string;
      days_to_ship?: number;
      product_name?: string;
      url?: string;
      error?: string;
    }
  | { type: 'done' };
