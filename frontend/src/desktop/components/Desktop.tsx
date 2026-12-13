import {
  faBug,
  faEnvelope,
  faGear,
  faSliders,
  faTerminal,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useState } from "react";
import { BrowserApp } from "../../applications/browser/BrowserApp";
import {
  SettingsPanel,
  type WallpaperOption,
} from "../../applications/settings/SettingsPanel";
import type { AccountRole, DesktopRole } from "../../services/auth";
import { Dock, type DockItem } from "./Dock";
import { Topbar } from "./Topbar";
import { Workspace } from "./Workspace";
import "./Desktop.css";

// TEMPORAL: lista visual para el layout. Procederá del AppRegistry
// (idea.md §9) cuando exista, sin cambiar Topbar/Workspace/Dock.
const DOCK_ITEMS: DockItem[] = [
  { id: "terminal", label: "Terminal", icon: faTerminal },
  { id: "browser", label: "Bicho Browser", icon: faBug },
  { id: "mail", label: "Correo", icon: faEnvelope },
  // Sin icono de banco: al banco se entra desde el navegador (mi-banco.local).
  { id: "settings", label: "Ajustes", icon: faGear },
  { id: "control", label: "Control", icon: faSliders },
];

const WALLPAPERS: WallpaperOption[] = [
  { id: "arch-090", label: "Fondo 1", url: "https://archimg.cc/assets/090.png" },
  { id: "arch-012", label: "Fondo 2", url: "https://archimg.cc/assets/012.jpg" },
  { id: "arch-135", label: "Fondo 3", url: "https://archimg.cc/assets/135.jpg" },
  { id: "arch-163", label: "Fondo 4", url: "https://archimg.cc/assets/163.jpg" },
  { id: "arch-018", label: "Fondo 5", url: "https://archimg.cc/assets/018.jpg" },
  {
    id: "wallpapercave-14027061",
    label: "Fondo 6",
    url: "https://wallpapercave.com/wp/wp14027061.jpg",
  },
];

/** Clave en localStorage donde se guarda la preferencia de fondo del usuario. */
const WALLPAPER_STORAGE_KEY = "nova-os:wallpaper-id";

/**
 * Lee el fondo guardado en localStorage, si existe y sigue siendo válido.
 * Si no hay nada guardado (o el id ya no está en la lista), fondo por defecto.
 */
function getInitialWallpaperId(): string {
  try {
    const savedId = window.localStorage.getItem(WALLPAPER_STORAGE_KEY);
    const isValid =
      savedId !== null &&
      WALLPAPERS.some((wallpaper) => wallpaper.id === savedId);
    return isValid ? savedId : WALLPAPERS[0].id;
  } catch {
    // localStorage puede no estar disponible (p. ej. modo privado).
    return WALLPAPERS[0].id;
  }
}

/**
 * Escritorio NOVA OS reutilizable para atacante y víctima (idea.md §10).
 * La configuración por rol llegará en feature/desktop-roles.
 * Aquí vive el estado del fondo elegido: Desktop es la única fuente.
 * La elección se persiste en localStorage como preferencia del usuario.
 */
interface DesktopProps {
  username: string;
  accountRole: AccountRole;
  desktopRole: DesktopRole;
  onLogout: () => void;
}

export function Desktop({ username, accountRole, desktopRole, onLogout }: DesktopProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isBrowserOpen, setIsBrowserOpen] = useState(false);
  const [selectedWallpaperId, setSelectedWallpaperId] = useState(
    getInitialWallpaperId,
  );

  // Guarda la preferencia cada vez que cambia el fondo seleccionado.
  useEffect(() => {
    try {
      window.localStorage.setItem(WALLPAPER_STORAGE_KEY, selectedWallpaperId);
    } catch {
      // Sin almacenamiento disponible la app sigue funcionando igual.
    }
  }, [selectedWallpaperId]);

  const selectedWallpaper =
    WALLPAPERS.find((wallpaper) => wallpaper.id === selectedWallpaperId) ??
    WALLPAPERS[0];

  // Por ahora reaccionan «Ajustes» y «Navegador»; el resto abrirá ventanas en su fase.
  const handleDockItemClick = (id: string) => {
    if (id === "settings") {
      setIsSettingsOpen(true);
    } else if (id === "browser") {
      setIsBrowserOpen(true);
    }
  };

  return (
    <div
      className="desktop"
      style={{
        backgroundImage: `linear-gradient(rgba(8, 12, 18, 0.35), rgba(8, 12, 18, 0.5)), url("${selectedWallpaper.url}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <Topbar />
      <Workspace />
      <Dock items={DOCK_ITEMS} onItemClick={handleDockItemClick} />
      {isSettingsOpen && (
        <SettingsPanel
          wallpapers={WALLPAPERS}
          selectedId={selectedWallpaperId}
          onSelect={setSelectedWallpaperId}
          onClose={() => setIsSettingsOpen(false)}
          userName={username}
          userMeta={`${accountRole === "admin" ? "Administrador" : "Usuario"} · ${
            desktopRole === "attacker" ? "Atacante" : "Víctima"
          }`}
          onLogout={onLogout}
        />
      )}
      {isBrowserOpen && <BrowserApp onClose={() => setIsBrowserOpen(false)} />}
    </div>
  );
}
