import type { ReactNode } from "react";

interface WorkspaceProps {
  /**
   * Aquí se montará el WindowManager en fases posteriores (idea.md §7.5, §8).
   * Hasta entonces el área se muestra vacía.
   */
  children?: ReactNode;
}

/** Área principal de trabajo del escritorio. */
export function Workspace({ children }: WorkspaceProps) {
  return (
    <main className="workspace">{children}</main>
  );
}
