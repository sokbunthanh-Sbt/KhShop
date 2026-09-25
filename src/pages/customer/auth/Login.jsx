import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../store/AuthContext';
import { useCart } from '../../../store/CartContext';
import { useWishlist } from '../../../store/WishlistContext';
import { validateLogin } from '../../../utils/validation';
import AuthLayout from '../../../components/common/AuthLayout';

export default function Login() {
  const { login, error, user, rateLimited } = useAuth();
  const { syncAfterAuth: syncCart } = useCart();
  const { syncAfterAuth: syncWishlist } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account/profile';
  const [values, setValues] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const redirectedRef = useRef(false);

  useEffect(() => {
    if (user && !redirectedRef.current) {
      redirectedRef.current = true;
      navigate(redirectTo, { replace: true });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (name, value) =>
    setValues((v) => ({ ...v, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rateLimited) return;
    const v = validateLogin(values);
    setErrors(v);
    if (Object.keys(v).length > 0) return;
    setSubmitting(true);
    try {
      await login({ email: values.email, password: values.password });
      await Promise.all([syncCart(), syncWishlist()]);
      redirectedRef.current = true;
      navigate(redirectTo, { replace: true });
    } catch {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to your account to continue."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-neutral-900 underline-offset-2 hover:underline">
            Create one
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-4">
          <label htmlFor="email" className="label-kh">Email</label>
          <input
            id="email"
            type="email"
            className="input-kh"
            value={values.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder="you@example.com"
          />
          {errors.email && <p className="mt-1 text-xs text-accent">{errors.email}</p>}
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="label-kh">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-xs font-medium text-neutral-500 underline-offset-2 hover:text-neutral-900 hover:underline">
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            className="input-kh"
            value={values.password}
            onChange={(e) => handleChange('password', e.target.value)}
            placeholder="Your password"
          />
          {errors.password && <p className="mt-1 text-xs text-accent">{errors.password}</p>}
        </div>

        {error && (
          <p className="mb-4 rounded border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-accent" role="alert">
            {error}
          </p>
        )}

        <label className="mb-6 flex cursor-pointer items-center gap-2 text-sm text-neutral-600">
          <input
            type="checkbox"
            checked={values.remember}
            onChange={(e) => handleChange('remember', e.target.checked)}
            className="h-4 w-4 accent-black"
          />
          Remember me
        </label>

        <button
          type="submit"
          disabled={submitting || rateLimited}
          className="btn-primary w-full"
        >
          {submitting ? 'Signing in…' : rateLimited ? 'Too many attempts…' : 'Sign In'}
        </button>
      </form>
    </AuthLayout>
  );
}
