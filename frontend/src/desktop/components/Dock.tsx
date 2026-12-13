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
}

/**
 * Dock inferior (idea.md §7.6).
 * En esta fase es solo visual: todavía no abre ni enfoca ventanas.
 */
export function Dock({ items }: DockProps) {
  return (
    <nav className="dock" aria-label="Aplicaciones">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className="dock__item"
          title={item.label}
          aria-label={item.label}
        >
          <FontAwesomeIcon icon={item.icon} />
        </button>
      ))}
    </nav>
  );
}
