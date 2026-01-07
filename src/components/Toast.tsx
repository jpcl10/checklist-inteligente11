import { useToastStore } from '../store/toastStore';
import { CheckCircle, AlertTriangle, Loader2, Info } from 'lucide-react';

export const ToastContainer = () => {
  const toasts = useToastStore((s) => s.toasts);
  const remove = useToastStore((s) => s.remove);
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2" aria-live="polite">
      {toasts.map((t) => {
        const bg =
          t.type === 'success'
            ? 'border-green-500 bg-green-500/20'
            : t.type === 'error'
              ? 'border-red-500 bg-red-500/20'
              : t.type === 'warning'
                ? 'border-yellow-500 bg-yellow-500/20'
                : 'border-blue-500 bg-blue-500/20';
        const Icon =
          t.type === 'success'
            ? CheckCircle
            : t.type === 'error'
              ? AlertTriangle
              : t.type === 'warning'
                ? AlertTriangle
                : Info;
        const spinner = t.type === 'loading';
        return (
          <div
            key={t.id}
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 backdrop-blur-md text-white ${bg}`}
            role={t.type === 'error' ? 'alert' : 'status'}
          >
            {spinner ? <Loader2 className="animate-spin" size={16} /> : <Icon size={16} />}
            <span className="text-sm">{t.message}</span>
            {!spinner && (
              <button
                onClick={() => remove(t.id)}
                className="ml-auto text-white/80 hover:text-white text-xs"
              >
                Fechar
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};
