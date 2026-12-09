import { useEffect, useState } from 'react';
import { AlertTriangle, X, ShieldAlert } from 'lucide-react';

export default function ConfirmDialog({
  open,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger', // 'danger' | 'primary'
  inputConfig = null, // optional { label, placeholder, defaultValue, required }
  loading = false,
  onConfirm,
  onCancel,
}) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (open) {
      setInputValue(inputConfig?.defaultValue || '');
    }
  }, [open, inputConfig?.defaultValue]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDanger = variant === 'danger';

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputConfig) {
      onConfirm?.(inputValue.trim());
    } else {
      onConfirm?.();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={() => !loading && onCancel?.()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-black/15 shadow-2xl w-full max-w-md overflow-hidden"
      >
        {/* Top Accent Strip */}
        <div className="h-1 w-full bg-[#171717]" />

        <div className="p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-10 h-10 flex items-center justify-center shrink-0 border ${
                isDanger
                  ? 'bg-red-50 text-[#991B1B] border-red-200'
                  : 'bg-[#171717] text-[#C6B69A] border-[#171717]'
              }`}
            >
              {isDanger ? <AlertTriangle className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#777777]">
                {isDanger ? 'Destructive Action' : 'Action Confirmation'}
              </p>
              <h2
                id="confirm-dialog-title"
                className="font-display text-lg font-extrabold text-[#171717] mt-0.5"
              >
                {title}
              </h2>
              <p className="text-xs sm:text-sm text-[#333333] mt-2 leading-relaxed">{message}</p>
            </div>

            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              aria-label="Close dialog"
              className="text-[#777777] hover:text-[#171717] p-1 -mr-1 -mt-1 min-w-[36px] min-h-[36px] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {inputConfig && (
            <div className="mt-4 pt-4 border-t border-black/10">
              {inputConfig.label && (
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#333333] mb-1.5">
                  {inputConfig.label}
                </label>
              )}
              <textarea
                rows={2}
                autoFocus
                required={inputConfig.required}
                placeholder={inputConfig.placeholder || ''}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full border border-black/20 bg-[#F5F5F0]/50 px-3 py-2 text-xs text-[#171717] focus:bg-white focus:border-[#171717] focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="bg-[#F5F5F0] border-t border-black/10 px-5 sm:px-6 py-3.5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="min-h-[40px] border border-black/20 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#171717] hover:bg-black/5 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`min-h-[40px] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors cursor-pointer disabled:opacity-60 ${
              isDanger
                ? 'bg-[#991B1B] hover:bg-[#7F1D1D]'
                : 'bg-[#171717] hover:bg-[#333333]'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
