import {
  faBug,
  faEnvelope,
  faGear,
  faSliders,
  faTerminal,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import { BrowserApp } from "../../applications/browser/BrowserApp";
import { ControlApp } from "../../applications/control/ControlApp";
import { MailApp } from "../../applications/mail/MailApp";
import { TerminalApp } from "../../applications/terminal/TerminalApp";
import {
  SettingsPanel,
  type WallpaperOption,
} from "../../applications/settings/SettingsPanel";
import type { AccountRole, DesktopRole } from "../../services/auth";
import {
  deleteUploadedWallpaper,
  listUploadedWallpapers,
  uploadWallpaper,
  type UploadedWallpaper,
} from "../../services/wallpapers";
import { connectSocket, disconnectSocket, getSocket } from "../../services/socket";
import { useToast } from "../../hooks/useToast";
import { useNotificationSound } from "../../hooks/useNotificationSound";
import { ToastContainer } from "../../components/Toast";
import { useWindowManager } from "../window-manager/useWindowManager";
import { WindowManager } from "../window-manager/WindowManager";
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
  // Carpeta local del proyecto: frontend/public/fondos_de_pantalla/
  { id: "local-7", label: "Fondo local", url: "/fondos_de_pantalla/7.jpeg" },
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
      (WALLPAPERS.some((wallpaper) => wallpaper.id === savedId) ||
        // Los subidos se validan al cargar la lista; se acepta el id guardado.
        savedId.startsWith("uploaded-"));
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
  sessionToken: string;
  onLogout: () => void;
}

export function Desktop({
  username,
  accountRole,
  desktopRole,
  sessionToken,
  onLogout,
}: DesktopProps) {
  const {
    windows,
    openWindow,
    closeWindow,
    focusWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    moveWindow,
    resizeWindow,
    getWindowByAppId,
  } = useWindowManager();
  const [selectedWallpaperId, setSelectedWallpaperId] = useState(
    getInitialWallpaperId,
  );
  const [uploadedWallpapers, setUploadedWallpapers] = useState<
    UploadedWallpaper[]
  >([]);
  // Identidad ficticia que usa el atacante al enviar correos (suplantación).
  // null = usa el nombre de usuario real de la sesión.
  const [alias, setAlias] = useState<string | null>(null);

  // Carga los fondos guardados en el backend (los subidos por el atacante).
  useEffect(() => {
    if (!sessionToken) return;
    let cancelled = false;

    listUploadedWallpapers(sessionToken)
      .then((items) => {
        if (!cancelled) setUploadedWallpapers(items);
      })
      .catch(() => {
        // Sin lista del servidor, la selección local sigue funcionando.
      });

    return () => {
      cancelled = true;
    };
  }, [sessionToken]);

  const { toasts, show, dismiss } = useToast();
  const { play: playNotificationSound } = useNotificationSound();

  // Conecta al backend de tiempo real con el token de sesión y muestra
  // notificaciones cuando llegan acontecimientos de la simulación.
  useEffect(() => {
    if (!sessionToken) return;
    connectSocket(sessionToken);

    const s = getSocket();
    if (!s) return;

    // Tipo mínimo para los eventos personalizados de la simulación,
    // evitando depender de los eventos incorporados de socket.io-client.
    interface SimSocket {
      on: (
        event: string,
        listener: (data: Record<string, unknown>) => void,
      ) => void;
      off: (
        event: string,
        listener: (data: Record<string, unknown>) => void,
      ) => void;
    }
    const simSocket = s as unknown as SimSocket;

    const handleEvent = (data: Record<string, unknown>) => {
      const event = data.event;
      const message = data.message;
      const from = data.from;
      switch (event) {
        case "mail:received": {
          const fromStr = String(from ?? "desconocido");
          const subjectStr = String(message ?? "");
          show(`Nuevo correo de ${fromStr}: ${subjectStr}`, "info");
          playNotificationSound();
          break;
        }
        case "simulation:alert":
          show(String(message ?? "Alerta de seguridad"), "alert");
          break;
        case "simulation:started":
          show("La simulación ha iniciado", "info");
          break;
        case "simulation:completed":
          show("La simulación ha finalizado", "success");
          break;
        case "bank:transfer":
          show(String(message ?? "Transferencia realizada"), "alert");
          playNotificationSound();
          break;
        case "simulation:event":
          show(String(message ?? "Nuevo acontecimiento"), "info");
          break;
        default:
          break;
      }
    };

    simSocket.on("simulation:event", handleEvent);
    simSocket.on("mail:received", handleEvent);
    simSocket.on("simulation:alert", handleEvent);
    simSocket.on("simulation:started", handleEvent);
    simSocket.on("simulation:completed", handleEvent);
    simSocket.on("bank:transfer", handleEvent);

    return () => {
      simSocket.off("simulation:event", handleEvent);
      simSocket.off("mail:received", handleEvent);
      simSocket.off("simulation:alert", handleEvent);
      simSocket.off("simulation:started", handleEvent);
      simSocket.off("simulation:completed", handleEvent);
      simSocket.off("bank:transfer", handleEvent);
    };
  }, [sessionToken, show, playNotificationSound]);

  // Desconecta al desmontar el escritorio.
  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, []);

  const allWallpapers = [...WALLPAPERS, ...uploadedWallpapers];

  const handleUploadWallpaper = async (file: File) => {
    const uploaded = await uploadWallpaper(sessionToken, file);
    setUploadedWallpapers((previous) => [...previous, uploaded]);
    setSelectedWallpaperId(uploaded.id);
  };

  const handleDeleteWallpaper = async (wallpaperId: string) => {
    await deleteUploadedWallpaper(sessionToken, wallpaperId);
    setUploadedWallpapers((previous) =>
      previous.filter((wallpaper) => wallpaper.id !== wallpaperId),
    );
    if (selectedWallpaperId === wallpaperId) {
      setSelectedWallpaperId(WALLPAPERS[0].id);
    }
  };

  // Guarda la preferencia cada vez que cambia el fondo seleccionado.
  useEffect(() => {
    try {
      window.localStorage.setItem(WALLPAPER_STORAGE_KEY, selectedWallpaperId);
    } catch {
      // Sin almacenamiento disponible la app sigue funcionando igual.
    }
  }, [selectedWallpaperId]);

  const selectedWallpaper =
    allWallpapers.find((wallpaper) => wallpaper.id === selectedWallpaperId) ??
    allWallpapers[0];

  // El invitado entra como víctima, pero solo puede usar el navegador,
  // ver las diapositivas del Panel de control (sin modo Control) y
  // elegir fondo en Ajustes, igual que la víctima normal.
  const isGuest = username === "invitado";

  // El Dock abre la ventana de la app o enfoca/restaura la que ya existe.
  // Tienen ventana: Ajustes, Bicho Browser, Correo y, solo atacante,
  // Terminal y Panel de control.
  const handleDockItemClick = (id: string) => {
    if (id === "settings") {
      openWindow({ appId: "settings", title: "Ajustes", width: 760, height: 480 });
    } else if (id === "browser") {
      openWindow({
        appId: "browser",
        title: "Bicho Browser",
        width: 1120,
        height: 700,
      });
    } else if (id === "terminal" && desktopRole === "attacker") {
      openWindow({ appId: "terminal", title: "Terminal", width: 720, height: 460 });
    } else if (id === "mail" && !isGuest) {
      openWindow({ appId: "mail", title: "Correo", width: 980, height: 620 });
    } else if (id === "control" && (desktopRole === "attacker" || isGuest)) {
      openWindow({
        appId: "control",
        title: "Panel de control",
        width: 940,
        height: 640,
      });
    }
  };

  // Terminal y Panel de control son exclusivos del atacante:
  // a la víctima ni siquiera le aparecen en el Dock.
  // El invitado solo ve el navegador, el Panel (diapositivas) y Ajustes.
  const attackerOnlyAppIds = new Set(["terminal", "control"]);
  const visibleDockItems = DOCK_ITEMS.filter((item) => {
    if (isGuest)
      return (
        item.id === "browser" || item.id === "control" || item.id === "settings"
      );
    return !attackerOnlyAppIds.has(item.id) || desktopRole === "attacker";
  });
  const dockItemsWithActiveState = visibleDockItems.map((item) => ({
    ...item,
    isActive: getWindowByAppId(item.id) !== undefined,
  }));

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
      {/* Capa sobre todo el escritorio: las ventanas no se recortan en los paneles. */}
      <WindowManager
          windows={windows}
          contentByAppId={{
            settings: (
              <SettingsPanel
                wallpapers={allWallpapers}
                selectedId={selectedWallpaperId}
                onSelect={setSelectedWallpaperId}
                canUpload={desktopRole === "attacker"}
                onUploadWallpaper={handleUploadWallpaper}
                canDelete={accountRole === "admin"}
                onDeleteWallpaper={handleDeleteWallpaper}
                userName={username}
                userMeta={`${accountRole === "admin" ? "Administrador" : "Usuario"} · ${
                  desktopRole === "attacker" ? "Atacante" : "Víctima"
                }`}
                onLogout={onLogout}
              />
            ),
            browser: <BrowserApp onCloseWindow={() => closeWindow("browser")} />,
            terminal: (
              <TerminalApp
                username={username}
                alias={alias}
                onAliasChange={setAlias}
                sessionToken={sessionToken}
                onCloseWindow={() => closeWindow("terminal")}
              />
            ),
            mail: (
              <MailApp
                username={username}
                displayName={alias ?? username}
                desktopRole={desktopRole}
                socket={getSocket()}
                sessionToken={sessionToken}
              />
            ),
            control: (
              <ControlApp
                username={username}
                accountRole={accountRole}
                onOpenApp={handleDockItemClick}
                sessionToken={sessionToken}
                slidesOnly={isGuest}
              />
            ),
          }}
          iconByAppId={{
            settings: <FontAwesomeIcon icon={faGear} />,
            browser: <FontAwesomeIcon icon={faBug} />,
            terminal: <FontAwesomeIcon icon={faTerminal} />,
            mail: <FontAwesomeIcon icon={faEnvelope} />,
            control: <FontAwesomeIcon icon={faSliders} />,
          }}
          hideTitlebarForAppIds={["browser"]}
          onClose={closeWindow}
          onMinimize={minimizeWindow}
          onToggleMaximize={toggleMaximizeWindow}
          onFocus={focusWindow}
          onMove={moveWindow}
          onResize={resizeWindow}
      />
      <Dock items={dockItemsWithActiveState} onItemClick={handleDockItemClick} />
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
