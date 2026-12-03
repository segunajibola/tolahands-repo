"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastItem = { id: number; ok: boolean; message: string };
type Notify = (result: { ok: boolean; message: string }) => void;

const ToastContext = createContext<Notify>(() => undefined);

/** Success / error notifications for the admin dashboard. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setItems((list) => list.filter((item) => item.id !== id)), []);

  const notify = useCallback<Notify>(
    ({ ok, message }) => {
      const id = Date.now() + Math.random();
      setItems((list) => [...list.slice(-3), { id, ok, message }]);
      window.setTimeout(() => dismiss(id), ok ? 4000 : 8000);
    },
    [dismiss],
  );

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:px-6"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role={item.ok ? "status" : "alert"}
            className={cn(
              "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-white px-4 py-3 font-sans text-sm shadow-lg",
              item.ok ? "border-emerald-200 text-emerald-900" : "border-red-200 text-red-900",
            )}
          >
            {item.ok ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
            ) : (
              <XCircle size={18} className="mt-0.5 shrink-0 text-red-600" />
            )}
            <span className="flex-1">{item.message}</span>
            <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss" className="text-current/60">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
