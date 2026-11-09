import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, Smartphone, Banknote } from 'lucide-react';
import useCheckout from '../../../hooks/useCheckout';
import OrderSummary from '../../../components/customer/checkout/OrderSummary';
import PaymentModal from '../../../components/customer/checkout/PaymentModal';
import Button from '../../../components/common/Button';
import Loading from '../../../components/common/Loading';
import { useStoreSettings } from '../../../hooks/useStoreSettings';
import { calculateOrderTotals } from '../../../utils/orderUtils';

export default function Checkout() {
  const {
    cart,
    cartTotal,
    cartLoaded,
    loading,
    values,
    errors,
    placing,
    apiError,
    setField,
    placeOrder,
    paymentData,
    showPaymentModal,
    createdOrder,
    handlePaymentPaid,
    handlePaymentClose,
  } = useCheckout();
  const storeSettings = useStoreSettings();
  const totals = calculateOrderTotals(cartTotal, 0, storeSettings, values.orderType);
  const navigate = useNavigate();

  const paymentModal =
    showPaymentModal && paymentData ? (
      <PaymentModal
        paymentId={paymentData.payment_id}
        orderId={paymentData.order_id}
        amount={paymentData.amount}
        qr={paymentData.qr}
        expiresAt={paymentData.expires_at}
        onClose={handlePaymentClose}
        onPaid={handlePaymentPaid}
      />
    ) : null;

  // Empty-cart guard: wait until CartContext has settled (guest sync or auth fetch),
  // then replace /checkout with /cart so Back does not return to an empty checkout.
  // Hold while placing / payment modal / created order so Bakong + COD are not interrupted.
  const redirectEmptyCart =
    Boolean(cartLoaded) &&
    !loading &&
    cart.length === 0 &&
    !placing &&
    !paymentModal &&
    !createdOrder;

  useEffect(() => {
    if (redirectEmptyCart) {
      navigate('/cart', { replace: true });
    }
  }, [redirectEmptyCart, navigate]);

  // Never hide the payment modal behind loading/empty-cart guards.
  // Auth/cart init settles once after refresh — no redirect/reload loop.
  // Bakong keeps cart/summary until payment is verified.
  if ((loading || !cartLoaded) && !paymentModal) {
    return (
      <main className="container-kh py-4">
        <Loading full />
      </main>
    );
  }

  // Confirmed empty cart — brief loading while replace-navigate to /cart runs.
  if (redirectEmptyCart) {
    return (
      <main className="container-kh py-4">
        <Loading full />
      </main>
    );
  }

  return (
    <main>
      <div className="container-kh py-12 sm:py-16">
        <h1 className="heading-display text-4xl sm:text-5xl">Checkout</h1>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_400px]">
          <div>
            {apiError && (
              <div className="mb-6 flex items-start gap-3 border border-red-200 bg-red-50 px-5 py-4">
                <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-500" />
                <p className="text-sm text-red-700">{apiError}</p>
              </div>
            )}

            {/* Order Type */}
            <div className="mb-8">
              <h2 className="mb-4 font-sans text-sm font-bold uppercase tracking-widest text-neutral-900">
                Order Type
              </h2>
              <div className="flex gap-3">
                {[
                  { value: 'delivery', label: 'Delivery' },
                  { value: 'pickup', label: 'Pickup' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setField('orderType', opt.value)}
                    className={`flex-1 border px-5 py-3.5 text-sm font-semibold transition-colors ${
                      values.orderType === opt.value
                        ? 'border-black bg-black text-white'
                        : 'border-neutral-300 text-neutral-700 hover:border-black'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div className="mb-8">
              <h2 className="mb-4 font-sans text-sm font-bold uppercase tracking-widest text-neutral-900">
                Payment Method
              </h2>
              <div className="flex gap-3">
                {[
                  { value: 'bakong', label: 'Bakong / KHQR', icon: Smartphone, desc: 'Scan & pay with any banking app' },
                  { value: 'cod', label: 'Cash on Delivery', icon: Banknote, desc: 'Pay when you receive your order' },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setField('paymentMethod', opt.value)}
                      className={`flex-1 border px-5 py-4 text-left transition-colors ${
                        values.paymentMethod === opt.value
                          ? 'border-black bg-black text-white'
                          : 'border-neutral-300 text-neutral-700 hover:border-black'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Icon size={16} />
                        <span className="text-sm font-semibold">{opt.label}</span>
                      </div>
                      <p className={`mt-1 text-xs ${values.paymentMethod === opt.value ? 'text-neutral-300' : 'text-neutral-400'}`}>
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
              {values.paymentMethod === 'bakong' && (
                <p className="mt-3 border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs leading-relaxed text-neutral-600">
                  KHQR payment orders cannot be cancelled manually. Please complete
                  the payment before the timer expires — unpaid orders are
                  cancelled automatically.
                </p>
              )}
            </div>

            {/* Shipping Address — delivery only */}
            {values.orderType === 'delivery' && (
              <div className="mb-8">
                <h2 className="mb-4 font-sans text-sm font-bold uppercase tracking-widest text-neutral-900">
                  Shipping Address
                </h2>
                <div>
                  <label htmlFor="shippingAddress" className="label-kh">
                    Address
                  </label>
                  <textarea
                    id="shippingAddress"
                    rows={3}
                    value={values.shippingAddress}
                    onChange={(e) => setField('shippingAddress', e.target.value)}
                    className="input-kh"
                    placeholder="Street address, city, postal code"
                  />
                  {errors.shippingAddress && (
                    <p className="mt-1 text-xs text-accent">{errors.shippingAddress}</p>
                  )}
                </div>
              </div>
            )}

            {/* Receiver Phone — delivery only */}
            {values.orderType === 'delivery' && (
              <div className="mb-8">
                <h2 className="mb-4 font-sans text-sm font-bold uppercase tracking-widest text-neutral-900">
                  Contact
                </h2>
                <div>
                  <label htmlFor="receiverPhone" className="label-kh">
                    Receiver Phone
                  </label>
                  <input
                    id="receiverPhone"
                    type="tel"
                    value={values.receiverPhone}
                    onChange={(e) => setField('receiverPhone', e.target.value)}
                    className="input-kh"
                    placeholder="+1 555 000 0000"
                  />
                  {errors.receiverPhone && (
                    <p className="mt-1 text-xs text-accent">{errors.receiverPhone}</p>
                  )}
                </div>
              </div>
            )}

            {/* Note */}
            <div className="mb-8">
              <h2 className="mb-4 font-sans text-sm font-bold uppercase tracking-widest text-neutral-900">
                Note <span className="font-normal normal-case text-neutral-400">(optional)</span>
              </h2>
              <div>
                <label htmlFor="note" className="label-kh">
                  Order Note
                </label>
                <textarea
                  id="note"
                  rows={2}
                  value={values.note}
                  onChange={(e) => setField('note', e.target.value)}
                  className="input-kh"
                  placeholder="Any special instructions for your order"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between">
              <Link
                to="/cart"
                className="text-xs font-semibold uppercase tracking-widest text-neutral-500 hover:text-black"
              >
                Back to Bag
              </Link>
              <Button onClick={placeOrder} disabled={placing}>
                {placing ? (
                  <>
                    <Loader2 size={16} className="mr-2 animate-spin" />
                    Placing Order...
                  </>
                ) : values.paymentMethod === 'bakong' ? (
                  'Pay with Bakong'
                ) : (
                  'Place Order'
                )}
              </Button>
            </div>
          </div>

          {/* Summary */}
          <div>
            <div className="lg:sticky lg:top-28">
              <OrderSummary items={cart} subtotal={cartTotal} totals={totals} />
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {paymentModal}
    </main>
  );
}
