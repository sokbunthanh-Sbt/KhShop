import { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2, CheckCircle2, XCircle, Clock, Smartphone } from 'lucide-react';
import { paymentService } from '../../../services/paymentService';
import { formatPrice } from '../../../utils/formatPrice';

const STATUS_CONFIG = {
  pending: {
    icon: Loader2,
    color: 'text-blue-500',
    bg: 'bg-blue-50',
    label: 'Waiting for payment...',
    animate: true,
  },
  completed: {
    icon: CheckCircle2,
    color: 'text-green-500',
    bg: 'bg-green-50',
    label: 'Payment successful!',
    animate: false,
  },
  failed: {
    icon: XCircle,
    color: 'text-red-500',
    bg: 'bg-red-50',
    label: 'Payment failed.',
    animate: false,
  },
  expired: {
    icon: Clock,
    color: 'text-amber-500',
    bg: 'bg-amber-50',
    label: 'Payment expired.',
    animate: false,
  },
};

function formatCountdown(msLeft) {
  if (msLeft <= 0) return '0:00';
  const totalSec = Math.ceil(msLeft / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function PaymentModal({
  paymentId,
  orderId,
  amount,
  qr,
  expiresAt,
  onClose,
  onPaid,
}) {
  const [status, setStatus] = useState('pending');
  const [statusMessage, setStatusMessage] = useState('Scan the QR code with your banking app');
  const [countdown, setCountdown] = useState('');
  const [checking, setChecking] = useState(false);
  const expiresTimerRef = useRef(null);
  const paidTimeoutRef = useRef(null);
  const checkingRef = useRef(false);
  const completedRef = useRef(false);
  const onPaidCalledRef = useRef(false);
  const stoppedRef = useRef(false);
  // Set when the countdown reaches zero — triggers a single final status
  // verification (a payment landing just before the deadline must win).
  const expiredAttemptRef = useRef(false);
  const checkFnRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (paidTimeoutRef.current) {
      clearTimeout(paidTimeoutRef.current);
      paidTimeoutRef.current = null;
    }
    if (expiresTimerRef.current) {
      clearInterval(expiresTimerRef.current);
      expiresTimerRef.current = null;
    }
  }, []);

  const fireOnPaid = useCallback(() => {
    if (onPaidCalledRef.current) return;
    onPaidCalledRef.current = true;
    onPaid?.();
  }, [onPaid]);

  // QR expiration countdown only — no payment-status polling.
  useEffect(() => {
    if (!expiresAt) return undefined;
    const expiresMs = Number(expiresAt);
    if (!Number.isFinite(expiresMs) || expiresMs <= 0) return undefined;

    const tick = () => {
      const left = expiresMs - Date.now();
      setCountdown(formatCountdown(left));
      if (left <= 0 && !completedRef.current && !stoppedRef.current) {
        clearTimers();
        setCountdown('0:00');
        // Single terminal verification — not polling. The backend remains the
        // authoritative source for cancellation and stock restoration.
        expiredAttemptRef.current = true;
        checkFnRef.current?.();
      }
    };

    tick();
    expiresTimerRef.current = setInterval(tick, 1000);

    return () => {
      if (expiresTimerRef.current) {
        clearInterval(expiresTimerRef.current);
        expiresTimerRef.current = null;
      }
    };
  }, [expiresAt, clearTimers]);

  // Reset state when a new payment (paymentId) is shown.
  useEffect(() => {
    stoppedRef.current = false;
    completedRef.current = false;
    onPaidCalledRef.current = false;
    checkingRef.current = false;
    expiredAttemptRef.current = false;
    setChecking(false);
    setStatus('pending');
    setStatusMessage('Scan the QR code with your banking app');

    return () => {
      stoppedRef.current = true;
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentId]);

  // Manual verification — one call per button click. No automatic retry.
  const handleCheckPayment = useCallback(async () => {
    if (checkingRef.current || completedRef.current || stoppedRef.current) return;
    if (status === 'failed' || status === 'expired' || status === 'completed') return;

    if (!paymentId) {
      setStatus('failed');
      setStatusMessage(
        'Missing payment reference. Please close this window and try again from your order.'
      );
      return;
    }

    checkingRef.current = true;
    setChecking(true);

    try {
      const res = await paymentService.checkBakongPayment(paymentId);
      // paymentService returns Axios `data` (response body).
      const body = res?.data ?? res;
      const nextStatus = body?.status;
      const nextMessage = body?.message || '';

      if (completedRef.current || stoppedRef.current) return;

      if (nextStatus === 'completed') {
        completedRef.current = true;
        clearTimers();
        setStatus('completed');
        setStatusMessage(nextMessage || 'Payment verified successfully.');
        paidTimeoutRef.current = setTimeout(() => {
          paidTimeoutRef.current = null;
          fireOnPaid();
        }, 1200);
      } else if (nextStatus === 'failed') {
        setStatus('failed');
        setStatusMessage(nextMessage || 'Payment was not successful.');
      } else if (nextStatus === 'expired') {
        stoppedRef.current = true;
        setStatus('expired');
        setStatusMessage(
          nextMessage ||
            'Payment time has expired. This order will be cancelled automatically if the payment was not received.'
        );
      } else if (expiredAttemptRef.current) {
        // Countdown reached zero and the final check still says pending —
        // stop here. The backend expiration job cancels the order.
        stoppedRef.current = true;
        setStatus('expired');
        setStatusMessage(
          'Payment time has expired. This order will be cancelled automatically if the payment was not received.'
        );
      } else {
        // pending — keep QR, no auto-retry
        setStatus('pending');
        setStatusMessage(
          nextMessage ||
            'Payment not detected yet. Please make sure you have completed the payment and try again.'
        );
      }
    } catch (err) {
      if (completedRef.current || stoppedRef.current) return;

      const httpStatus = err?.response?.status;
      const body = err?.response?.data || {};
      const errorType = body.error_type;
      const isConfigError =
        errorType === 'config' ||
        (httpStatus === 503 && Array.isArray(body.missing));
      const isTemporary =
        errorType === 'temporary' ||
        body.temporary === true ||
        httpStatus === 429 ||
        httpStatus === 502 ||
        httpStatus === 503 ||
        httpStatus === 504 ||
        !httpStatus;

      if (isConfigError) {
        setStatus('failed');
        setStatusMessage(
          body.message ||
            'Payment verification is not configured. Please try again later.'
        );
      } else if (isTemporary) {
        // 503 / rate-limit / network — keep QR pending, no auto-retry
        // (unless the countdown already reached zero: time is up).
        if (expiredAttemptRef.current) {
          stoppedRef.current = true;
          setStatus('expired');
          setStatusMessage(
            'Payment time has expired. This order will be cancelled automatically if the payment was not received.'
          );
        } else {
          setStatus('pending');
          setStatusMessage(
            body.message ||
              'Payment verification is temporarily unavailable. Please try again in a moment.'
          );
        }
      } else if (
        httpStatus === 401 ||
        httpStatus === 403 ||
        httpStatus === 404 ||
        httpStatus === 422
      ) {
        setStatus('failed');
        setStatusMessage(
          body.message ||
            'Unable to check payment status. Please close and try again.'
        );
      } else {
        setStatus('pending');
        setStatusMessage(
          'Connection issue — please try checking again.'
        );
      }
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }, [paymentId, status, clearTimers, fireOnPaid]);

  // Keep the countdown effect pointed at the latest check function.
  checkFnRef.current = handleCheckPayment;

  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  const showQr = Boolean(qr) && status === 'pending' && !completedRef.current;
  const canCheck =
    status === 'pending' && !checking && !completedRef.current && !stoppedRef.current;

  const handleDismiss = () => {
    clearTimers();
    if (status === 'completed' || completedRef.current) {
      fireOnPaid();
      return;
    }
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-md bg-white shadow-xl">
        {/* Close button — must not mean payment success */}
        <button
          onClick={handleDismiss}
          className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-700"
          aria-label="Close"
        >
          <XCircle size={20} />
        </button>

        <div className="p-8 text-center">
          {/* Header */}
          <h2 className="font-sans text-sm font-bold uppercase tracking-widest text-neutral-900">
            Bakong / KHQR Payment
          </h2>

          {/* QR Code — only while pending and not completed */}
          {showQr && (
            <div className="mt-6 flex justify-center">
              <div className="border border-neutral-200 bg-white p-4">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qr)}`}
                  alt="KHQR Payment Code"
                  className="h-[250px] w-[250px]"
                />
              </div>
            </div>
          )}

          {/* Amount */}
          <p className="mt-5 text-2xl font-extrabold text-neutral-900">
            {formatPrice(amount)}
          </p>
          <p className="mt-1 text-xs text-neutral-400">
            Order #{orderId}
          </p>

          {/* Status */}
          <div className={`mt-6 flex items-center justify-center gap-2 rounded px-4 py-3 ${cfg.bg}`}>
            <Icon
              size={18}
              className={`${cfg.color} ${cfg.animate && !checking ? 'animate-spin' : ''}`}
            />
            <span className={`text-sm font-semibold ${cfg.color}`}>
              {checking ? 'Checking payment...' : cfg.label}
            </span>
          </div>

          {statusMessage && (
            <p className="mt-3 text-xs text-neutral-500">{statusMessage}</p>
          )}

          {/* Instructions + countdown — only while pending */}
          {status === 'pending' && (
            <div className="mt-6 space-y-2 text-xs text-neutral-500">
              <div className="flex items-center justify-center gap-2">
                <Smartphone size={14} />
                <span>Scan this QR using any Bakong-supported banking app</span>
              </div>
              {expiresAt ? (
                <p>
                  Complete payment within{' '}
                  <span className="font-semibold">{countdown || '…'}</span>
                </p>
              ) : (
                <p>This QR will expire in 10 minutes.</p>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="mt-6 space-y-3">
            {status === 'pending' && (
              <button
                type="button"
                onClick={handleCheckPayment}
                disabled={!canCheck}
                className="btn-primary w-full px-6 py-3 text-xs disabled:cursor-not-allowed disabled:opacity-60"
              >
                {checking ? (
                  <>
                    <Loader2 size={14} className="mr-2 inline animate-spin" />
                    Checking...
                  </>
                ) : (
                  'Check Payment'
                )}
              </button>
            )}

            {status !== 'pending' && (
              <button
                onClick={handleDismiss}
                className="btn-primary w-full px-6 py-3 text-xs"
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
