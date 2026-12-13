import {
  faArrowLeft,
  faArrowRight,
  faBug,
  faCompress,
  faExpand,
  faMinus,
  faBuildingColumns,
  faEnvelope,
  faGlobe,
  faHouse,
  faMagnifyingGlass,
  faPlus,
  faRotateRight,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { API_BASE_URL } from "../../services/auth";
import { WindowChromeContext } from "../../desktop/window-manager/WindowChromeContext";
import { searchWeb, type WebResult } from "../../services/webSearch";
import "./BrowserApp.css";

// Direcciones internas de la red ficticia (idea.md §11.2): no son dominios reales.
const HOME_URL = "inicio.local";
const BANK_URL = "mi-banco.local";
const PHISHING_URL = "mi-banco-seguridad.local";
const MAIL_URL = "mail.local";
const SEARCH_HOST = "buscar.local";

const INTERNAL_HOSTS: readonly string[] = [
  HOME_URL,
  BANK_URL,
  PHISHING_URL,
  MAIL_URL,
];

/** Entrada del historial para una búsqueda: buscar.local?q=... */
function createSearchEntry(query: string): string {
  return `${SEARCH_HOST}?q=${encodeURIComponent(query)}`;
}

/** Devuelve el texto buscado si la entrada es de resultados, o null. */
function getSearchQuery(entry: string): string | null {
  if (!entry.startsWith(`${SEARCH_HOST}?`)) return null;
  return new URLSearchParams(entry.slice(SEARCH_HOST.length + 1)).get("q");
}

function isExternalEntry(entry: string): boolean {
  return /^https?:\/\//i.test(entry);
}

/** Texto que muestra la barra de direcciones para cada entrada. */
function getEntryDisplay(entry: string): string {
  return getSearchQuery(entry) ?? entry;
}

/** Título de la pestaña según la página actual. */
function getTabTitle(entry: string): string {
  if (getSearchQuery(entry) !== null) return "Resultados de búsqueda";
  if (isExternalEntry(entry)) {
    try {
      return new URL(entry).hostname;
    } catch {
      return "Web";
    }
  }
  switch (entry) {
    case BANK_URL:
      return "Mi Banco";
    case PHISHING_URL:
      return "Verificación de seguridad";
    case MAIL_URL:
      return "Correo";
    default:
      return "Página principal";
  }
}

/**
 * Convierte lo que escribe el usuario en una entrada de historial:
 * - host interno conocido -> esa página interna
 * - dirección con punto (ejemplo.com, https://...) -> web real (externa)
 * - cualquier otro texto -> búsqueda real
 */
function parseDestinationEntry(raw: string): string | null {
  const input = raw.trim();
  if (!input) return null;

  const searchMatch = input.match(/^buscar\.local\?q=(.*)$/i);
  if (searchMatch) {
    const query = new URLSearchParams(searchMatch[1]).get("q");
    return query ? createSearchEntry(query) : null;
  }

  const host = input
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .split(/[/?#]/)[0];
  if (INTERNAL_HOSTS.includes(host)) return host;

  if (/\s/.test(input)) return createSearchEntry(input);
  if (/^https?:\/\//i.test(input)) return input;
  if (/^[^\s]+\.[^\s]+$/.test(input)) return `https://${input}`;
  return createSearchEntry(input);
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

interface BrowserPageProps {
  onNavigate: (url: string) => void;
}

/** Página principal tipo "nueva pestaña": buscador y accesos directos en cuadritos. */
function HomePage({ onNavigate }: BrowserPageProps) {
  const [query, setQuery] = useState("");

  const shortcuts = [
    { label: "Mi Banco", url: BANK_URL, icon: faBuildingColumns },
    { label: "Correo", url: MAIL_URL, icon: faEnvelope },
  ];

  return (
    <div className="browser-home">
      <div className="browser-home__hero">
        <div className="browser-home__logo" aria-hidden="true">
          <FontAwesomeIcon icon={faBug} />
        </div>
        <h2>Bicho Browser</h2>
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
            placeholder="Buscar en la web o escribir una dirección"
            aria-label="Buscar en la web o escribir una dirección"
            autoComplete="off"
            spellCheck={false}
          />
        </form>
      </div>

      <p className="home-shortcuts__title">Accesos directos</p>
      <div className="home-shortcuts">
        {shortcuts.map((shortcut) => (
          <button
            key={shortcut.url}
            type="button"
            className="home-shortcut"
            onClick={() => onNavigate(shortcut.url)}
          >
            <span className="home-shortcut__icon" aria-hidden="true">
              <FontAwesomeIcon icon={shortcut.icon} />
            </span>
            <span>{shortcut.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Banco ficticio legítimo: acceso demo y vista de cuenta con datos inventados. */
function BankHomePage() {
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
        Página ficticia: ningún dato se guarda ni se envía.
      </p>
    </div>
  );
}

/**
 * Página que imita al banco (el phishing de la demo).
 * Sin accesos directos a ella: solo se llega por URL exacta (o, en la
 * simulación completa, desde el enlace del correo).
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

/** Página de resultados de la búsqueda web real (vía backend). */
function SearchResultsPage({
  query,
  onNavigate,
  onReload,
}: {
  query: string;
  onReload: () => void;
} & BrowserPageProps) {
  const [results, setResults] = useState<WebResult[] | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    searchWeb(query)
      .then((data) => {
        if (cancelled) return;
        setResults(data.results);
        setSource(data.source);
      })
      .catch((searchError: unknown) => {
        if (cancelled) return;
        setError(
          searchError instanceof Error
            ? searchError.message
            : "No se pudo realizar la búsqueda",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  if (error !== null) {
    return (
      <div className="browser-page">
        <h2>Resultados de búsqueda</h2>
        <p className="search-error">{error}</p>
        <p className="browser-note">
          Comprueba que el backend está en marcha (puerto 3000) e inténtalo de
          nuevo.
        </p>
        <button type="button" className="browser-button" onClick={onReload}>
          Reintentar
        </button>
      </div>
    );
  }

  if (results === null) {
    return (
      <div className="browser-page">
        <h2>Resultados de búsqueda</h2>
        <p className="browser-note">Buscando «{query}» en la web…</p>
      </div>
    );
  }

  return (
    <div className="browser-page browser-page--wide">
      <h2>Resultados para «{query}»</h2>
      <p className="browser-note search-source">
        Búsqueda real{source ? ` · fuente: ${source}` : ""}
      </p>

      {results.length === 0 ? (
        <p>Sin resultados. Prueba con otros términos o escribe una dirección.</p>
      ) : (
        <ul className="search-results">
          {results.map((result, index) => (
            <li key={`${result.url}-${index}`}>
              <button
                type="button"
                className="search-result"
                onClick={() => onNavigate(result.url)}
              >
                <span className="search-result__host">
                  {getHostname(result.url)}
                </span>
                <span className="search-result__title">{result.title}</span>
                {result.snippet && (
                  <span className="search-result__snippet">{result.snippet}</span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Reproductor oficial incrustable de YouTube: convierte cualquier URL de
 * vídeo (watch, shorts, youtu.be, live) en su embed, que sí reproduce
 * dentro de un iframe. La home/búsqueda de YouTube sigue bloqueada.
 */
function getYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.replace(/^www\./, "");
    let videoId: string | null = null;

    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0] ?? null;
    } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v");
      } else {
        videoId =
          url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/)?.[1] ?? null;
      }
    }

    if (!videoId || !/^[\w-]{6,20}$/.test(videoId)) return null;

    // origin: identifica al sitio que incrusta (necesario para evitar el
    // "Error 153" del reproductor, junto a un referrerpolicy adecuado).
    const params = new URLSearchParams({
      rel: "0",
      origin: window.location.origin,
    });
    const startParam =
      url.searchParams.get("start") ?? url.searchParams.get("t") ?? "";
    const startSeconds = startParam.match(/^(\d+)s?$/)?.[1];
    if (startSeconds) params.set("start", startSeconds);

    return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
  } catch {
    return null;
  }
}

/** Reproductor oficial incrustable de Vimeo, si la URL es de un vídeo. */
function getVimeoEmbedUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl);
    if (url.hostname.replace(/^www\./, "") !== "vimeo.com") return null;
    const videoId = url.pathname.match(/^\/(\d+)\/?$/)?.[1];
    return videoId ? `https://player.vimeo.com/video/${videoId}` : null;
  } catch {
    return null;
  }
}

/**
 * Visor de webs reales, sin opciones para el usuario:
 * - YouTube/Vimeo: reproductor oficial incrustable (vídeo real).
 * - Resto: vista Compatible por defecto (proxy del backend).
 * Es un mejor esfuerzo: los sitios con login o apps JS pesadas (lichess)
 * no pueden funcionar como en un navegador real, porque necesitan su
 * propio origen, sus cookies y sus WebSockets.
 */
function ExternalPage({ url }: { url: string }) {
  const hostname = getHostname(url);
  const youtubeEmbedUrl = getYouTubeEmbedUrl(url);
  const vimeoEmbedUrl = getVimeoEmbedUrl(url);
  const isOfficialEmbed = youtubeEmbedUrl !== null || vimeoEmbedUrl !== null;
  const frameSrc =
    youtubeEmbedUrl ??
    vimeoEmbedUrl ??
    `${API_BASE_URL}/web/proxy?url=${encodeURIComponent(url)}`;

  return (
    <div className="external-view">
      <iframe
        className="external-view__frame"
        src={frameSrc}
        title={`Sitio web ${hostname}`}
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-presentation"
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
        // El reproductor oficial de YouTube/Vimeo necesita recibir el Referer
        // con nuestro origen; sin él muestra "Error 153". El proxy no.
        referrerPolicy={
          isOfficialEmbed ? "strict-origin-when-cross-origin" : "no-referrer"
        }
        allowFullScreen
      />
    </div>
  );
}

/** 404 de la red simulada, sin accesos a la página falsa. */
function NotFoundPage({ onNavigate }: BrowserPageProps) {
  return (
    <div className="browser-page">
      <h2>Sitio no encontrado</h2>
      <p>
        Esa dirección no existe en la red simulada. Puedes ir a la página
        principal o buscarla en la web:
      </p>
      <ul className="browser-sites">
        {[HOME_URL, BANK_URL, MAIL_URL].map((site) => (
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

/** Estado independiente de cada pestaña (historial, borrador y recarga). */
interface BrowserTabState {
  id: string;
  history: string[];
  historyIndex: number;
  addressDraft: string;
  reloadKey: number;
}

function createBrowserTabState(id: string, initialEntry: string): BrowserTabState {
  return {
    id,
    history: [initialEntry],
    historyIndex: 0,
    addressDraft: getEntryDisplay(initialEntry),
    reloadKey: 0,
  };
}

/**
 * Bicho Browser, el navegador ficticio de NOVA OS (idea.md §11.2), con
 * carcasa tipo Firefox: pestañas múltiples, barra unificada de
 * dirección/búsqueda y página principal. Vive en una ventana del
 * WindowManager; cerrar la última pestaña cierra esa ventana.
 */
export function BrowserApp({ onCloseWindow }: { onCloseWindow?: () => void }) {
  // Cada pestaña guarda su historial: cada entrada es una URL interna,
  // una búsqueda (buscar.local?q=...) o una URL externa completa.
  const [tabs, setTabs] = useState<BrowserTabState[]>(() => [
    createBrowserTabState("tab-1", HOME_URL),
  ]);
  const [activeTabId, setActiveTabId] = useState("tab-1");
  const nextTabNumberRef = useRef(2);
  // Controles/arrastre de la ventana contenedora, integrados en la fila
  // de pestañas (el WindowManager omite su barra de título para el browser).
  const windowChrome = useContext(WindowChromeContext);

  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  const updateTab = (
    tabId: string,
    updater: (tab: BrowserTabState) => BrowserTabState,
  ) => {
    setTabs((previous) =>
      previous.map((tab) => (tab.id === tabId ? updater(tab) : tab)),
    );
  };

  const navigateInTab = (tabId: string, rawInput: string) => {
    const entry = parseDestinationEntry(rawInput);
    if (!entry) return;
    updateTab(tabId, (tab) => {
      const nextHistory = [
        ...tab.history.slice(0, tab.historyIndex + 1),
        entry,
      ];
      return {
        ...tab,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
        addressDraft: getEntryDisplay(entry),
      };
    });
  };

  const navigate = (rawInput: string) => navigateInTab(activeTab.id, rawInput);

  const reloadTab = (tabId: string) => {
    updateTab(tabId, (tab) => ({ ...tab, reloadKey: tab.reloadKey + 1 }));
  };

  const goBack = () => {
    if (activeTab.historyIndex === 0) return;
    const previousIndex = activeTab.historyIndex - 1;
    updateTab(activeTab.id, (tab) => ({
      ...tab,
      historyIndex: previousIndex,
      addressDraft: getEntryDisplay(tab.history[previousIndex]),
    }));
  };

  const goForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    const nextIndex = activeTab.historyIndex + 1;
    updateTab(activeTab.id, (tab) => ({
      ...tab,
      historyIndex: nextIndex,
      addressDraft: getEntryDisplay(tab.history[nextIndex]),
    }));
  };

  const handleAddressSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate(activeTab.addressDraft);
  };

  const openNewTab = () => {
    const id = `tab-${nextTabNumberRef.current}`;
    nextTabNumberRef.current += 1;
    setTabs((previous) => [...previous, createBrowserTabState(id, HOME_URL)]);
    setActiveTabId(id);
  };

  const closeTab = (tabId: string) => {
    if (tabs.length <= 1) {
      onCloseWindow?.();
      return;
    }
    const closingIndex = tabs.findIndex((tab) => tab.id === tabId);
    const nextTabs = tabs.filter((tab) => tab.id !== tabId);
    setTabs(nextTabs);
    if (activeTabId === tabId) {
      const nextActiveIndex = Math.min(closingIndex, nextTabs.length - 1);
      setActiveTabId(nextTabs[nextActiveIndex].id);
    }
  };

  const renderTabContent = (tab: BrowserTabState) => {
    const entry = tab.history[tab.historyIndex];
    const query = getSearchQuery(entry);
    const navigateTab = (input: string) => navigateInTab(tab.id, input);

    if (query !== null) {
      return (
        <SearchResultsPage
          key={entry}
          query={query}
          onNavigate={navigateTab}
          onReload={() => reloadTab(tab.id)}
        />
      );
    }
    if (isExternalEntry(entry)) {
      return <ExternalPage key={entry} url={entry} />;
    }
    if (entry === HOME_URL) return <HomePage onNavigate={navigateTab} />;
    if (entry === BANK_URL) return <BankHomePage />;
    if (entry === PHISHING_URL) return <PhishingPage onNavigate={navigateTab} />;
    if (entry === MAIL_URL) return <MailStubPage />;
    return <NotFoundPage onNavigate={navigateTab} />;
  };

  return (
    <section className="browser-window" aria-label="Bicho Browser">
      <div
        className="browser-tabs"
        onPointerDown={windowChrome?.handleDragPointerDown}
        onPointerMove={windowChrome?.handleDragPointerMove}
        onPointerUp={windowChrome?.handleDragPointerUp}
        onPointerCancel={windowChrome?.handleDragPointerCancel}
        onDoubleClick={(event) => {
          if (
            windowChrome &&
            !(event.target as HTMLElement).closest("button")
          ) {
            windowChrome.onToggleMaximizeWindow();
          }
        }}
      >
        {tabs.map((tab) => {
          const entry = tab.history[tab.historyIndex];
          const isActive = tab.id === activeTab.id;
          return (
            <div
              key={tab.id}
              className={`browser-tab${isActive ? " is-active" : ""}`}
            >
              <button
                type="button"
                className="browser-tab__main"
                onClick={() => setActiveTabId(tab.id)}
                aria-current={isActive || undefined}
              >
                <FontAwesomeIcon
                  icon={entry === HOME_URL ? faBug : faGlobe}
                  className="browser-tab__icon"
                />
                <span className="browser-tab__title">{getTabTitle(entry)}</span>
              </button>
              <button
                type="button"
                className="browser-tab__close"
                onClick={() => closeTab(tab.id)}
                aria-label={`Cerrar pestaña ${getTabTitle(entry)}`}
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="browser-tabs__new"
          onClick={openNewTab}
          aria-label="Nueva pestaña"
        >
          <FontAwesomeIcon icon={faPlus} />
        </button>
        {windowChrome && (
          <div className="browser-tabs__controls">
            <button
              type="button"
              className="browser-tabs__action"
              onClick={windowChrome.onMinimizeWindow}
              aria-label="Minimizar Bicho Browser"
            >
              <FontAwesomeIcon icon={faMinus} />
            </button>
            <button
              type="button"
              className="browser-tabs__action"
              onClick={windowChrome.onToggleMaximizeWindow}
              aria-label={
                windowChrome.isMaximized
                  ? "Restaurar Bicho Browser"
                  : "Maximizar Bicho Browser"
              }
            >
              <FontAwesomeIcon
                icon={windowChrome.isMaximized ? faCompress : faExpand}
              />
            </button>
            <button
              type="button"
              className="browser-tabs__action browser-tabs__action--close"
              onClick={windowChrome.onCloseWindow}
              aria-label="Cerrar Bicho Browser"
            >
              <FontAwesomeIcon icon={faXmark} />
            </button>
          </div>
        )}
      </div>

      <div className="browser-toolbar">
        <button
          type="button"
          className="browser-navbtn"
          onClick={goBack}
          disabled={activeTab.historyIndex === 0}
          aria-label="Atrás"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
        </button>
        <button
          type="button"
          className="browser-navbtn"
          onClick={goForward}
          disabled={activeTab.historyIndex >= activeTab.history.length - 1}
          aria-label="Adelante"
        >
          <FontAwesomeIcon icon={faArrowRight} />
        </button>
        <button
          type="button"
          className="browser-navbtn"
          onClick={() => reloadTab(activeTab.id)}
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
            value={activeTab.addressDraft}
            onChange={(event) =>
              updateTab(activeTab.id, (tab) => ({
                ...tab,
                addressDraft: event.target.value,
              }))
            }
            aria-label="Dirección o búsqueda"
            placeholder="Buscar o escribir una dirección"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" aria-label="Ir">
            <FontAwesomeIcon icon={faArrowRight} />
          </button>
        </form>
      </div>

      <div className="browser-body">
        {tabs.map((tab) => (
          <div
            key={`${tab.id}-${tab.reloadKey}`}
            className="browser-tab-page"
            hidden={tab.id !== activeTab.id}
          >
            {renderTabContent(tab)}
          </div>
        ))}
      </div>
    </section>
  );
}
