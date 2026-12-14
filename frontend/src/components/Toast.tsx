import {
  faCheckCircle,
  faExclamationTriangle,
  faInfoCircle,
  faTimesCircle,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { useEffect } from "react";
import type { Toast, ToastType } from "../hooks/useToast";
import "./Toast.css";

const TYPE_ICONS: Record<ToastType, IconDefinition> = {
  info: faInfoCircle,
  alert: faExclamationTriangle,
  success: faCheckCircle,
  error: faTimesCircle,
};

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

/** Una notificación individual: entra suave, dura 5s, sale suave al hacer clic. */
function ToastItem({ toast, onDismiss }: ToastItemProps) {
  useEffect(() => {
    // Se anima la entrada mediante CSS (clase .toast--enter).
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, toast.duration ?? 5000);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const Icon = TYPE_ICONS[toast.type] ?? "faCircleInfo";

  return (
    <div
      className="toast"
      data-type={toast.type}
      onClick={() => onDismiss(toast.id)}
      role="alert"
      aria-label={toast.message}
    >
      <FontAwesomeIcon icon={Icon} className="toast__icon" />
      <span className="toast__message">{toast.message}</span>
        <button
          type="button"
          className="toast__close"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(toast.id);
          }}
          aria-label="Descartar notificación"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
    </div>
  );
}

interface ToastContainerProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

/** Contenedor de toasts: capa superior de toda la interfaz (z-index 99999). */
export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
