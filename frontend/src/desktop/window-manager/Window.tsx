import {
  faCompress,
  faExpand,
  faMinus,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRef, type PointerEvent, type ReactNode } from "react";
import type { WindowPosition, WindowSize, WindowState } from "./types";
import {
  WindowChromeContext,
  type WindowChromeContextValue,
} from "./WindowChromeContext";
import "./Window.css";

interface DragState {
  startClientX: number;
  startClientY: number;
  startPosition: WindowPosition;
  workspaceWidth: number;
  workspaceHeight: number;
}

type ResizeMode = "width" | "height" | "both";

interface ResizeState {
  mode: ResizeMode;
  startClientX: number;
  startClientY: number;
  startSize: WindowSize;
  maxWidth: number;
  maxHeight: number;
}

interface WindowProps {
  windowState: WindowState;
  isFocused: boolean;
  icon?: ReactNode;
  /** Si la app pinta sus propios controles, se omite la barra de título. */
  hideTitlebar?: boolean;
  onClose: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onFocus: (id: string) => void;
  onMove: (id: string, position: WindowPosition) => void;
  onResize: (id: string, size: WindowSize) => void;
  children?: ReactNode;
}

const MIN_WIDTH = 320;
const MIN_HEIGHT = 220;
const TITLEBAR_HEIGHT = 42;
// Deja siempre visibles 80px de la barra de título al arrastrar.
const MIN_VISIBLE_TITLEBAR = 80;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Marco visual de una ventana (idea.md §8): barra de título arrastrable
 * con minimizar/maximizar/cerrar y tirador de redimensión en la esquina.
 * El contenido es independiente de esta estructura.
 */
export function Window({
  windowState,
  isFocused,
  icon,
  hideTitlebar = false,
  onClose,
  onMinimize,
  onToggleMaximize,
  onFocus,
  onMove,
  onResize,
  children,
}: WindowProps) {
  const dragRef = useRef<DragState | null>(null);
  const resizeRef = useRef<ResizeState | null>(null);
  const { id, title, position, size, zIndex, isMinimized, isMaximized } =
    windowState;

  const handleTitlePointerDown = (event: PointerEvent<HTMLElement>) => {
    if (isMaximized) return;
    if ((event.target as HTMLElement).closest("button")) return;

    const workspace = event.currentTarget.closest(".window-layer");
    const rect = workspace?.getBoundingClientRect();
    if (!rect) return;

    dragRef.current = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPosition: position,
      workspaceWidth: rect.width,
      workspaceHeight: rect.height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleTitlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;

    const deltaX = event.clientX - drag.startClientX;
    const deltaY = event.clientY - drag.startClientY;
    onMove(id, {
      x: clamp(
        drag.startPosition.x + deltaX,
        0,
        Math.max(0, drag.workspaceWidth - MIN_VISIBLE_TITLEBAR),
      ),
      y: clamp(
        drag.startPosition.y + deltaY,
        0,
        Math.max(0, drag.workspaceHeight - TITLEBAR_HEIGHT),
      ),
    });
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const startResize = (event: PointerEvent<HTMLElement>, mode: ResizeMode) => {
    if (isMaximized) return;
    event.stopPropagation();

    const workspace = event.currentTarget.closest(".window-layer");
    const rect = workspace?.getBoundingClientRect();
    if (!rect) return;

    resizeRef.current = {
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startSize: size,
      maxWidth: Math.max(MIN_WIDTH, rect.width - position.x),
      maxHeight: Math.max(MIN_HEIGHT, rect.height - position.y),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleResizeWidthPointerDown = (event: PointerEvent<HTMLElement>) =>
    startResize(event, "width");
  const handleResizeHeightPointerDown = (event: PointerEvent<HTMLElement>) =>
    startResize(event, "height");
  const handleResizeBothPointerDown = (event: PointerEvent<HTMLElement>) =>
    startResize(event, "both");

  const handleResizePointerMove = (event: PointerEvent<HTMLElement>) => {
    const resize = resizeRef.current;
    if (!resize) return;

    onResize(id, {
      width:
        resize.mode === "height"
          ? resize.startSize.width
          : clamp(
              resize.startSize.width + (event.clientX - resize.startClientX),
              MIN_WIDTH,
              resize.maxWidth,
            ),
      height:
        resize.mode === "width"
          ? resize.startSize.height
          : clamp(
              resize.startSize.height + (event.clientY - resize.startClientY),
              MIN_HEIGHT,
              resize.maxHeight,
            ),
    });
  };

  const endResize = (event: PointerEvent<HTMLElement>) => {
    resizeRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const windowChromeContext: WindowChromeContextValue = {
    isMaximized,
    onMinimizeWindow: () => onMinimize(id),
    onToggleMaximizeWindow: () => onToggleMaximize(id),
    onCloseWindow: () => onClose(id),
    handleDragPointerDown: handleTitlePointerDown,
    handleDragPointerMove: handleTitlePointerMove,
    handleDragPointerUp: endDrag,
    handleDragPointerCancel: endDrag,
  };

  return (
    <section
      className={`window${isFocused ? " is-focused" : ""}${isMaximized ? " is-maximized" : ""}`}
      aria-label={title}
      style={{
        display: isMinimized ? "none" : undefined,
        left: isMaximized ? undefined : position.x,
        top: isMaximized ? undefined : position.y,
        width: isMaximized ? undefined : size.width,
        height: isMaximized ? undefined : size.height,
        zIndex,
      }}
      onPointerDown={() => {
        if (!isFocused) onFocus(id);
      }}
    >
      {!hideTitlebar && (
        <header
          className="window__titlebar"
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={(event) => {
          if (!(event.target as HTMLElement).closest("button")) {
            onToggleMaximize(id);
          }
        }}
      >
        {icon && (
          <span className="window__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="window__title">{title}</span>
        <button
          type="button"
          className="window__action"
          onClick={() => onMinimize(id)}
          aria-label={`Minimizar ${title}`}
        >
          <FontAwesomeIcon icon={faMinus} />
        </button>
        <button
          type="button"
          className="window__action"
          onClick={() => onToggleMaximize(id)}
          aria-label={isMaximized ? `Restaurar ${title}` : `Maximizar ${title}`}
        >
          <FontAwesomeIcon icon={isMaximized ? faCompress : faExpand} />
        </button>
        <button
          type="button"
          className="window__action window__action--close"
          onClick={() => onClose(id)}
          aria-label={`Cerrar ${title}`}
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
        </header>
      )}

      <WindowChromeContext.Provider value={windowChromeContext}>
        <div className="window__content">{children}</div>
      </WindowChromeContext.Provider>

      {!isMaximized && (
        <>
          <div
            className="window__resize window__resize--right"
            aria-hidden="true"
            onPointerDown={handleResizeWidthPointerDown}
            onPointerMove={handleResizePointerMove}
            onPointerUp={endResize}
            onPointerCancel={endResize}
          />
          <div
            className="window__resize window__resize--bottom"
            aria-hidden="true"
            onPointerDown={handleResizeHeightPointerDown}
            onPointerMove={handleResizePointerMove}
            onPointerUp={endResize}
            onPointerCancel={endResize}
          />
          <div
            className="window__resize window__resize--corner"
            aria-hidden="true"
            onPointerDown={handleResizeBothPointerDown}
            onPointerMove={handleResizePointerMove}
            onPointerUp={endResize}
            onPointerCancel={endResize}
          />
        </>
      )}
    </section>
  );
}
