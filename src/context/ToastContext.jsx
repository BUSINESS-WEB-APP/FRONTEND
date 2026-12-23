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
      <div className="fixed top-5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-6 z-[120] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-[340px] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-[0_14px_34px_-10px_rgba(0,0,0,0.28)] text-xs font-medium leading-snug transition-all ${
              t.type === 'error'
                ? 'bg-[#8B0E18] text-white border-white/15'
                : t.type === 'info'
                ? 'bg-white text-[#0E0E0E] border-black/10'
                : 'bg-[#0E0E0E] text-white border-white/10'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {t.type === 'error' ? (
                <AlertTriangle className="w-4 h-4 shrink-0 text-white" strokeWidth={2} />
              ) : t.type === 'info' ? (
                <Info className="w-4 h-4 shrink-0 text-[#52525B]" strokeWidth={2} />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" strokeWidth={2} />
              )}
              <span className="break-words">{t.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="opacity-65 hover:opacity-100 transition-opacity shrink-0 cursor-pointer p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
