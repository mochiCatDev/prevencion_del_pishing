import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

/** Item visual del Dock. En fases posteriores vendrá del AppRegistry. */
export interface DockItem {
  id: string;
  label: string;
  icon: IconDefinition;
  isActive?: boolean;
}

interface DockProps {
  items: DockItem[];
  /** Avisa qué icono se pulsó. Abrir/enfocar ventanas llegará con el WindowManager. */
  onItemClick?: (id: string) => void;
}

/**
 * Dock inferior (idea.md §7.6).
 * Avisar al escritorio qué icono se pulsó: Desktop abre o enfoca su ventana.
 */
export function Dock({ items, onItemClick }: DockProps) {
  return (
    <nav className="dock" aria-label="Aplicaciones">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`dock__item${item.isActive ? " is-active" : ""}`}
          title={item.label}
          aria-label={item.label}
          onClick={() => onItemClick?.(item.id)}
        >
          <FontAwesomeIcon icon={item.icon} />
        </button>
      ))}
    </nav>
  );
}
