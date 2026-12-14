/**
 * Estado de una ventana del escritorio (idea.md §8.2).
 * El contenido de cada ventana es independiente de esta estructura.
 */
export interface WindowState {
  id: string;
  appId: string;
  title: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
}

/** Datos para abrir una ventana nueva. Una app solo se abre una vez (§8.4). */
export interface OpenWindowOptions {
  appId: string;
  title: string;
  width: number;
  height: number;
}

export type WindowPosition = WindowState["position"];
export type WindowSize = WindowState["size"];
