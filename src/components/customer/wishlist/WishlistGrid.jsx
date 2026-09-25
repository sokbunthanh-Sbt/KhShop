import ProductCard from '../product/ProductCard';
import { mapApiProductList } from '../../../services/productService';
import { useWishlist } from '../../../store/WishlistContext';

const PLACEHOLDER = '/images/placeholder.svg';

function normalizeProduct(product) {
  if (!product) return product;
  if (product.variants) return mapApiProductList(product);
  if (product.images) return product;
  return { ...product, images: product.colors?.[0]?.images || [PLACEHOLDER] };
}

export default function WishlistGrid({ wishlist }) {
  const { removeFromWishlist, isRemovingFromWishlist } = useWishlist();

  if (!wishlist || wishlist.length === 0) return null;

  const handleRemove = (product) => {
    const item = wishlist.find((w) => w.product_id === product.id);
    if (item) {
      if (isRemovingFromWishlist(item.id)) return;
      removeFromWishlist(item.id);
    }
  };

  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
      {wishlist.map((item) => {
        const mapped = normalizeProduct(item.product);
        return (
          <ProductCard
            key={item.product_id || item.id}
            product={mapped}
            onRemove={handleRemove}
            removing={isRemovingFromWishlist(item.id)}
          />
        );
      })}
    </div>
  );
}
