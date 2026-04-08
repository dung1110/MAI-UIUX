import type { ProductPanelItem } from '../../types/product';
import { ProductCardProduct } from './product-card-product';
import { ProductEmptyState } from './ProductEmptyState';

interface Props {
  products: ProductPanelItem[];
  isSearching: boolean;
  onSelectProduct: (pn: string) => void;
  onRemoveProduct: (partId: number) => void;
  onQuantityChange: (partId: number, qty: number) => void;
}

export function ProductTab({ products, isSearching, onSelectProduct, onRemoveProduct, onQuantityChange }: Props) {
  if (products.length === 0) return <ProductEmptyState isSearching={isSearching} />;

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3">
      <div className="space-y-2">
        {products.map((product, i) => (
          <ProductCardProduct
            key={product.part_id}
            index={i + 1}
            product={product}
            isSelected={product.selected}
            onSelect={() => onSelectProduct(product.part_number)}
            onRemove={() => onRemoveProduct(product.part_id)}
            onQuantityChange={qty => onQuantityChange(product.part_id, qty)}
          />
        ))}
      </div>
    </div>
  );
}
