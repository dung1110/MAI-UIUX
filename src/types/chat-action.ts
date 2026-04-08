/**
 * UI actions dispatched by LLM via SSE `actions` event.
 * Matches backend dispatch_ui_actions tool schema.
 */
export type UIActionType =
  | 'switch_tab'
  | 'set_quantity'
  | 'remove_product'
  | 'navigate'
  | 'add_to_quote'
  | 'select_product';

export interface UIAction {
  action_type: UIActionType;
  tab: 'products' | 'quote' | null;
  part_number: string | null;
  quantity: number | null;
  target: 'home' | null;
}
