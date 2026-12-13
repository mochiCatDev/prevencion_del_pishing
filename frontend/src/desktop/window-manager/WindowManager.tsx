import type { ReactNode } from "react";
import type { WindowPosition, WindowSize, WindowState } from "./types";
import { Window } from "./Window";

interface WindowManagerProps {
  windows: WindowState[];
  /** Contenido de cada ventana, por appId. */
  contentByAppId: Partial<Record<string, ReactNode>>;
  /** Icono opcional de cada ventana, por appId. */
  iconByAppId?: Partial<Record<string, ReactNode>>;
  /** Apps que pintan sus propios controles: se omite su barra de título. */
  hideTitlebarForAppIds?: string[];
  onClose: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onFocus: (id: string) => void;
  onMove: (id: string, position: WindowPosition) => void;
  onResize: (id: string, size: WindowSize) => void;
}

/**
 * Pinta las ventanas abiertas dentro del Workspace.
 * Las minimizadas quedan montadas pero ocultas: conservan su estado.
 */
export function WindowManager({
  windows,
  contentByAppId,
  iconByAppId,
  hideTitlebarForAppIds,
  onClose,
  onMinimize,
  onToggleMaximize,
  onFocus,
  onMove,
  onResize,
}: WindowManagerProps) {
  const maxZIndex = windows.reduce(
    (max, window) => Math.max(max, window.zIndex),
    0,
  );

  return (
    <div className="window-layer">
      {windows.map((windowState) => (
        <Window
          key={windowState.id}
          windowState={windowState}
          isFocused={windowState.zIndex === maxZIndex && !windowState.isMinimized}
          icon={iconByAppId?.[windowState.appId]}
          hideTitlebar={hideTitlebarForAppIds?.includes(windowState.appId)}
          onClose={onClose}
          onMinimize={onMinimize}
          onToggleMaximize={onToggleMaximize}
          onFocus={onFocus}
          onMove={onMove}
          onResize={onResize}
        >
          {contentByAppId[windowState.appId]}
        </Window>
      ))}
    </div>
  );
}
