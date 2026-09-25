import { useState, useEffect, useCallback } from 'react';
import { Store, Save, Loader2, CheckCircle, AlertCircle, Lock } from 'lucide-react';
import { useAdminAuth } from '../../../hooks/useAdminAuth';
import { useSettings } from '../../../hooks/useSettings';
import AdminLoading from '../../../components/common/Loading';

const inputCls =
  'w-full rounded-lg border border-gray-300 bg-admin-card-elevated px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-[#25A9EB] focus:ring-2 focus:ring-[#25A9EB]/15 disabled:cursor-not-allowed disabled:bg-gray-50';
const labelCls = 'mb-1.5 block text-sm font-medium text-neutral-700';
const sectionIconCls = 'flex h-10 w-10 items-center justify-center rounded-lg';
const toggleCls =
  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-gray-300 transition-colors duration-200 ease-in-out focus:outline-none disabled:cursor-not-allowed disabled:opacity-50';
const toggleActiveCls =
  'relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-[#25A9EB] transition-colors duration-200 ease-in-out focus:outline-none disabled:cursor-not-allowed disabled:opacity-50';

function Toggle({ value, onChange, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!value}
      disabled={disabled}
      onClick={() => !disabled && onChange(!value)}
      className={value ? toggleActiveCls : toggleCls}
    >
      <span
        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
          value ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function Alert({ type = 'success', children }) {
  const isSuccess = type === 'success';
  return (
    <div
      className={`mb-4 flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
        isSuccess
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-red-200 bg-red-50 text-red-700'
      }`}
    >
      {isSuccess ? (
        <CheckCircle size={16} className="shrink-0" />
      ) : (
        <AlertCircle size={16} className="shrink-0" />
      )}
      {children}
    </div>
  );
}

export default function Settings() {
  const { isAdmin } = useAdminAuth();
  const canManageStore = isAdmin;

  const {
    settings,
    loading: storeLoading,
    saving: storeSaving,
    error: storeError,
    savedMsg: storeSaved,
    updateSettings,
  } = useSettings({ enabled: canManageStore });

  const [storeForm, setStoreForm] = useState(null);

  useEffect(() => {
    if (settings) setStoreForm(settings);
  }, [settings]);

  const updateStoreGroup = useCallback((group, key, value) => {
    setStoreForm((prev) => {
      if (!prev) return prev;
      return { ...prev, [group]: { ...prev[group], [key]: value } };
    });
  }, []);

  const handleSaveStore = useCallback(
    async (e) => {
      e.preventDefault();
      if (!storeForm || storeSaving) return;
      const payload = {
        ...storeForm,
        store: {
          ...storeForm.store,
          tax_rate:
            storeForm.store?.tax_rate === '' || storeForm.store?.tax_rate == null
              ? 0
              : Number(storeForm.store.tax_rate),
        },
        checkout: {
          ...storeForm.checkout,
          shipping_fee:
            storeForm.checkout?.shipping_fee === '' ||
            storeForm.checkout?.shipping_fee == null
              ? 0
              : Number(storeForm.checkout.shipping_fee),
          free_shipping_threshold:
            storeForm.checkout?.free_shipping_threshold === '' ||
            storeForm.checkout?.free_shipping_threshold == null
              ? 0
              : Number(storeForm.checkout.free_shipping_threshold),
        },
      };
      try {
        await updateSettings(payload);
      } catch {
        // error handled by hook
      }
    },
    [storeForm, storeSaving, updateSettings]
  );

  if (!canManageStore) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-sans text-2xl font-bold text-neutral-900">Settings</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Dashboard and system preferences.
          </p>
        </div>
        <div className="rounded-xl border border-admin-border bg-admin-card p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <div className={`${sectionIconCls} bg-amber-100`}>
              <Lock size={20} className="text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Admin only</h2>
              <p className="mt-1 text-sm text-slate-500">
                System preferences are available to administrators. Manage your profile
                and password under <span className="font-medium text-slate-700">Account</span>.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (storeLoading && !storeForm) return <AdminLoading />;

  if (storeError && !storeForm) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-sans text-2xl font-bold text-neutral-900">Settings</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Dashboard and system preferences.
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="text-sm font-semibold text-red-700">{storeError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-sans text-2xl font-bold text-neutral-900">Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Configure dashboard and system preferences for the store.
        </p>
      </div>

      {storeForm && (
        <form onSubmit={handleSaveStore} className="space-y-6" noValidate>
          {/* Dashboard / System Preferences */}
          <div className="rounded-xl border border-admin-border bg-admin-card p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className={`${sectionIconCls} bg-emerald-100`}>
                <Store size={20} className="text-emerald-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Dashboard / System Preferences
                </h2>
                <p className="text-sm text-slate-500">
                  Store behavior and public-facing configuration
                </p>
              </div>
            </div>

            {storeError && <Alert type="error">{storeError}</Alert>}
            {storeSaved && <Alert type="success">Settings saved.</Alert>}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelCls}>Store Name</label>
                <input
                  value={storeForm.general?.store_name ?? ''}
                  onChange={(e) =>
                    updateStoreGroup('general', 'store_name', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                />
              </div>
              <div>
                <label className={labelCls}>Store Email</label>
                <input
                  type="email"
                  value={storeForm.general?.store_email ?? ''}
                  onChange={(e) =>
                    updateStoreGroup('general', 'store_email', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                />
              </div>
              <div>
                <label className={labelCls}>Store Phone</label>
                <input
                  value={storeForm.general?.store_phone ?? ''}
                  onChange={(e) =>
                    updateStoreGroup('general', 'store_phone', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                />
              </div>
              <div className="md:col-span-2">
                <label className={labelCls}>Store Address</label>
                <input
                  value={storeForm.general?.store_address ?? ''}
                  onChange={(e) =>
                    updateStoreGroup('general', 'store_address', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                />
              </div>

              <div>
                <label className={labelCls}>Currency</label>
                <select
                  value={storeForm.store?.currency ?? 'USD'}
                  onChange={(e) =>
                    updateStoreGroup('store', 'currency', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                >
                  <option value="USD">USD - US Dollar</option>
                  <option value="KHR">KHR - Cambodian Riel</option>
                  <option value="EUR">EUR - Euro</option>
                  <option value="GBP">GBP - British Pound</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Tax Rate (%)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={storeForm.store?.tax_rate ?? ''}
                  onChange={(e) =>
                    updateStoreGroup('store', 'tax_rate', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                />
              </div>

              <div>
                <label className={labelCls}>Shipping Fee ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={storeForm.checkout?.shipping_fee ?? ''}
                  onChange={(e) =>
                    updateStoreGroup('checkout', 'shipping_fee', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                />
              </div>
              <div>
                <label className={labelCls}>Free Shipping Threshold ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={storeForm.checkout?.free_shipping_threshold ?? ''}
                  onChange={(e) =>
                    updateStoreGroup(
                      'checkout',
                      'free_shipping_threshold',
                      e.target.value
                    )
                  }
                  className={inputCls}
                  disabled={storeSaving}
                />
              </div>

              <div>
                <label className={labelCls}>Default Order Status</label>
                <select
                  value={storeForm.order?.default_order_status ?? 'pending'}
                  onChange={(e) =>
                    updateStoreGroup('order', 'default_order_status', e.target.value)
                  }
                  className={inputCls}
                  disabled={storeSaving}
                >
                  <option value="pending">Pending</option>
                  <option value="processing">Processing</option>
                  <option value="shipped">Shipped</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {[
                {
                  group: 'store',
                  key: 'maintenance_mode',
                  title: 'Maintenance Mode',
                  desc: 'Temporarily disable public access to the store.',
                },
                {
                  group: 'checkout',
                  key: 'guest_checkout',
                  title: 'Guest Checkout',
                  desc: 'Allow customers to place orders without an account.',
                },
                {
                  group: 'order',
                  key: 'allow_cancellation',
                  title: 'Allow Cancellation',
                  desc: 'Allow customers to cancel their orders.',
                },
                {
                  group: 'order',
                  key: 'auto_cancel_pending',
                  title: 'Auto Cancel Pending Orders',
                  desc: 'Automatically cancel orders that remain pending.',
                },
              ].map((t) => (
                <div
                  key={`${t.group}.${t.key}`}
                  className="flex items-center justify-between rounded-lg border border-admin-border px-4 py-3 md:col-span-2"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-700">{t.title}</p>
                    <p className="text-xs text-neutral-400">{t.desc}</p>
                  </div>
                  <Toggle
                    value={!!storeForm[t.group]?.[t.key]}
                    onChange={(v) => updateStoreGroup(t.group, t.key, v)}
                    disabled={storeSaving}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={storeSaving}
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {storeSaving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Save Preferences
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
