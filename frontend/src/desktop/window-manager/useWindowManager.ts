import { useRef, useState } from "react";
import type {
  OpenWindowOptions,
  WindowPosition,
  WindowSize,
  WindowState,
} from "./types";

interface WindowBounds {
  position: WindowPosition;
  size: WindowSize;
}

/**
 * Estado y operaciones del gestor de ventanas (idea.md §8.3).
 * Reglas: una sola ventana por aplicación, la seleccionada va al frente
 * (zIndex creciente) y al restaurar se recuperan posición y tamaño previos.
 */
export function useWindowManager() {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const nextZIndexRef = useRef(10);
  const previousBoundsRef = useRef<Record<string, WindowBounds>>({});

  const bringToFront = (): number => {
    nextZIndexRef.current += 1;
    return nextZIndexRef.current;
  };

  /** Abre la ventana; si ya existe, la enfoca y la restaura si estaba minimizada. */
  const openWindow = ({ appId, title, width, height }: OpenWindowOptions) => {
    const existingWindow = windows.find((window) => window.appId === appId);
    if (existingWindow) {
      focusWindow(existingWindow.id);
      return;
    }

    const clampedWidth = Math.min(width, window.innerWidth - 32);
    const clampedHeight = Math.min(height, window.innerHeight - 140);
    // Cascada: cada ventana nueva nace desplazada para verse escalonada.
    const cascadeOffset = (windows.length % 6) * 28;
    const centeredX = Math.max(16, (window.innerWidth - clampedWidth) / 2);
    const newWindow: WindowState = {
      id: appId,
      appId,
      title,
      position: {
        x: Math.min(
          centeredX + cascadeOffset,
          Math.max(16, window.innerWidth - clampedWidth - 16),
        ),
        y: Math.min(
          64 + cascadeOffset,
          Math.max(16, window.innerHeight - clampedHeight - 120),
        ),
      },
      size: { width: clampedWidth, height: clampedHeight },
      zIndex: bringToFront(),
      isMinimized: false,
      isMaximized: false,
    };
    setWindows((previous) => [...previous, newWindow]);
  };

  const closeWindow = (id: string) => {
    setWindows((previous) => previous.filter((window) => window.id !== id));
    delete previousBoundsRef.current[id];
  };

  const focusWindow = (id: string) => {
    const zIndex = bringToFront();
    setWindows((previous) =>
      previous.map((window) =>
        window.id === id
          ? { ...window, zIndex, isMinimized: false }
          : window,
      ),
    );
  };

  const minimizeWindow = (id: string) => {
    setWindows((previous) =>
      previous.map((window) =>
        window.id === id ? { ...window, isMinimized: true } : window,
      ),
    );
  };

  /** Maximiza guardando los límites actuales; al restaurar los recupera. */
  const toggleMaximizeWindow = (id: string) => {
    const target = windows.find((window) => window.id === id);
    if (!target) return;

    const zIndex = bringToFront();
    if (!target.isMaximized) {
      previousBoundsRef.current[id] = {
        position: target.position,
        size: target.size,
      };
      setWindows((previous) =>
        previous.map((window) =>
          window.id === id
            ? { ...window, isMaximized: true, isMinimized: false, zIndex }
            : window,
        ),
      );
      return;
    }

    const previousBounds = previousBoundsRef.current[id];
    setWindows((previous) =>
      previous.map((window) =>
        window.id === id
          ? {
              ...window,
              isMaximized: false,
              isMinimized: false,
              zIndex,
              position: previousBounds?.position ?? window.position,
              size: previousBounds?.size ?? window.size,
            }
          : window,
      ),
    );
  };

  const moveWindow = (id: string, position: WindowPosition) => {
    setWindows((previous) =>
      previous.map((window) =>
        window.id === id ? { ...window, position } : window,
      ),
    );
  };

  const resizeWindow = (id: string, size: WindowSize) => {
    setWindows((previous) =>
      previous.map((window) =>
        window.id === id ? { ...window, size } : window,
      ),
    );
  };

  const getWindowByAppId = (appId: string) =>
    windows.find((window) => window.appId === appId);

  return {
    windows,
    openWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    moveWindow,
    resizeWindow,
    getWindowByAppId,
  };
}
