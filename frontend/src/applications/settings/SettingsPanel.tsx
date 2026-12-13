import { faRightFromBracket, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect } from "react";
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
  /** Usuario con sesión iniciada (se muestra en el aside). */
  userName: string;
  /** Etiqueta secundaria del usuario, p. ej. "Administrador · Atacante". */
  userMeta: string;
  onLogout: () => void;
}

/**
 * Ajustes como modal: aside de secciones a la izquierda («Fondos de pantalla»)
 * y el contenido de la sección en el área principal.
 * Cierra con la ×, con Escape o pulsando fuera de la modal.
 * Cuando exista el WindowManager, este contenido vivirá dentro de una ventana.
 */
export function SettingsPanel({
  wallpapers,
  selectedId,
  onSelect,
  onClose,
  userName,
  userMeta,
  onLogout,
}: SettingsPanelProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="settings-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section className="settings-modal" role="dialog" aria-modal="true" aria-label="Ajustes">
        <aside className="settings-aside">
          <div className="settings-aside__user">
            <span className="settings-aside__avatar" aria-hidden="true">
              {userName.charAt(0).toUpperCase()}
            </span>
            <div className="settings-aside__identity">
              <p className="settings-aside__name">{userName}</p>
              <p className="settings-aside__meta">{userMeta}</p>
            </div>
          </div>

          <h2>Ajustes</h2>
          <nav aria-label="Secciones de ajustes">
            <button
              type="button"
              className="settings-aside__item is-active"
              aria-current="page"
            >
              Fondos de pantalla
            </button>
          </nav>

          <button
            type="button"
            className="settings-aside__logout"
            onClick={onLogout}
          >
            <FontAwesomeIcon icon={faRightFromBracket} /> Cerrar sesión
          </button>
        </aside>

        <div className="settings-main">
          <div className="settings-main__header">
            <h3>Fondos de pantalla</h3>
            <button
              type="button"
              className="settings-close"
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
        </div>
      </section>
    </div>
  );
}
