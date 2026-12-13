import {
  faBuildingColumns,
  faEnvelope,
  faGear,
  faGlobe,
  faSliders,
  faTerminal,
} from "@fortawesome/free-solid-svg-icons";
import { useState } from "react";
import {
  SettingsPanel,
  type WallpaperOption,
} from "../../applications/settings/SettingsPanel";
import { Dock, type DockItem } from "./Dock";
import { Topbar } from "./Topbar";
import { Workspace } from "./Workspace";
import "./Desktop.css";

// TEMPORAL: lista visual para el layout. Procederá del AppRegistry
// (idea.md §9) cuando exista, sin cambiar Topbar/Workspace/Dock.
const DOCK_ITEMS: DockItem[] = [
  { id: "terminal", label: "Terminal", icon: faTerminal },
  { id: "browser", label: "Navegador", icon: faGlobe },
  { id: "mail", label: "Correo", icon: faEnvelope },
  { id: "banking", label: "Banco", icon: faBuildingColumns },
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

/**
 * Escritorio NOVA OS reutilizable para atacante y víctima (idea.md §10).
 * La configuración por rol llegará en feature/desktop-roles.
 * Aquí vive el estado del fondo elegido: Desktop es la única fuente.
 */
export function Desktop() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedWallpaperId, setSelectedWallpaperId] = useState(
    WALLPAPERS[0].id,
  );

  const selectedWallpaper =
    WALLPAPERS.find((wallpaper) => wallpaper.id === selectedWallpaperId) ??
    WALLPAPERS[0];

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
      <Topbar
        onSettingsClick={() => setIsSettingsOpen((open) => !open)}
        settingsExpanded={isSettingsOpen}
      />
      <Workspace />
      <Dock items={DOCK_ITEMS} />
      {isSettingsOpen && (
        <SettingsPanel
          wallpapers={WALLPAPERS}
          selectedId={selectedWallpaperId}
          onSelect={setSelectedWallpaperId}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
}
