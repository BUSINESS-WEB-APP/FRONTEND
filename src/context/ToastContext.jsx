import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const cleanMsg = String(message || '').trim();
    if (!cleanMsg) return;
    const id = Date.now() + Math.random();
    setToasts((prev) => {
      // Avoid stacking identical active messages
      const deduped = prev.filter((t) => t.message !== cleanMsg || t.type !== type);
      return [...deduped.slice(-1), { id, message: cleanMsg, type }];
    });
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 z-[120] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-[360px] pointer-events-none">
        {toasts.map((t) => {
          const isError = t.type === 'error';
          const isInfo = t.type === 'info';
          return (
            <div
              key={t.id}
              role="status"
              className="pointer-events-auto relative overflow-hidden flex items-center justify-between gap-3 bg-white/95 backdrop-blur-md text-[#0E0E0E] pl-4 pr-3 py-3 rounded-xl border border-black/10 shadow-[0_16px_40px_-12px_rgba(14,14,14,0.22)] transition-all"
            >
              <span
                aria-hidden="true"
                className={`absolute left-0 top-0 bottom-0 w-1 ${
                  isError ? 'bg-[#8B0E18]' : isInfo ? 'bg-[#0E0E0E]' : 'bg-emerald-600'
                }`}
              />
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    isError
                      ? 'bg-[#8B0E18]/10 text-[#8B0E18]'
                      : isInfo
                      ? 'bg-black/[0.06] text-[#0E0E0E]'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {isError ? (
                    <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2.2} />
                  ) : isInfo ? (
                    <Info className="w-3.5 h-3.5" strokeWidth={2.2} />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2.2} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#71717A] leading-none mb-1">
                    {isError ? 'Notice' : isInfo ? 'Info' : 'Success'}
                  </p>
                  <p className="text-xs font-medium text-[#0E0E0E] leading-snug break-words">
                    {t.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="w-6 h-6 rounded-full flex items-center justify-center text-[#71717A] hover:text-[#0E0E0E] hover:bg-black/5 transition-colors shrink-0 cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
