import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Loading from '../../../components/common/Loading';

/**
 * Legacy /search?q=… route — redirects to the global All Products page.
 * Search results live on /products?search=… (no separate results page).
 */
export default function Search() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const q = (searchParams.get('q') || searchParams.get('search') || '').trim();

  useEffect(() => {
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products', { replace: true });
  }, [navigate, q]);

  return (
    <main className="container-kh py-4">
      <Loading full />
    </main>
  );
}
