import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "./SettingsPanel.css";

/** Fondo de pantalla seleccionable en Ajustes. */
export interface WallpaperOption {
  id: string;
  url: string;
  label: string;
}

interface SettingsPanelProps {
  wallpapers: WallpaperOption[];
  /** Id del fondo actualmente aplicado. */
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

/**
 * Panel de ajustes (sin ventana por ahora: es flotante sobre el escritorio).
 * Cuando exista el WindowManager, este contenido vivirá dentro de una ventana.
 */
export function SettingsPanel({
  wallpapers,
  selectedId,
  onSelect,
  onClose,
}: SettingsPanelProps) {
  return (
    <section className="settings-panel" role="dialog" aria-label="Ajustes">
      <div className="settings-panel__header">
        <h2>Fondo de pantalla</h2>
        <button
          type="button"
          className="settings-panel__close"
          onClick={onClose}
          aria-label="Cerrar ajustes"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>

      <div className="settings-panel__grid">
        {wallpapers.map((wallpaper) => {
          const isSelected = wallpaper.id === selectedId;
          return (
            <button
              key={wallpaper.id}
              type="button"
              className={`wallpaper-option${isSelected ? " is-selected" : ""}`}
              onClick={() => onSelect(wallpaper.id)}
              aria-pressed={isSelected}
              aria-label={`Usar ${wallpaper.label} como fondo de pantalla`}
            >
              <img src={wallpaper.url} alt="" loading="lazy" draggable={false} />
              <span className="wallpaper-option__label">{wallpaper.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
