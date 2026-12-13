/** Item visual del Dock. En fases posteriores vendrá del AppRegistry. */
export interface DockItem {
  id: string;
  label: string;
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
          {/* Placeholder: el icono real llegará con Lucide en feature/dock */}
          {item.label.charAt(0)}
        </button>
      ))}
    </nav>
  );
}
