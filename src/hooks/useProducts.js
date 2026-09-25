import { useEffect, useState, useCallback } from 'react';
import { productService } from '../services/productService';

export function useProducts(source, params = {}) {
  const paramsKey = JSON.stringify(params);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [settledKey, setSettledKey] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const load = async () => {
      try {
        if (source === 'new') {
          const result = await productService.getNewArrivals();
          if (active) {
            setProducts(result);
            setSettledKey(paramsKey);
          }
        } else if (source === 'search') {
          const result = await productService.search(params.query || '');
          if (active) {
            setProducts(result);
            setSettledKey(paramsKey);
          }
        } else if (source === 'related') {
          const result = await productService.getRelated(
            params.product?.slug,
            params.categorySlug
          );
          if (active) {
            setProducts(result);
            setSettledKey(paramsKey);
          }
        } else {
          const result = await productService.getProducts(params);
          if (active) {
            setProducts(result.products);
            setPage(result.page);
            setTotalPages(result.totalPages);
            setTotalCount(result.totalCount);
            setSettledKey(paramsKey);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load products.');
          setSettledKey(paramsKey);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, paramsKey]);

  // Treat as loading on the first render after page/filter/search params change,
  // before the effect runs, so the previous query's products are never shown
  // as if they belong to the new page.
  const isLoading = loading || settledKey !== paramsKey;

  return {
    products: isLoading ? [] : products,
    loading: isLoading,
    error,
    page,
    totalPages,
    totalCount,
  };
}

export function useProduct(slug) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!slug) {
      setProduct(null);
      setLoading(false);
      return;
    }
    let active = true;
    setError(null);
    if (!product) {
      setLoading(true);
    }

    const load = async () => {
      try {
        const p = await productService.getProduct(slug);
        if (active) {
          if (p !== null) {
            setProduct(p);
          }
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load product.');
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [slug]);

  return { product, loading, error };
}

export function useProductFilters(params = {}) {
  const [filters, setFilters] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadFilters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await productService.getFilters(params);
      setFilters(data);
    } catch (err) {
      setError(err.message || 'Failed to load filters.');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(params)]);

  useEffect(() => {
    loadFilters();
  }, [loadFilters]);

  return { filters, loading, error, reload: loadFilters };
}
