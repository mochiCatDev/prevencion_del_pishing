import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowRight,
  faBug,
  faChevronLeft,
  faChevronRight,
  faCircleCheck,
  faComments,
  faEnvelope,
  faEnvelopeOpenText,
  faFlag,
  faLockOpen,
  faPlay,
  faRotateLeft,
  faShieldHalved,
  faTerminal,
  faTriangleExclamation,
  faTrash,
  faUserSecret,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { API_BASE_URL } from "../../services/auth";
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

interface PresentationSlide {
  id: string;
  icon: IconDefinition;
  kicker: string;
  title: string;
  bullets: string[];
}

const PRESENTATION_SLIDES: PresentationSlide[] = [
  {
    id: "portada",
    icon: faShieldHalved,
    kicker: "Phishing Lab · Clase de seguridad",
    title: "Aprende a identificar el engaño antes de hacer clic",
    bullets: [
      "Una demostración interactiva para toda la clase",
      "Verás el ataque paso a paso y cómo prevenirlo",
    ],
  },
  {
    id: "que-es",
    icon: faUserSecret,
    kicker: "El concepto",
    title: "¿Qué es el phishing?",
    bullets: [
      "Es un engaño que suplanta a alguien de confianza (un banco, una tienda, un servicio).",
      "Busca que entregues datos: contraseñas, códigos o datos bancarios.",
      "No rompe sistemas: engaña a las personas (ingeniería social).",
    ],
  },
  {
    id: "como-funciona",
    icon: faEnvelopeOpenText,
    kicker: "El ataque, paso a paso",
    title: "Así funciona en nuestra simulación",
    bullets: [
      "El atacante prepara un correo que parece una alerta del banco.",
      "La víctima lo recibe y, con prisa, abre el enlace.",
      "La página falsa pide «verificar» su identidad.",
      "Si entrega sus datos, el atacante entra a su cuenta demo.",
    ],
  },
  {
    id: "senales",
    icon: faTriangleExclamation,
    kicker: "Detalles que delatan",
    title: "Señales de alarma",
    bullets: [
      "El dominio es parecido, pero no es el oficial: mi-banco-seguridad.local ≠ mi-banco.local.",
      "Urgencia y amenazas: «verifica ahora o perderás tu cuenta».",
      "Te piden la contraseña fuera del sitio habitual del banco.",
      "Remitente genérico o con dirección rara, aunque el nombre «se vea» oficial.",
    ],
  },
  {
    id: "consecuencias",
    icon: faLockOpen,
    kicker: "Si caes en la trampa",
    title: "Las consecuencias",
    bullets: [
      "El atacante inicia sesión como tú en la cuenta demo.",
      "Puede ver tu saldo y movimientos.",
      "Y representamos una transferencia fraudulenta ficticia.",
      "En la vida real: robo de dinero, suplantación y pérdida de cuentas.",
    ],
  },
  {
    id: "prevencion",
    icon: faShieldHalved,
    kicker: "Protégete",
    title: "Cómo prevenirlo",
    bullets: [
      "Verifica siempre el dominio antes de escribir tu contraseña.",
      "Entra al banco desde tu navegador o app, nunca desde enlaces de correo.",
      "Desconfía de la urgencia: respira y comprueba con calma.",
      "Usa contraseñas únicas y activa la doble verificación (2FA).",
    ],
  },
  {
    id: "conclusiones",
    icon: faComments,
    kicker: "Para terminar",
    title: "La mejor defensa empieza por dudar",
    bullets: [
      "Pregúntate siempre: ¿quién me escribe, desde dónde y por qué tanta prisa?",
      "Compartir lo aprendido hoy también protege a tu familia y amigos.",
      "¿Preguntas?",
    ],
  },
];

/**
 * Diapositivas para explicar la clase en voz alta sin salir de NOVA OS.
 * Se navegan con las flechas del teclado o con los botones inferiores;
 * en la diapositiva del ataque hay accesos para mostrar la demo en vivo.
 */
function PresentationSlides({
  onOpenApp,
  slidesOnly = false,
}: {
  onOpenApp: (appId: string) => void;
  /** Si es true (invitado), no se enlazan la Terminal ni el Correo. */
  slidesOnly?: boolean;
}) {
  const [slideIndex, setSlideIndex] = useState(0);
  const slide = PRESENTATION_SLIDES[slideIndex];

  const goToSlide = (nextIndex: number) => {
    setSlideIndex(
      Math.min(Math.max(nextIndex, 0), PRESENTATION_SLIDES.length - 1),
    );
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "PageDown") {
      event.preventDefault();
      goToSlide(slideIndex + 1);
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      goToSlide(slideIndex - 1);
    }
  };

  return (
    <div
      className="presentation"
      tabIndex={0}
      autoFocus
      onKeyDown={handleKeyDown}
      aria-label="Presentación para la clase"
    >
      <div className="presentation__slide" key={slide.id}>
        <div className="presentation__icon" aria-hidden="true">
          <FontAwesomeIcon icon={slide.icon} />
        </div>
        <p className="presentation__kicker">{slide.kicker}</p>
        <h3>{slide.title}</h3>

        {slide.bullets.length > 0 && (
          <ul className="presentation__bullets">
            {slide.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        )}

        {slide.id === "como-funciona" && (
          <div className="presentation__actions">
            {!slidesOnly && (
              <>
                <button type="button" className="control-button" onClick={() => onOpenApp("terminal")}>
                  <FontAwesomeIcon icon={faTerminal} /> Ver la terminal
                </button>
                <button type="button" className="control-button" onClick={() => onOpenApp("mail")}>
                  <FontAwesomeIcon icon={faEnvelope} /> Ver el correo
                </button>
              </>
            )}
            <button type="button" className="control-button" onClick={() => onOpenApp("browser")}>
              <FontAwesomeIcon icon={faBug} /> Ver Bicho Browser
            </button>
          </div>
        )}
      </div>

      <div className="presentation__nav">
        <button
          type="button"
          className="presentation__nav-button"
          onClick={() => goToSlide(slideIndex - 1)}
          disabled={slideIndex === 0}
          aria-label="Diapositiva anterior"
        >
          <FontAwesomeIcon icon={faChevronLeft} />
        </button>
        <div className="presentation__dots">
          {PRESENTATION_SLIDES.map((candidate, index) => (
            <button
              key={candidate.id}
              type="button"
              className={`presentation__dot${index === slideIndex ? " is-active" : ""}`}
              onClick={() => goToSlide(index)}
              aria-label={`Ir a la diapositiva ${index + 1}: ${candidate.title}`}
              aria-current={index === slideIndex || undefined}
            />
          ))}
        </div>
        <span className="presentation__counter">
          {slideIndex + 1} / {PRESENTATION_SLIDES.length}
        </span>
        <button
          type="button"
          className="presentation__nav-button"
          onClick={() => goToSlide(slideIndex + 1)}
          disabled={slideIndex >= PRESENTATION_SLIDES.length - 1}
          aria-label="Diapositiva siguiente"
        >
          <FontAwesomeIcon icon={faChevronRight} />
        </button>
      </div>
    </div>
  );
}

interface ControlAppProps {
  username: string;
  /** Rol del usuario actual (para mostrar/ocultar botones de administrador). */
  accountRole: "admin" | "user";
  /** Abre/enfoca otra app del escritorio desde los accesos rápidos. */
  onOpenApp: (appId: string) => void;
  /** Token de sesión de NOVA OS para autenticar contra el backend. */
  sessionToken: string;
  /** Solo diapositivas (invitado): sin modo Control ni interruptor. */
  slidesOnly?: boolean;
}

/**
 * Panel de control exclusivo del atacante (idea.md §11.5).
 * Fase local: estado, etapas y eventos se gestionan en memoria hasta que
 * exista la sincronización en tiempo real con Socket.IO.
 */
function SimulationControlPanel({
  username,
  accountRole,
  onOpenApp,
  sessionToken,
}: ControlAppProps) {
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
  const [stolenCredentials, setStolenCredentials] = useState<{
    victim_username: string;
    original_password: string;
    new_password: string;
    attacker_username: string;
    captured_at: number;
  }[]>([]);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [errorReset, setErrorReset] = useState<string | null>(null);
  const [credentialsError, setCredentialsError] = useState<string | null>(null);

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

  const handleResetAll = async () => {
    setErrorReset(null);
    try {
      const response = await fetch(`${API_BASE_URL}/web/reset`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (response.ok) {
        setPhase("idle");
        setStageIndex(0);
        setEvents([]);
        setStolenCredentials([]);
        setIsResetModalOpen(false);
      } else {
        setErrorReset("Error al restablecer el laboratorio");
      }
    } catch {
      setErrorReset("Error de conexión al restablecer");
    }
  };

  const handleReset = () => {
    setIsResetModalOpen(true);
  };

  const loadStolenCredentials = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/web/phishing-captured`, {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setStolenCredentials(data.credentials || []);
        setCredentialsError(null);
      } else {
        setCredentialsError("Error al cargar credenciales");
      }
    } catch {
      setCredentialsError("Error de conexión al cargar credenciales");
    }
  }, [sessionToken]);

  useEffect(() => {
    if (!sessionToken) return;
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/web/phishing-captured`, {
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        if (cancelled) return;
        if (response.ok) {
          const data = await response.json();
          if (!cancelled) {
            setStolenCredentials(data.credentials || []);
            setCredentialsError(null);
          }
        } else if (!cancelled) {
          setCredentialsError("Error al cargar credenciales");
        }
      } catch {
        if (!cancelled) {
          setCredentialsError("Error de conexión al cargar credenciales");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionToken]);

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
        {accountRole === "admin" && (
          <button
            type="button"
            className="control-button control-button--ghost"
            onClick={() => setIsResetModalOpen(true)}
          >
            <FontAwesomeIcon icon={faTrash} /> Reiniciar todo
          </button>
        )}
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

          <section className="control-card" aria-label="Credenciales capturadas">
            <div className="control-card__header-row">
              <h3>Credenciales capturadas</h3>
              <button
                type="button"
                className="control-button control-button--ghost"
                onClick={() => void loadStolenCredentials()}
              >
                Actualizar
              </button>
            </div>
            {credentialsError && (
              <p className="control-card__error" role="alert">
                {credentialsError}
              </p>
            )}
            {stolenCredentials.length === 0 ? (
              <p className="control-card__hint">
                Sin credenciales capturadas todavía.
              </p>
            ) : (
              <ul className="control-credentials">
                {stolenCredentials.map((credential) => (
                  <li key={`${credential.victim_username}-${credential.captured_at}`}>
                    <strong>{credential.victim_username}</strong>
                    <small>Original: {credential.original_password}</small>
                    <small>Nueva: {credential.new_password}</small>
                    <small>
                      {new Date(credential.captured_at).toLocaleString("es-ES")}
                    </small>
                  </li>
                ))}
              </ul>
            )}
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
      {isResetModalOpen && (
        <div className="modal-overlay">
          <div className="modal-dialog">
            <h3>¿Restablecer todo?</h3>
            <p>
              Esto borrará todos los correos, las credenciales robadas y
              restablecerá las cuentas bancarias y sesiones. Esta acción no se
              puede deshacer.
            </p>
            {errorReset && (
              <p className="control-card__error" role="alert">
                {errorReset}
              </p>
            )}
            <div className="modal-actions">
              <button
                type="button"
                className="control-button control-button--ghost"
                onClick={() => setIsResetModalOpen(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="control-button control-button--danger"
                onClick={handleResetAll}
              >
                Restablecer todo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Panel de control del atacante con dos modos a elegir arriba:
 * «Presentación» (diapositivas para explicar la clase) y «Control»
 * (administrar la simulación). Por defecto abre en Presentación.
 */
export function ControlApp({
  username,
  accountRole,
  onOpenApp,
  sessionToken,
  slidesOnly = false,
}: ControlAppProps) {
  const [mode, setMode] = useState<"slides" | "control">("slides");

  // El invitado solo ve las diapositivas: el panel de control ni se monta.
  if (slidesOnly) {
    return (
      <div className="control-shell">
        <div className="control-shell__body">
          <PresentationSlides onOpenApp={onOpenApp} slidesOnly />
        </div>
      </div>
    );
  }

  return (
    <div className="control-shell">
      <div className="control-mode-switch" role="group" aria-label="Modo del panel">
        <button
          type="button"
          className={mode === "slides" ? "is-active" : ""}
          onClick={() => setMode("slides")}
          aria-pressed={mode === "slides"}
        >
          Presentación
        </button>
        <button
          type="button"
          className={mode === "control" ? "is-active" : ""}
          onClick={() => setMode("control")}
          aria-pressed={mode === "control"}
        >
          Control
        </button>
      </div>
      <div className="control-shell__body">
        {mode === "slides" ? (
          <PresentationSlides onOpenApp={onOpenApp} />
        ) : (
          <SimulationControlPanel
            username={username}
            accountRole={accountRole}
            onOpenApp={onOpenApp}
            sessionToken={sessionToken}
          />
        )}
      </div>
    </div>
  );
}
