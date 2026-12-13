import {
  faBatteryFull,
  faGear,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";

/**
 * Barra superior de NOVA OS (idea.md §7.4).
 * Por ahora solo muestra información: el reloj se actualiza cada segundo
 * con useEffect/useState, sin conexión al backend.
 */
interface TopbarProps {
  /** Alterna el panel de ajustes (lo controla Desktop). */
  onSettingsClick?: () => void;
  settingsExpanded?: boolean;
}

export function Topbar({ onSettingsClick, settingsExpanded = false }: TopbarProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const time = now.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const date = now.toLocaleDateString("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <header className="topbar">
      <span className="topbar__brand">NOVA OS</span>

      <div className="topbar__meta">
        <span>
          <span className="topbar__status-dot" aria-hidden="true" />
          Conectado
        </span>
        <span role="img" aria-label="Batería 100%" title="Batería 100%">
          <FontAwesomeIcon icon={faBatteryFull} />
        </span>
        <span>{date}</span>
        <span>{time}</span>
        <button
          type="button"
          className="topbar__button"
          onClick={onSettingsClick}
          aria-expanded={settingsExpanded}
          aria-haspopup="dialog"
          aria-label="Ajustes"
        >
          <FontAwesomeIcon icon={faGear} />
        </button>
      </div>
    </header>
  );
}
