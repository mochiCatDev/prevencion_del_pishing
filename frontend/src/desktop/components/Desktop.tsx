import { Dock, type DockItem } from "./Dock";
import { Topbar } from "./Topbar";
import { Workspace } from "./Workspace";
import "./Desktop.css";

// TEMPORAL: lista visual para el layout. Procederá del AppRegistry
// (idea.md §9) cuando exista, sin cambiar Topbar/Workspace/Dock.
const DOCK_ITEMS: DockItem[] = [
  { id: "terminal", label: "Terminal" },
  { id: "browser", label: "Navegador" },
  { id: "mail", label: "Correo" },
  { id: "banking", label: "Banco" },
  { id: "settings", label: "Ajustes" },
  { id: "control", label: "Control" },
];

/**
 * Escritorio NOVA OS reutilizable para atacante y víctima (idea.md §10).
 * La configuración por rol llegará en feature/desktop-roles.
 */
export function Desktop() {
  return (
    <div className="desktop">
      <Topbar />
      <Workspace />
      <Dock items={DOCK_ITEMS} />
    </div>
  );
}
