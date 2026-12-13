import {
  faArrowRight,
  faBug,
  faCircleCheck,
  faEnvelope,
  faFlag,
  faPlay,
  faRotateLeft,
  faTerminal,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRef, useState } from "react";
import "./ControlApp.css";

type SimulationPhase = "idle" | "running" | "finished";

interface SimulationEvent {
  id: number;
  time: string;
  text: string;
}

const STAGES = [
  { title: "Preparación", detail: "El atacante muestra la terminal ficticia" },
  { title: "Actividad normal", detail: "La víctima consulta su banco demo" },
  { title: "Ingeniería social", detail: "Se prepara el correo falso" },
  { title: "Recepción e interacción", detail: "La víctima abre el mensaje y la página falsa" },
  { title: "Consecuencias", detail: "Acceso no autorizado y transferencia ficticia" },
  { title: "Prevención", detail: "Señales de phishing y medidas de protección" },
] as const;

const PHASE_LABELS: Record<SimulationPhase, string> = {
  idle: "En espera",
  running: "En curso",
  finished: "Finalizada",
};

interface ControlAppProps {
  username: string;
  /** Abre/enfoca otra app del escritorio desde los accesos rápidos. */
  onOpenApp: (appId: string) => void;
}

/**
 * Panel de control exclusivo del atacante (idea.md §11.5).
 * Fase local: estado, etapas y eventos se gestionan en memoria hasta que
 * exista la sincronización en tiempo real con Socket.IO.
 */
export function ControlApp({ username, onOpenApp }: ControlAppProps) {
  const [phase, setPhase] = useState<SimulationPhase>("idle");
  const [stageIndex, setStageIndex] = useState(0);
  const [events, setEvents] = useState<SimulationEvent[]>([
    {
      id: 1,
      time: new Date().toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      text: "Panel de control cargado",
    },
  ]);
  const nextEventIdRef = useRef(2);

  const addEvent = (text: string) => {
    const event: SimulationEvent = {
      id: nextEventIdRef.current,
      time: new Date().toLocaleTimeString("es-ES", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      text,
    };
    nextEventIdRef.current += 1;
    setEvents((previous) => [event, ...previous]);
  };

  const handleStart = () => {
    setPhase("running");
    setStageIndex(0);
    addEvent(`Simulación iniciada — ${STAGES[0].title}`);
  };

  const handleAdvance = () => {
    if (phase !== "running" || stageIndex >= STAGES.length - 1) return;
    const nextIndex = stageIndex + 1;
    setStageIndex(nextIndex);
    addEvent(`Etapa ${nextIndex + 1}/${STAGES.length}: ${STAGES[nextIndex].title}`);
  };

  const handleFinish = () => {
    setPhase("finished");
    addEvent("Simulación finalizada");
  };

  const handleReset = () => {
    setPhase("idle");
    setStageIndex(0);
    addEvent("Simulación reiniciada");
  };

  return (
    <div className="control-app">
      <header className="control-app__header">
        <div>
          <h2>Panel de control</h2>
          <p>Administración de la demostración · solo atacante</p>
        </div>
        <span className={`control-status control-status--${phase}`}>
          {PHASE_LABELS[phase]}
        </span>
      </header>

      <div className="control-app__actions">
        <button
          type="button"
          className="control-button control-button--primary"
          onClick={handleStart}
          disabled={phase === "running"}
        >
          <FontAwesomeIcon icon={faPlay} /> Iniciar simulación
        </button>
        <button
          type="button"
          className="control-button"
          onClick={handleAdvance}
          disabled={phase !== "running" || stageIndex >= STAGES.length - 1}
        >
          Avanzar etapa <FontAwesomeIcon icon={faArrowRight} />
        </button>
        <button
          type="button"
          className="control-button"
          onClick={handleFinish}
          disabled={phase !== "running"}
        >
          <FontAwesomeIcon icon={faFlag} /> Finalizar
        </button>
        <button
          type="button"
          className="control-button control-button--ghost"
          onClick={handleReset}
          disabled={phase === "idle"}
        >
          <FontAwesomeIcon icon={faRotateLeft} /> Reiniciar
        </button>
      </div>

      <div className="control-grid">
        <section className="control-card" aria-label="Progreso de la simulación">
          <h3>Progreso</h3>
          <p className="control-card__hint">
            Etapa {stageIndex + 1} de {STAGES.length}: {STAGES[stageIndex].title}
          </p>
          <ol className="control-stages">
            {STAGES.map((stage, index) => {
              const isComplete =
                phase === "finished" || index < stageIndex;
              const isCurrent = phase === "running" && index === stageIndex;
              return (
                <li
                  key={stage.title}
                  className={`control-stage${isComplete ? " is-complete" : ""}${isCurrent ? " is-current" : ""}`}
                >
                  <span className="control-stage__marker" aria-hidden="true">
                    {isComplete ? (
                      <FontAwesomeIcon icon={faCircleCheck} />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <span>
                    <strong>{stage.title}</strong>
                    <small>{stage.detail}</small>
                  </span>
                </li>
              );
            })}
          </ol>
        </section>

        <div className="control-column">
          <section className="control-card" aria-label="Participantes">
            <h3>Participantes</h3>
            <ul className="control-participants">
              <li>
                <span>
                  <strong>Atacante</strong>
                  <small>{username} · sesión iniciada</small>
                </span>
                <span className="control-participants__state is-connected">
                  Conectado
                </span>
              </li>
              <li>
                <span>
                  <strong>Víctima</strong>
                  <small>Equipo de la víctima</small>
                </span>
                <span className="control-participants__state">
                  Sin conexión en tiempo real
                </span>
              </li>
            </ul>
            <p className="control-card__hint">
              La sincronización con Socket.IO llegará en la fase de
              comunicación en tiempo real.
            </p>
          </section>

          <section className="control-card" aria-label="Accesos rápidos">
            <h3>Accesos rápidos</h3>
            <div className="control-quick-actions">
              <button type="button" onClick={() => onOpenApp("terminal")}>
                <FontAwesomeIcon icon={faTerminal} /> Terminal
              </button>
              <button type="button" onClick={() => onOpenApp("mail")}>
                <FontAwesomeIcon icon={faEnvelope} /> Correo
              </button>
              <button type="button" onClick={() => onOpenApp("browser")}>
                <FontAwesomeIcon icon={faBug} /> Bicho Browser
              </button>
            </div>
          </section>
        </div>

        <section className="control-card control-card--events" aria-label="Registro de eventos">
          <h3>Eventos de la sesión</h3>
          <ul className="control-events">
            {events.map((event) => (
              <li key={event.id}>
                <time>{event.time}</time>
                <span>{event.text}</span>
              </li>
            ))}
          </ul>
          <p className="control-card__hint">
            Entorno ficticio: sin datos, correos ni transferencias reales.
          </p>
        </section>
      </div>
    </div>
  );
}
