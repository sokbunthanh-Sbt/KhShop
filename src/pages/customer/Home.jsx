import { useEffect, useState } from 'react';
import HeroSection from '../../components/customer/home/HeroSection';
import NewArrivals from '../../components/customer/home/NewArrivals';
import BestSellers from '../../components/customer/home/BestSellers';
import Loading from '../../components/common/Loading';
import { homeService } from '../../services/homeService';
import { mapApiProduct } from '../../utils/mapApiProduct';
import { useMenus } from '../../store/MenuContext';

export default function Home() {
  const { menuLoading, menuError } = useMenus();
  const [banners, setBanners] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [specialProducts, setSpecialProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Home content waits until Menu is ready (explicit data dependency).
  useEffect(() => {
    if (menuLoading || menuError) return undefined;

    let active = true;
    setLoading(true);
    setError(null);

    homeService
      .getHome()
      .then((res) => {
        if (!active) return;
        setBanners(res.banners || []);
        setNewArrivals(
          (res.new_arrivals?.data || []).map(mapApiProduct).slice(0, 8)
        );
        setSpecialProducts(
          (res.special_products?.data || []).map(mapApiProduct).slice(0, 8)
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load homepage.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [menuLoading, menuError]);

  if (menuLoading) return <Loading full />;

  if (menuError) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-neutral-500">{menuError}</p>
      </main>
    );
  }

  if (loading) return <Loading full />;

  if (error) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-neutral-500">{error}</p>
      </main>
    );
  }

  return (
    <main>
      <HeroSection banner={banners[0] || null} />
      <NewArrivals products={newArrivals} />
      <BestSellers products={specialProducts} />
    </main>
  );
}
