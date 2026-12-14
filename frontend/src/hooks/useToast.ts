import { useCallback, useState } from "react";

export type ToastType = "info" | "alert" | "success" | "error";

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
  duration?: number;
}

/**
 * Gestión de notificaciones tipo toast (pop-up temporal).
 * Los toasts aparecen con animación suave, duran 5 segundos por defecto
 * y se descartan al hacer clic o al expirar el tiempo.
 */
export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = useCallback(
    (message: string, type: ToastType = "info", duration = 5000) => {
      const id = Math.random().toString(36).slice(2, 11);
      setToasts((prev) => [...prev, { id, type, message, duration }]);

      // Se elimina solo después del tiempo indicado.
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, duration);
    },
    [],
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, show, dismiss };
}
