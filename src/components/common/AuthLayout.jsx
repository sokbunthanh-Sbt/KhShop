import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const BG_IMAGES = [
  { src: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&q=80', alt: 'Fashion flatlay' },
  { src: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80', alt: 'Fashion accessories' },
  { src: 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=800&q=80', alt: 'Sneakers' },
  { src: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80', alt: 'Fashion store' },
];

const PROTECTED_PATHS = ['/account', '/checkout'];

function isProtectedPath(pathname) {
  return PROTECTED_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

export default function AuthLayout({ title, subtitle, children, footer }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    if (location.state?.backTo) return navigate(location.state.backTo);
    const from = location.state?.from;
    if (from && isProtectedPath(from)) return navigate('/products/women', { replace: true });
    if (window.history.length <= 1) return navigate('/products/women', { replace: true });
    navigate(-1);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-950">
      {/* 2x2 image grid background */}
      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
        {BG_IMAGES.map((img, i) => (
          <div key={i} className="relative overflow-hidden">
            <img
              src={img.src}
              alt={img.alt}
              loading="eager"
              className="h-full w-full object-cover"
            />
            {/* Dark overlay per image */}
            <div className="absolute inset-0 bg-black/50" />
          </div>
        ))}
      </div>

      {/* Global dark tint for depth */}
      <div className="absolute inset-0 bg-black/20" />

      {/* Centered floating card */}
      <div className="relative z-10 mx-4 w-full max-w-[480px] rounded-2xl bg-white p-8 shadow-2xl sm:p-10">
        {/* Back arrow */}
        <button
          type="button"
          onClick={handleBack}
          aria-label="Go back"
          title="Go back"
          className="mb-6 inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 transition-colors hover:bg-neutral-100"
        >
          <ArrowLeft size={24} strokeWidth={2.5} />
        </button>

        {/* Brand */}
        <div className="mb-8 text-center">
          <img src="/logo.svg" alt="KhShop" className="mx-auto h-8 w-auto" />
          <h1 className="mt-5 text-xl font-bold tracking-tight text-neutral-900">{title}</h1>
          {subtitle && (
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">{subtitle}</p>
          )}
        </div>

        {children}

        {/* Footer links inside card */}
        {footer && (
          <div className="mt-6 text-center">
            <p className="text-sm text-neutral-500">{footer}</p>
          </div>
        )}
      </div>
    </div>
  );
}
