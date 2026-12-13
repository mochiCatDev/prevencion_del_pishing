import {
  faArrowLeft,
  faArrowRight,
  faBuildingColumns,
  faEnvelope,
  faGlobe,
  faHouse,
  faMagnifyingGlass,
  faRotateRight,
  faShieldHalved,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type FormEvent } from "react";
import "./BrowserApp.css";

// Direcciones internas de la red ficticia (idea.md §11.2): no son dominios reales.
const HOME_URL = "inicio.local";
const BANK_URL = "mi-banco.local";
const PHISHING_URL = "mi-banco-seguridad.local";
const MAIL_URL = "mail.local";

/** Normaliza lo tecleado: minúsculas, sin protocolo ni ruta, solo el host. */
function normalizeUrl(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split(/[/?#]/)[0];
}

interface BrowserPageProps {
  onNavigate: (url: string) => void;
}

/** Página principal del navegador: buscador, acceso directo al banco y tiles. */
function HomePage({ onNavigate }: BrowserPageProps) {
  const [query, setQuery] = useState("");

  return (
    <div className="browser-home">
      <div className="browser-home__hero">
        <p className="browser-badge">Página principal</p>
        <h2>Bienvenido a NOVA OS Browser</h2>
        <p>
          Tu espacio en la red simulada. Entra al banco con el acceso directo
          o escribe una dirección en la barra superior.
        </p>
        <form
          className="home-search"
          onSubmit={(event) => {
            event.preventDefault();
            onNavigate(query);
          }}
        >
          <FontAwesomeIcon icon={faMagnifyingGlass} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Escribe una dirección, por ejemplo mi-banco.local"
            aria-label="Buscar o escribir una dirección"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" aria-label="Ir">
            <FontAwesomeIcon icon={faArrowRight} />
          </button>
        </form>
      </div>

      <button
        type="button"
        className="home-bank-card"
        onClick={() => onNavigate(BANK_URL)}
      >
        <span className="home-bank-card__icon" aria-hidden="true">
          <FontAwesomeIcon icon={faBuildingColumns} />
        </span>
        <span className="home-bank-card__texts">
          <strong>Mi Banco</strong>
          <span>{BANK_URL} · Tu cuenta de demostración</span>
        </span>
        <span className="home-bank-card__pill">Acceso directo</span>
        <FontAwesomeIcon icon={faArrowRight} className="home-bank-card__arrow" />
      </button>

      <div className="home-tiles">
        <button
          type="button"
          className="home-tile"
          onClick={() => onNavigate(PHISHING_URL)}
        >
          <span className="home-tile__icon" aria-hidden="true">
            <FontAwesomeIcon icon={faShieldHalved} />
          </span>
          <span>
            <strong>Alertas de seguridad</strong>
            <span>{PHISHING_URL}</span>
          </span>
        </button>
        <button
          type="button"
          className="home-tile"
          onClick={() => onNavigate(MAIL_URL)}
        >
          <span className="home-tile__icon" aria-hidden="true">
            <FontAwesomeIcon icon={faEnvelope} />
          </span>
          <span>
            <strong>Correo</strong>
            <span>{MAIL_URL}</span>
          </span>
        </button>
      </div>
    </div>
  );
}

/** Banco ficticio legítimo: acceso demo y vista de cuenta con datos inventados. */
function BankHomePage({ onNavigate }: BrowserPageProps) {
  const [entered, setEntered] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  if (entered) {
    return (
      <div className="browser-page">
        <p className="browser-badge">Banco ficticio · demo</p>
        <h2>Hola, {username || "usuario demo"}</h2>
        <div className="bank-card">
          <p className="bank-card__label">Saldo ficticio</p>
          <p className="bank-card__balance">$12,450.00</p>
          <p className="bank-card__account">Cuenta demo ···· 1234</p>
        </div>
        <h3>Movimientos recientes</h3>
        <ul className="bank-movements">
          <li><span>Nómina demo</span><strong>+$8,000.00</strong></li>
          <li><span>Pago de servicio demo</span><strong>−$350.00</strong></li>
          <li><span>Compra demo</span><strong>−$1,200.00</strong></li>
        </ul>
        <button
          type="button"
          className="browser-button browser-button--ghost"
          onClick={() => setEntered(false)}
        >
          Cerrar sesión demo
        </button>
      </div>
    );
  }

  return (
    <div className="browser-page">
      <p className="browser-badge">Banco ficticio · demo</p>
      <h2>Mi Banco</h2>
      <p>Accede a tu cuenta de demostración.</p>
      <form
        className="browser-form"
        onSubmit={(event) => {
          event.preventDefault();
          setEntered(true);
        }}
      >
        <label htmlFor="bank-user">Usuario demo</label>
        <input
          id="bank-user"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="usuario.demo"
          autoComplete="off"
          required
        />
        <label htmlFor="bank-password">Contraseña demo</label>
        <input
          id="bank-password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="No escribas una contraseña real"
          autoComplete="off"
          required
        />
        <button type="submit" className="browser-button">
          Entrar (demo)
        </button>
      </form>
      <p className="browser-note">
        Página ficticia: ningún dato se guarda ni se envía.{" "}
        <button
          type="button"
          className="browser-link"
          onClick={() => onNavigate(PHISHING_URL)}
        >
          Ver la página de alertas de seguridad
        </button>
      </p>
    </div>
  );
}

/**
 * Página que imita al banco (el phishing de la demo).
 * El formulario es decorativo: no almacena ni envía nada; al "enviarlo"
 * muestra las señales que delataban el engaño (idea.md §3, etapas 5-8).
 */
function PhishingPage({ onNavigate }: BrowserPageProps) {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="browser-page">
        <div className="phish-alert">
          <FontAwesomeIcon icon={faTriangleExclamation} /> Esto era una
          simulación de phishing
        </div>
        <h2>Qué señales delataban el engaño</h2>
        <ul className="phish-signals">
          <li>
            <strong>Dominio parecido:</strong> la dirección era{" "}
            <code>{PHISHING_URL}</code>, no el banco legítimo (
            <code>{BANK_URL}</code>).
          </li>
          <li>
            <strong>Urgencia:</strong> mensajes como «verifica ahora o tu
            cuenta se bloqueará» buscan que actúes sin pensar.
          </li>
          <li>
            <strong>Te pedía tu contraseña</strong> fuera del sitio habitual
            del banco.
          </li>
        </ul>
        <p className="browser-note">
          En esta demostración no se guardó nada de lo tecleado. En la vida
          real, entregar tus datos aquí daría acceso a tu cuenta.
        </p>
        <button
          type="button"
          className="browser-button"
          onClick={() => onNavigate(BANK_URL)}
        >
          Volver al banco legítimo
        </button>
      </div>
    );
  }

  return (
    <div className="browser-page">
      <div className="phish-alert">
        <FontAwesomeIcon icon={faTriangleExclamation} /> Alerta de seguridad:
        verifica tu identidad ahora
      </div>
      <h2>Verificación de seguridad</h2>
      <p>
        Hemos detectado un acceso inusual. Confirma tus datos para no perder
        el acceso a tu cuenta.
      </p>
      <form
        className="browser-form"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
      >
        <label htmlFor="phish-user">Usuario</label>
        <input id="phish-user" placeholder="tu.usuario" autoComplete="off" required />
        <label htmlFor="phish-password">Contraseña</label>
        <input
          id="phish-password"
          type="password"
          placeholder="Contraseña (demo)"
          autoComplete="off"
          required
        />
        <button type="submit" className="browser-button browser-button--danger">
          Verificar ahora
        </button>
      </form>
      <p className="browser-note">Banco Seguro · Centro de alertas (demo)</p>
    </div>
  );
}

/** Página interna mientras la app de Correo no existe como ventana. */
function MailStubPage() {
  return (
    <div className="browser-page">
      <p className="browser-badge">Ruta interna</p>
      <h2>Correo</h2>
      <p>
        Esta dirección corresponde a la app de correo de NOVA OS, que se
        abrirá desde el Dock cuando esté implementada.
      </p>
    </div>
  );
}

/** 404 de la red ficticia, con accesos a los sitios disponibles. */
function NotFoundPage({ url, onNavigate }: { url: string } & BrowserPageProps) {
  return (
    <div className="browser-page">
      <h2>Sitio no encontrado</h2>
      <p>
        <code>{url}</code> no existe en la red simulada. Direcciones
        disponibles:
      </p>
      <ul className="browser-sites">
        {[HOME_URL, BANK_URL, PHISHING_URL, MAIL_URL].map((site) => (
          <li key={site}>
            <button type="button" className="browser-link" onClick={() => onNavigate(site)}>
              {site}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface BrowserAppProps {
  onClose: () => void;
}

/**
 * Navegador ficticio de NOVA OS (idea.md §11.2).
 * Todavía sin WindowManager: ventana centrada fija sobre el escritorio.
 */
export function BrowserApp({ onClose }: BrowserAppProps) {
  const [history, setHistory] = useState<string[]>([HOME_URL]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [addressDraft, setAddressDraft] = useState(HOME_URL);
  const [reloadKey, setReloadKey] = useState(0);

  const currentUrl = history[historyIndex];

  const navigate = (rawUrl: string) => {
    const url = normalizeUrl(rawUrl);
    if (!url) return;
    const nextHistory = [...history.slice(0, historyIndex + 1), url];
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setAddressDraft(url);
  };

  const goBack = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setAddressDraft(history[historyIndex - 1]);
    }
  };

  const goForward = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setAddressDraft(history[historyIndex + 1]);
    }
  };

  const handleAddressSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(addressDraft);
  };

  return (
    <section className="browser-window" aria-label="Navegador">
      <div className="browser-toolbar">
        <button
          type="button"
          className="browser-navbtn"
          onClick={goBack}
          disabled={historyIndex === 0}
          aria-label="Atrás"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
        </button>
        <button
          type="button"
          className="browser-navbtn"
          onClick={goForward}
          disabled={historyIndex >= history.length - 1}
          aria-label="Adelante"
        >
          <FontAwesomeIcon icon={faArrowRight} />
        </button>
        <button
          type="button"
          className="browser-navbtn"
          onClick={() => setReloadKey((key) => key + 1)}
          aria-label="Recargar"
        >
          <FontAwesomeIcon icon={faRotateRight} />
        </button>
        <button
          type="button"
          className="browser-navbtn"
          onClick={() => navigate(HOME_URL)}
          aria-label="Página principal"
        >
          <FontAwesomeIcon icon={faHouse} />
        </button>

        <form className="browser-address" onSubmit={handleAddressSubmit}>
          <FontAwesomeIcon icon={faGlobe} className="browser-address__icon" />
          <input
            value={addressDraft}
            onChange={(event) => setAddressDraft(event.target.value)}
            aria-label="Dirección de la página"
            placeholder="mi-banco.local"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" aria-label="Ir a la dirección">
            <FontAwesomeIcon icon={faArrowRight} />
          </button>
        </form>

        <button
          type="button"
          className="browser-navbtn"
          onClick={onClose}
          aria-label="Cerrar navegador"
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
      </div>

      <div className="browser-body" key={reloadKey}>
        {currentUrl === HOME_URL ? (
          <HomePage onNavigate={navigate} />
        ) : currentUrl === BANK_URL ? (
          <BankHomePage onNavigate={navigate} />
        ) : currentUrl === PHISHING_URL ? (
          <PhishingPage onNavigate={navigate} />
        ) : currentUrl === MAIL_URL ? (
          <MailStubPage />
        ) : (
          <NotFoundPage url={currentUrl} onNavigate={navigate} />
        )}
      </div>
    </section>
  );
}
