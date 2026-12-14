import {
  faRightFromBracket,
  faTrash,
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
  /** Solo la cuenta admin (mochicatdev) ve el botón de eliminar fondos. */
  canDelete?: boolean;
  onDeleteWallpaper?: (wallpaperId: string) => Promise<void>;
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
  canDelete = false,
  onDeleteWallpaper,
}: SettingsPanelProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteSuccess, setDeleteSuccess] = useState<string | null>(null);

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

  const handleDeleteWallpaper = async (wallpaper: WallpaperOption) => {
    if (!onDeleteWallpaper) return;

    setDeletingId(wallpaper.id);
    setDeleteError(null);
    setDeleteSuccess(null);
    try {
      await onDeleteWallpaper(wallpaper.id);
      setDeleteSuccess(`“${wallpaper.label}” eliminado.`);
    } catch (deleteFailure) {
      setDeleteError(
        deleteFailure instanceof Error
          ? deleteFailure.message
          : "No se pudo eliminar el fondo.",
      );
    } finally {
      setDeletingId(null);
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
                <div key={wallpaper.id} className="wallpaper-option-wrap">
                  <button
                    type="button"
                    className={`wallpaper-option${isSelected ? " is-selected" : ""}`}
                    onClick={() => onSelect(wallpaper.id)}
                    aria-pressed={isSelected}
                    aria-label={`Usar ${wallpaper.label} como fondo de pantalla`}
                  >
                    <img src={wallpaper.url} alt="" loading="lazy" draggable={false} />
                    <span className="wallpaper-option__label">{wallpaper.label}</span>
                  </button>
                  {canDelete &&
                    onDeleteWallpaper &&
                    wallpaper.id.startsWith("uploaded-") && (
                      <button
                        type="button"
                        className="wallpaper-option__delete"
                        disabled={deletingId === wallpaper.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          void handleDeleteWallpaper(wallpaper);
                        }}
                        aria-label={`Eliminar fondo ${wallpaper.label}`}
                        title="Eliminar fondo"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    )}
                </div>
              );
            })}
          </div>

          {deleteError && (
            <p className="settings-upload__error" role="alert">
              {deleteError}
            </p>
          )}
          {deleteSuccess && (
            <p className="settings-upload__success" role="status">
              {deleteSuccess}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
