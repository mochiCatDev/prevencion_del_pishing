import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

/** Item visual del Dock. En fases posteriores vendrá del AppRegistry. */
export interface DockItem {
  id: string;
  label: string;
  icon: IconDefinition;
}

interface DockProps {
  items: DockItem[];
  /** Avisa qué icono se pulsó. Abrir/enfocar ventanas llegará con el WindowManager. */
  onItemClick?: (id: string) => void;
}

/**
 * Dock inferior (idea.md §7.6).
 * Por ahora solo reacciona «Ajustes» (abre su modal desde Desktop);
 * el resto de iconos no abre nada todavía.
 */
export function Dock({ items, onItemClick }: DockProps) {
  return (
    <nav className="dock" aria-label="Aplicaciones">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className="dock__item"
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
