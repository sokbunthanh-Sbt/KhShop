import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import ShopLayout from '../../../components/customer/product/ShopLayout';
import { useProducts, useProductFilters } from '../../../hooks/useProducts';
import useShopFilters from '../../../hooks/useShopFilters';

function readPageParam(searchParams) {
  const n = parseInt(searchParams.get('page') || '1', 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export default function AllProducts() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || null;
  const pageFromUrl = readPageParam(searchParams);

  const {
    draftFilters,
    draftSort,
    appliedFilters,
    page,
    changeDraftFilter,
    changeDraftSort,
    applyFilters,
    resetFilters,
    setPage,
    buildRequestParams,
  } = useShopFilters({ search: searchQuery });

  // Sync page FROM URL (refresh / back / forward / shared link).
  const didInitPage = useRef(false);
  useEffect(() => {
    if (!didInitPage.current) {
      didInitPage.current = true;
      if (pageFromUrl !== 1) setPage(pageFromUrl);
      return;
    }
    if (pageFromUrl !== page) setPage(pageFromUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageFromUrl]);

  // Write page TO URL whenever page state changes (search/filters reset → page 1).
  const lastWrittenPage = useRef(pageFromUrl);
  useEffect(() => {
    if (page === lastWrittenPage.current) return;
    lastWrittenPage.current = page;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (page <= 1) next.delete('page');
        else next.set('page', String(page));
        return next;
      },
      { replace: true }
    );
  }, [page, setSearchParams]);

  const params = useMemo(() => buildRequestParams(), [buildRequestParams]);

  const { products, loading, error, totalPages, totalCount } = useProducts('list', params);
  const { filters: filterData } = useProductFilters({});

  const onPageChange = useCallback((next) => {
    setPage(next);
  }, [setPage]);

  const title = searchQuery ? `Search: ${searchQuery}` : 'All Products';
  const description = searchQuery
    ? 'Matching products across the entire KhShop catalog.'
    : 'Browse every active product across Women, Men, Kids, Sport and Sale.';

  return (
    <ShopLayout
      title={title}
      description={description}
      products={products}
      loading={loading}
      error={error}
      filterData={filterData}
      draftFilters={draftFilters}
      draftSort={draftSort}
      appliedFilters={appliedFilters}
      page={page}
      totalPages={totalPages}
      totalCount={totalCount}
      onFilterChange={changeDraftFilter}
      onSortChange={changeDraftSort}
      onApplyFilters={applyFilters}
      onResetFilters={resetFilters}
      onPageChange={onPageChange}
      breadcrumbContext={[]}
    />
  );
}
