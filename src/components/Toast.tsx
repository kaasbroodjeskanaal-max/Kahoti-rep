import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  showConfirm: (options: ConfirmDialogOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

// Global fallback handler for outside React context usage
let globalShowToast: ((message: string, type?: ToastType, duration?: number) => void) | null = null;
let globalShowConfirm: ((options: ConfirmDialogOptions) => void) | null = null;

export const toast = {
  success: (msg: string, duration?: number) => globalShowToast?.(msg, "success", duration),
  error: (msg: string, duration?: number) => globalShowToast?.(msg, "error", duration),
  warning: (msg: string, duration?: number) => globalShowToast?.(msg, "warning", duration),
  info: (msg: string, duration?: number) => globalShowToast?.(msg, "info", duration),
  confirm: (options: ConfirmDialogOptions) => globalShowConfirm?.(options),
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = "info", duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastItem = { id, message, type, duration };

    setToasts((prev) => [...prev.slice(-4), newToast]); // keep max 5 toasts

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  const showConfirm = useCallback((options: ConfirmDialogOptions) => {
    setConfirmDialog(options);
  }, []);

  globalShowToast = showToast;
  globalShowConfirm = showConfirm;

  return (
    <ToastContext.Provider value={{ showToast, showConfirm }}>
      {children}

      {/* Floating Toast Container */}
      <div className="fixed top-5 right-5 z-[99999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((item) => {
            const styles = {
              success: "bg-slate-950/95 border-emerald-500/50 text-emerald-200 shadow-emerald-950/50",
              error: "bg-slate-950/95 border-rose-500/50 text-rose-200 shadow-rose-950/50",
              warning: "bg-slate-950/95 border-amber-500/50 text-amber-200 shadow-amber-950/50",
              info: "bg-slate-950/95 border-sky-500/50 text-sky-200 shadow-sky-950/50",
            }[item.type];

            const icons = {
              success: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />,
              error: <XCircle className="w-5 h-5 text-rose-400 shrink-0" />,
              warning: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
              info: <Info className="w-5 h-5 text-sky-400 shrink-0" />,
            }[item.type];

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.9 }}
                transition={{ duration: 0.2 }}
                className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-lg ${styles}`}
              >
                {icons}
                <div className="flex-1 text-xs font-semibold leading-relaxed pt-0.5 text-slate-100">
                  {item.message}
                </div>
                <button
                  onClick={() => removeToast(item.id)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Confirmation Modal (Replaces browser window.confirm) */}
      <AnimatePresence>
        {confirmDialog && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-950/85">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 10 }}
              className="w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-3xl p-6 shadow-2xl space-y-4 text-center relative overflow-hidden"
            >
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center text-2xl shadow-inner">
                {confirmDialog.isDestructive ? <AlertTriangle className="w-7 h-7 text-rose-400" /> : <Info className="w-7 h-7 text-amber-400" />}
              </div>

              <div className="space-y-1.5">
                <h3 className="text-xl font-bold font-display text-white">
                  {confirmDialog.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                  {confirmDialog.message}
                </p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={isConfirmLoading}
                  onClick={() => {
                    confirmDialog.onCancel?.();
                    setConfirmDialog(null);
                  }}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs transition cursor-pointer"
                >
                  {confirmDialog.cancelText || "Annuleren"}
                </button>
                <button
                  type="button"
                  disabled={isConfirmLoading}
                  onClick={async () => {
                    try {
                      setIsConfirmLoading(true);
                      await confirmDialog.onConfirm();
                    } finally {
                      setIsConfirmLoading(false);
                      setConfirmDialog(null);
                    }
                  }}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs transition cursor-pointer shadow-lg ${
                    confirmDialog.isDestructive
                      ? "bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40"
                      : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-950/40"
                  }`}
                >
                  {confirmDialog.confirmText || "Bevestigen"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      showToast: (msg: string, type?: ToastType) => toast[type || "info"](msg),
      showConfirm: (opts: ConfirmDialogOptions) => toast.confirm(opts),
    };
  }
  return ctx;
}
