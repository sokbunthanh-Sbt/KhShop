import { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import AccountLayout from './AccountLayout';
import Toast from '../../../components/admin/common/Toast';
import useToast from '../../../hooks/useToast';
import { authService } from '../../../services/authService';
import { validateChangePassword } from '../../../utils/validation';

const emptyPasswordForm = {
  current_password: '',
  new_password: '',
  new_password_confirmation: '',
};

export default function ChangePassword() {
  const [pwdForm, setPwdForm] = useState(emptyPasswordForm);
  const [changingPassword, setChangingPassword] = useState(false);
  const [pwdFieldErrors, setPwdFieldErrors] = useState({});
  const [pwdError, setPwdError] = useState(null);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { toasts, show: showToast, remove } = useToast();

  const handlePwdChange = (name, value) => {
    setPwdForm((f) => ({ ...f, [name]: value }));
    setPwdFieldErrors((e) => ({ ...e, [name]: undefined }));
    setPwdError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = validateChangePassword(pwdForm);
    setPwdFieldErrors(v);
    setPwdError(null);
    if (Object.keys(v).length > 0) return;

    setChangingPassword(true);
    try {
      await authService.changePassword(pwdForm);
      setPwdForm(emptyPasswordForm);
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      showToast('Password changed successfully.');
    } catch (err) {
      const fieldErrs = err?.response?.data?.errors;
      if (fieldErrs) {
        const mapped = {};
        Object.keys(fieldErrs).forEach((k) => {
          mapped[k] = fieldErrs[k][0];
        });
        setPwdFieldErrors(mapped);
      } else {
        setPwdError(err?.response?.data?.message || 'Failed to change password.');
      }
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <AccountLayout>
      <form onSubmit={handleSubmit} className="border border-neutral-200 bg-white p-6 sm:p-8">
        <h2 className="mb-1 text-lg font-bold text-neutral-900">Change Password</h2>
        <p className="mb-5 text-sm text-neutral-500">Update your account password.</p>

        <div className="mx-auto max-w-md space-y-4">
          <div>
            <label htmlFor="current_password" className="label-kh">Current Password</label>
            <div className="relative">
              <input
                id="current_password"
                type={showCurrent ? 'text' : 'password'}
                className="input-kh pr-10"
                value={pwdForm.current_password}
                onChange={(e) => handlePwdChange('current_password', e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black"
                aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              >
                {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {pwdFieldErrors.current_password && (
              <p className="mt-1 text-xs text-accent">{pwdFieldErrors.current_password}</p>
            )}
          </div>

          <div>
            <label htmlFor="new_password" className="label-kh">New Password</label>
            <div className="relative">
              <input
                id="new_password"
                type={showNew ? 'text' : 'password'}
                className="input-kh pr-10"
                value={pwdForm.new_password}
                onChange={(e) => handlePwdChange('new_password', e.target.value)}
                autoComplete="new-password"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowNew((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black"
                aria-label={showNew ? 'Hide new password' : 'Show new password'}
              >
                {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {pwdFieldErrors.new_password && (
              <p className="mt-1 text-xs text-accent">{pwdFieldErrors.new_password}</p>
            )}
          </div>

          <div>
            <label htmlFor="new_password_confirmation" className="label-kh">Confirm New Password</label>
            <div className="relative">
              <input
                id="new_password_confirmation"
                type={showConfirm ? 'text' : 'password'}
                className="input-kh pr-10"
                value={pwdForm.new_password_confirmation}
                onChange={(e) => handlePwdChange('new_password_confirmation', e.target.value)}
                autoComplete="new-password"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-black"
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              >
                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {pwdFieldErrors.new_password_confirmation && (
              <p className="mt-1 text-xs text-accent">{pwdFieldErrors.new_password_confirmation}</p>
            )}
          </div>

          {pwdError && (
            <p className="rounded border border-accent/30 bg-accent/5 px-4 py-3 text-sm text-accent" role="alert">
              {pwdError}
            </p>
          )}

          <button
            type="submit"
            disabled={changingPassword}
            className="btn-primary flex items-center gap-2"
          >
            {changingPassword ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Changing…
              </>
            ) : (
              'Change Password'
            )}
          </button>
        </div>
      </form>

      <Toast toasts={toasts} onRemove={remove} />
    </AccountLayout>
  );
}
