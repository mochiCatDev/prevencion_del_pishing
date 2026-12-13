import {
  faEnvelope,
  faInbox,
  faMagnifyingGlass,
  faPaperPlane,
  faPen,
  faReply,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type FormEvent } from "react";
import type { DesktopRole } from "../../services/auth";
import "./MailApp.css";

type MailFolder = "inbox" | "sent";

interface MailMessage {
  id: string;
  folder: MailFolder;
  from: string;
  to: string;
  subject: string;
  body: string;
  time: string;
  unread: boolean;
}

// Buzón de ejemplo de la víctima. El correo falso va mezclado sin
// ninguna marca visual: tiene que parecer normal, como en la vida real.
const VICTIM_EXAMPLE_MESSAGES: MailMessage[] = [
  {
    id: "m-phishing",
    folder: "inbox",
    from: "Mi Banco <alertas@mi-banco-seguridad.local>",
    to: "david@nova.demo",
    subject: "Acción requerida: verifica tu cuenta",
    body: "Hola,\n\nDetectamos un acceso inusual a tu cuenta. Para evitar el bloqueo inmediato, verifica tu identidad ahora.\n\nSi no lo haces en los próximos minutos, perderás el acceso a Mi Banco.\n\n— Banco Seguro, Centro de Alertas",
    time: "09:42",
    unread: true,
  },
  {
    id: "m-bank-statement",
    folder: "inbox",
    from: "Mi Banco <aviso@mi-banco.local>",
    to: "david@nova.demo",
    subject: "Tu resumen mensual demo ya está disponible",
    body: "Hola,\n\nTu resumen mensual de la cuenta demo ya está disponible.\n\nSaldo ficticio: $12,450.00\n\nConsejo de seguridad: Mi Banco nunca te pedirá tu contraseña por correo.\n\n— Mi Banco (demostración)",
    time: "Ayer",
    unread: true,
  },
  {
    id: "m-school",
    folder: "inbox",
    from: "Equipo de exposición <hola@nova.demo>",
    to: "david@nova.demo",
    subject: "Nos vemos en la exposición de seguridad",
    body: "Hola,\n\nMañana presentamos Phishing Lab. Recuerda ensayar el flujo completo con el atacante antes de la clase.\n\n— Equipo Nova",
    time: "Lun",
    unread: false,
  },
  {
    id: "m-streaming",
    folder: "inbox",
    from: "Nova Streaming <novedades@nova-streaming.local>",
    to: "david@nova.demo",
    subject: "Tu resumen de series de esta semana",
    body: "Hola,\n\nEstas son las novedades de esta semana según tus gustos.\n\nLa nueva temporada de tu serie favorita ya está disponible en la demo.\n\n— Nova Streaming",
    time: "Dom",
    unread: false,
  },
  {
    id: "m-family",
    folder: "inbox",
    from: "Mamá <mama@nova.demo>",
    to: "david@nova.demo",
    subject: "Recuerda tu cita del viernes",
    body: "Hola,\n\nRecuerda que el viernes tienes tu cita. Salimos a las cuatro, no llegues tarde.\n\nUn abrazo,\nMamá",
    time: "Sáb",
    unread: false,
  },
  {
    id: "m-store",
    folder: "inbox",
    from: "Tienda Nova <pedidos@tienda-nova.local>",
    to: "david@nova.demo",
    subject: "Tu pedido demo fue entregado",
    body: "Hola,\n\nTu pedido de demostración fue entregado.\n\nProducto: Artículo de ejemplo\nEstado: entregado\n\n— Tienda Nova",
    time: "Vie",
    unread: false,
  },
  {
    id: "m-sent-example",
    folder: "sent",
    from: "Tú (demo)",
    to: "victima@nova.demo",
    subject: "Ensayo de la simulación",
    body: "Hola,\n\nEste es un mensaje de ejemplo de la carpeta de enviados.\n\nEl envío real llegará cuando conectemos el backend.",
    time: "08:15",
    unread: false,
  },
];

function getSnippet(message: MailMessage): string {
  const firstLine = message.body.split("\n").find((line) => line.trim());
  return firstLine ? firstLine.trim().slice(0, 90) : "";
}

interface MailAppProps {
  username: string;
  desktopRole: DesktopRole;
}

/**
 * App de correo de NOVA OS — fase visual (sin backend todavía).
 * Los mensajes son de demostración y «Enviar» solo guarda una copia
 * local en Enviados; la sincronización real llegará con el backend.
 */
export function MailApp({ username, desktopRole }: MailAppProps) {
  // El atacante empieza con el correo vacío; la víctima, con ejemplos.
  const [messages, setMessages] = useState<MailMessage[]>(() =>
    desktopRole === "attacker" ? [] : VICTIM_EXAMPLE_MESSAGES,
  );
  const [folder, setFolder] = useState<MailFolder>("inbox");
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    desktopRole === "attacker" ? null : "m-phishing",
  );
  const [query, setQuery] = useState("");
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [draftTo, setDraftTo] = useState("");
  const [draftSubject, setDraftSubject] = useState("");
  const [draftBody, setDraftBody] = useState("");

  const normalizedQuery = query.trim().toLowerCase();
  const visibleMessages = messages.filter((message) => {
    if (message.folder !== folder) return false;
    if (!normalizedQuery) return true;
    const haystack =
      `${message.from} ${message.to} ${message.subject} ${message.body}`.toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const selectedMessage =
    messages.find((message) => message.id === selectedId) ?? null;

  const unreadInboxCount = messages.filter(
    (message) => message.folder === "inbox" && message.unread,
  ).length;
  const sentCount = messages.filter((message) => message.folder === "sent").length;

  const handleSelectFolder = (nextFolder: MailFolder) => {
    setFolder(nextFolder);
    setIsComposeOpen(false);
    const firstInFolder = messages.find((message) => message.folder === nextFolder);
    setSelectedId(firstInFolder ? firstInFolder.id : null);
  };

  const handleSelectMessage = (messageId: string) => {
    setIsComposeOpen(false);
    setSelectedId(messageId);
    setMessages((previous) =>
      previous.map((message) =>
        message.id === messageId ? { ...message, unread: false } : message,
      ),
    );
  };

  const handleSend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const newMessage: MailMessage = {
      id: `sent-${Date.now()}`,
      folder: "sent",
      from: `${username} (tú)`,
      to: draftTo.trim() || "destinatario@nova.demo",
      subject: draftSubject.trim() || "(sin asunto)",
      body: draftBody,
      time: "Ahora",
      unread: false,
    };
    setMessages((previous) => [newMessage, ...previous]);
    setFolder("sent");
    setSelectedId(newMessage.id);
    setIsComposeOpen(false);
    setDraftTo("");
    setDraftSubject("");
    setDraftBody("");
  };

  return (
    <div className="mail-app">
      <aside className="mail-sidebar">
        <p className="mail-sidebar__brand">
          <FontAwesomeIcon icon={faEnvelope} /> Correo NOVA
        </p>

        <button
          type="button"
          className="mail-compose-button"
          onClick={() => setIsComposeOpen(true)}
        >
          <FontAwesomeIcon icon={faPen} /> <span>Redactar</span>
        </button>

        <nav className="mail-folders" aria-label="Carpetas de correo">
          <button
            type="button"
            className={`mail-folder${folder === "inbox" ? " is-active" : ""}`}
            onClick={() => handleSelectFolder("inbox")}
            aria-current={folder === "inbox" || undefined}
          >
            <FontAwesomeIcon icon={faInbox} /> <span>Entradas</span>
            {unreadInboxCount > 0 && (
              <span className="mail-folder__badge">{unreadInboxCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`mail-folder${folder === "sent" ? " is-active" : ""}`}
            onClick={() => handleSelectFolder("sent")}
            aria-current={folder === "sent" || undefined}
          >
            <FontAwesomeIcon icon={faPaperPlane} /> <span>Enviados</span>
            {sentCount > 0 && (
              <span className="mail-folder__badge">{sentCount}</span>
            )}
          </button>
        </nav>
      </aside>

      <section className="mail-list" aria-label="Lista de mensajes">
        <div className="mail-search">
          <FontAwesomeIcon icon={faMagnifyingGlass} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar en el correo"
            aria-label="Buscar en el correo"
            autoComplete="off"
          />
        </div>

        <div className="mail-list__items">
          {visibleMessages.map((message) => (
            <button
              key={message.id}
              type="button"
              className={`mail-item${message.id === selectedId && !isComposeOpen ? " is-selected" : ""}${message.unread ? " is-unread" : ""}`}
              onClick={() => handleSelectMessage(message.id)}
            >
              <span className="mail-item__avatar" aria-hidden="true">
                {message.from.charAt(0).toUpperCase()}
              </span>
              <span className="mail-item__texts">
                <span className="mail-item__from">{message.from}</span>
                <span className="mail-item__subject">{message.subject}</span>
                <span className="mail-item__snippet">{getSnippet(message)}</span>
              </span>
              <span className="mail-item__time">{message.time}</span>
            </button>
          ))}

          {visibleMessages.length === 0 && (
            <p className="mail-list__empty">Sin mensajes en esta carpeta.</p>
          )}
        </div>
      </section>

      <main className="mail-main">
        {isComposeOpen ? (
          <form className="mail-compose" onSubmit={handleSend}>
            <h2>Nuevo mensaje</h2>
            <label htmlFor="mail-to">Para</label>
            <input
              id="mail-to"
              value={draftTo}
              onChange={(event) => setDraftTo(event.target.value)}
              placeholder="destinatario@nova.demo"
              autoComplete="off"
            />
            <label htmlFor="mail-subject">Asunto</label>
            <input
              id="mail-subject"
              value={draftSubject}
              onChange={(event) => setDraftSubject(event.target.value)}
              placeholder="Asunto del mensaje"
              autoComplete="off"
            />
            <label htmlFor="mail-body">Mensaje</label>
            <textarea
              id="mail-body"
              value={draftBody}
              onChange={(event) => setDraftBody(event.target.value)}
              placeholder="Escribe el contenido (simulación)…"
              rows={10}
            />
            <p className="mail-compose__note">
              Demo visual: al enviar solo se guarda una copia local en
              Enviados. El envío real llegará con el backend.
            </p>
            <div className="mail-compose__actions">
              <button
                type="button"
                className="mail-button mail-button--ghost"
                onClick={() => setIsComposeOpen(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="mail-button">
                <FontAwesomeIcon icon={faPaperPlane} /> Enviar (demo)
              </button>
            </div>
          </form>
        ) : selectedMessage ? (
          <article className="mail-reading">
            <h2>{selectedMessage.subject}</h2>
            <div className="mail-reading__meta">
              <span className="mail-item__avatar" aria-hidden="true">
                {selectedMessage.from.charAt(0).toUpperCase()}
              </span>
              <div>
                <p className="mail-reading__from">{selectedMessage.from}</p>
                <p className="mail-reading__to">
                  Para: {selectedMessage.to} · {selectedMessage.time}
                </p>
              </div>
            </div>
            <div className="mail-reading__body">
              {selectedMessage.body.split("\n").map((paragraph, index) => (
                <p key={index}>{paragraph || "\u00A0"}</p>
              ))}
            </div>
            <div className="mail-reading__actions">
              <button type="button" className="mail-button mail-button--ghost" disabled title="Disponible en la fase de simulación">
                <FontAwesomeIcon icon={faReply} /> Responder
              </button>
            </div>
          </article>
        ) : (
          <p className="mail-main__empty">Selecciona un mensaje para leerlo.</p>
        )}
      </main>
    </div>
  );
}
