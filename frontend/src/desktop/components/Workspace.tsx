import type { ReactNode } from "react";

interface WorkspaceProps {
  /**
   * Aquí se montará el WindowManager en fases posteriores (idea.md §7.5, §8).
   * Hasta entonces se muestra solo el marcador de posición.
   */
  children?: ReactNode;
}

/** Área principal de trabajo del escritorio. */
export function Workspace({ children }: WorkspaceProps) {
  return (
    <main className="workspace">
      {children ?? <p className="workspace__placeholder">Área de trabajo</p>}
    </main>
  );
}
