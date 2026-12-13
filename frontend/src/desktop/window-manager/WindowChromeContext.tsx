import { createContext, type PointerEvent } from "react";

/**
 * Acciones y arrastre de la ventana envolvente, para que una app pueda
 * pintar sus propios controles (p. ej. Bicho Browser los integra en su
 * fila de pestañas) sin duplicar la lógica del Window.
 */
export interface WindowChromeContextValue {
  isMaximized: boolean;
  onMinimizeWindow: () => void;
  onToggleMaximizeWindow: () => void;
  onCloseWindow: () => void;
  handleDragPointerDown: (event: PointerEvent<HTMLElement>) => void;
  handleDragPointerMove: (event: PointerEvent<HTMLElement>) => void;
  handleDragPointerUp: (event: PointerEvent<HTMLElement>) => void;
  handleDragPointerCancel: (event: PointerEvent<HTMLElement>) => void;
}

export const WindowChromeContext =
  createContext<WindowChromeContextValue | null>(null);
