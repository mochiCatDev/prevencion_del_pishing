import {
  faRightFromBracket,
  faUpload,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type ChangeEvent } from "react";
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
  /** Usuario con sesión iniciada (se muestra en el aside). */
  userName: string;
  /** Etiqueta secundaria del usuario, p. ej. "Administrador · Atacante". */
  userMeta: string;
  onLogout: () => void;
  /** Solo el atacante puede subir fondos nuevos al servidor. */
  canUpload?: boolean;
  onUploadWallpaper?: (file: File) => Promise<void>;
}

/**
 * Contenido de la ventana de Ajustes: aside de secciones a la izquierda
 * («Fondos de pantalla») y el contenido de la sección en el área principal.
 * El cierre/minimizado lo aporta el marco de la ventana (Window).
 */
export function SettingsPanel({
  wallpapers,
  selectedId,
  onSelect,
  userName,
  userMeta,
  onLogout,
  canUpload = false,
  onUploadWallpaper,
}: SettingsPanelProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const handleUploadChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !onUploadWallpaper) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    try {
      await onUploadWallpaper(file);
      setUploadSuccess("Fondo subido y aplicado.");
    } catch (uploadFailure) {
      setUploadError(
        uploadFailure instanceof Error
          ? uploadFailure.message
          : "No se pudo subir el fondo.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="settings-content">
      <div className="settings-layout">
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

          {canUpload && onUploadWallpaper && (
            <div className="settings-upload">
              <label
                className={`settings-upload__button${isUploading ? " is-disabled" : ""}`}
              >
                <FontAwesomeIcon icon={faUpload} />
                <span>{isUploading ? "Subiendo…" : "Subir fondo"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                  onChange={handleUploadChange}
                  disabled={isUploading}
                  aria-label="Subir una imagen nueva como fondo de pantalla"
                  hidden
                />
              </label>
              {uploadError && (
                <p className="settings-upload__error" role="alert">
                  {uploadError}
                </p>
              )}
              {uploadSuccess && (
                <p className="settings-upload__success" role="status">
                  {uploadSuccess}
                </p>
              )}
            </div>
          )}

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
      </div>
    </div>
  );
}
