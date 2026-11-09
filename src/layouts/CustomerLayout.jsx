import { useEffect, useState, useCallback } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import ScrollToTop from '../components/customer/layout/ScrollToTop';
import AnnouncementBar from '../components/customer/layout/AnnouncementBar';
import Header from '../components/customer/layout/Header';
import Footer from '../components/customer/layout/Footer';
import MiniCart from '../components/customer/cart/MiniCart';
import ConfirmModal from '../components/common/ConfirmModal';
import Loading from '../components/common/Loading';
import { menuService } from '../services/menuService';
import { MenuProvider } from '../store/MenuContext';
import { useAuth } from '../store/AuthContext';
import { signalContentReady } from '../utils/startupGate';

const initialMenuData = {
  navigation: [],
  rawMenus: [],
  menuLoading: true,
  menuError: null,
};

export default function CustomerLayout() {
  const [menuData, setMenuData] = useState(initialMenuData);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const { logout } = useAuth();
  const navigate = useNavigate();

  const applyMenuSuccess = useCallback((data) => {
    setMenuData({ ...data, menuLoading: false, menuError: null });
  }, []);

  const applyMenuError = useCallback(() => {
    setMenuData({
      navigation: [],
      rawMenus: [],
      menuLoading: false,
      menuError: 'Failed to load menu.',
    });
  }, []);

  // Fetch menu first on full page load; gate content until it settles.
  useEffect(() => {
    let active = true;
    menuService
      .getMenu()
      .then((data) => {
        if (active) applyMenuSuccess(data);
      })
      .catch(() => {
        if (active) applyMenuError();
      });
    return () => {
      active = false;
    };
  }, [applyMenuSuccess, applyMenuError]);

  // Main content may render once the menu gate opens — Cart/Wishlist wait on this.
  useEffect(() => {
    if (!menuData.menuLoading) {
      signalContentReady();
    }
  }, [menuData.menuLoading]);

  const handleRetryMenu = useCallback(() => {
    setMenuData((prev) => ({ ...prev, menuLoading: true, menuError: null }));
    menuService
      .getMenu()
      .then(applyMenuSuccess)
      .catch(applyMenuError);
  }, [applyMenuSuccess, applyMenuError]);

  const handleLogoutRequest = useCallback(() => {
    setConfirmOpen(true);
  }, []);

  const handleConfirmLogout = useCallback(async () => {
    setLoggingOut(true);
    try {
      // Leave any protected page first (while still authed) so ProtectedRoute
      // cannot race us to /login when user becomes null.
      navigate('/', { replace: true });
      await logout();
      setConfirmOpen(false);
      // Ensure final destination is Home even if another handler fired.
      navigate('/', { replace: true });
    } catch {
      setLoggingOut(false);
    }
  }, [logout, navigate]);

  // Menu must be ready before Navbar or page content (e.g. Home) render.
  if (menuData.menuLoading) {
    return (
      <MenuProvider value={menuData}>
        <ScrollToTop />
        <AnnouncementBar />
        <Loading full />
      </MenuProvider>
    );
  }

  if (menuData.menuError) {
    return (
      <MenuProvider value={menuData}>
        <ScrollToTop />
        <AnnouncementBar />
        <main className="flex min-h-[50vh] items-center justify-center px-4">
          <div className="text-center">
            <p className="text-sm text-neutral-500" role="alert">{menuData.menuError}</p>
            <button type="button" onClick={handleRetryMenu} className="btn-secondary mt-4">
              Retry
            </button>
          </div>
        </main>
      </MenuProvider>
    );
  }

  return (
    <MenuProvider value={menuData}>
      <ScrollToTop />
      <div className="flex min-h-screen flex-col">
        <AnnouncementBar />
        <Header navigation={menuData.navigation} onLogout={handleLogoutRequest} />
        <main className="min-h-screen flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
      <MiniCart />

      <ConfirmModal
        open={confirmOpen}
        onClose={() => { if (!loggingOut) setConfirmOpen(false); }}
        onConfirm={handleConfirmLogout}
        title="Logout"
        message="Are you sure you want to logout? Your current account session will be ended."
        confirmLabel="Logout"
        loading={loggingOut}
      />
    </MenuProvider>
  );
}
