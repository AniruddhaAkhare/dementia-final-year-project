import React from 'react';
import { useToastStore } from '@/store/toast';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import type { Toast } from '@/types';

const icons: Record<Toast['type'], React.ReactNode> = {
  success: <CheckCircle size={18} className="text-success" />,
  error: <XCircle size={18} className="text-danger" />,
  warning: <AlertTriangle size={18} className="text-warning" />,
  info: <Info size={18} className="text-primary" />,
};

const borders: Record<Toast['type'], string> = {
  success: 'border-l-success',
  error: 'border-l-danger',
  warning: 'border-l-warning',
  info: 'border-l-primary',
};

export const ToastContainer: React.FC = () => {
  const { toasts, remove } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`bg-bg-surface rounded-xl border border-border border-l-4 ${borders[t.type]}
            shadow-xl p-4 flex items-start gap-3 toast-enter pointer-events-auto`}
        >
          <div className="shrink-0 mt-0.5">{icons[t.type]}</div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-semibold text-text-primary">{t.title}</div>
            {t.message && <div className="text-sm text-text-muted mt-0.5">{t.message}</div>}
          </div>
          <button onClick={() => remove(t.id)} className="shrink-0 btn-icon !w-6 !h-6 mt-0.5">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
};
