import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import AdminButton from './AdminButton';
import useToast from '../../../hooks/useToast';
import Toast from './Toast';

/**
 * Export PDF button shared by admin report pages.
 * Reuses AdminButton + useToast; disables itself while exporting.
 */
export default function ExportPdfButton({
  onExport,
  successMessage = 'PDF downloaded',
  errorMessage = 'Failed to export PDF.',
  disabled = false,
  children = 'Export PDF',
  className = '',
}) {
  const [exporting, setExporting] = useState(false);
  const { toasts, show, remove } = useToast();

  const handleClick = async () => {
    if (exporting || disabled) return;
    setExporting(true);
    try {
      await onExport();
      show(successMessage);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        (typeof err?.message === 'string' && err.message !== 'Network Error'
          ? err.message
          : errorMessage);
      show(message || errorMessage, { duration: 5000 });
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <AdminButton
        type="button"
        variant="secondary"
        size="sm"
        className={className}
        disabled={exporting || disabled}
        onClick={handleClick}
      >
        {exporting ? (
          <Loader2 size={14} className="animate-spin" aria-hidden="true" />
        ) : (
          <Download size={14} aria-hidden="true" />
        )}
        {exporting ? 'Exporting…' : children}
      </AdminButton>
      <Toast toasts={toasts} onRemove={remove} />
    </>
  );
}
