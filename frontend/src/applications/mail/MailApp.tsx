import {
  faInbox,
  faMagnifyingGlass,
  faPaperPlane,
  faPen,
  faReply,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { Socket } from "socket.io-client";
import { useEffect, useState, type FormEvent } from "react";
import type { DesktopRole } from "../../services/auth";
import { API_BASE_URL } from "../../services/auth";
import { useToast } from "../../hooks/useToast";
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
  /** Si es true, el correo llegó por primera vez y aún no se ha visto. */
  isNew?: boolean;
  /** Campos del servidor SQLite (opcionales, se usan al mapear). */
  created_at?: number;
  is_read?: number;
  is_new?: number;
}

// Buzón de ejemplo de la víctima.
// Se dejaron solo correos no bancarios para que la bandeja empiece limpia
// y el correo del atacante sea el protagonista de la demostración.
const VICTIM_EXAMPLE_MESSAGES: MailMessage[] = [
  {
    id: "m-school",
    folder: "inbox",
    from: "Equipo de exposición <hola@nova.local>",
    to: "david@nova.local",
    subject: "Nos vemos en la exposición de seguridad",
    body: "Hola,\n\nMañana presentamos Phishing Lab. Recuerda ensayar el flujo completo con el atacante antes de la clase.\n\n— Equipo Nova",
    time: "Lun",
    unread: false,
  },
  {
    id: "m-streaming",
    folder: "inbox",
    from: "Nova Streaming <novedades@nova-streaming.local>",
    to: "david@nova.local",
    subject: "Tu resumen de series de esta semana",
    body: "Hola,\n\nEstas son las novedades de esta semana según tus gustos.\n\nLa nueva temporada de tu serie favorita ya está disponible.\n\n— Nova Streaming",
    time: "Dom",
    unread: false,
  },
  {
    id: "m-family",
    folder: "inbox",
    from: "Mamá <mama@nova.local>",
    to: "david@nova.local",
    subject: "Recuerda tu cita del viernes",
    body: "Hola,\n\nRecuerda que el viernes tienes tu cita. Salimos a las cuatro, no llegues tarde.\n\nUn abrazo,\nMamá",
    time: "Sáb",
    unread: false,
  },
  {
    id: "m-store",
    folder: "inbox",
    from: "Tienda Nova <pedidos@tienda-nova.local>",
    to: "david@nova.local",
    subject: "Tu pedido fue entregado",
    body: "Hola,\n\nTu pedido fue entregado.\n\nProducto: Artículo comprado\nEstado: entregado\n\n— Tienda Nova",
    time: "Vie",
    unread: false,
  },
];

function getSnippet(message: MailMessage): string {
  const firstLine = message.body.split("\n").find((line) => line.trim());
  return firstLine ? firstLine.trim().slice(0, 90) : "";
}

interface MailAppProps {
  username: string;
  /** Nombre de visualización (puede ser un alias ficticio si el atacante lo cambió). */
  displayName: string;
  desktopRole: DesktopRole;
  socket: Socket | null;
  sessionToken: string;
}

/**
 * App de correo de NOVA OS.
 * Cuando el atacante envía un mensaje, se emite por Socket.IO y la
 * víctima lo recibe en tiempo real en su bandeja de entrada.
 */
export function MailApp({ username, displayName, desktopRole, socket, sessionToken }: MailAppProps) {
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
  const { show } = useToast();

  // Cargar correos recibidos y enviados desde el backend para que no se borren al recargar.
  useEffect(() => {
    if (!socket?.connected || !username || !sessionToken) return;

    const loadEmails = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/web/emails`, {
          headers: { Authorization: `Bearer ${sessionToken}` },
        });
        if (!response.ok) return;
        const data = await response.json();
        const serverMails = (data as { emails: MailMessage[] }).emails ?? [];

        // Mapear correos del servidor al formato local
        const mapped = serverMails.map((m) => ({
          id: `server-${m.id}`,
          folder: "inbox" as MailFolder,
          from: m.from ?? "Remitente desconocido",
          to: m.to ?? "",
          subject: m.subject ?? "Sin asunto",
          body: m.body ?? "",
          time: m.created_at
            ? new Date(m.created_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          unread: m.is_read === 0,
          isNew: m.is_new === 1,
        }));

        setMessages((prev) => [
          ...prev.filter((m) => m.folder === "sent"),
          ...mapped,
        ]);
      } catch {
        // Si falla, seguimos con lo local.
      }
    };

    loadEmails();

    // También cargar correos enviados
    fetch(`${API_BASE_URL}/web/sent-mails/${encodeURIComponent(username)}`, {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    })
      .then((r) => r.json())
      .then((data) => {
        const mails = (data as { mails: MailMessage[] }).mails ?? [];
        setMessages((prev) => [
          ...prev.filter((m) => m.folder === "inbox"),
          ...mails.map((m) => ({ ...m, folder: "sent" as MailFolder })),
        ]);
      })
      .catch(() => {
        // Si falla, seguimos con lo local.
      });
  }, [socket, username, sessionToken]);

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

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const newMessage: MailMessage = {
      id: `sent-${Date.now()}`,
      folder: "sent",
      from: `${username} (tú)`,
      to: draftTo.trim() || "destinatario@nova.local",
      subject: draftSubject.trim() || "(sin asunto)",
      body: draftBody,
      time: "Ahora",
      unread: false,
    };

    try {
      // Persistir el correo en el backend
      await fetch(`${API_BASE_URL}/web/emails`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({
          from_username: `${username} (tú)`,
          to_username: draftTo.trim() || "destinatario@nova.local",
          subject: draftSubject.trim() || "(sin asunto)",
          body: draftBody,
        }),
      });
    } catch {
      // Si falla el servidor, igual mostramos localmente
    }

    setMessages((previous) => [newMessage, ...previous]);
    setFolder("sent");
    setSelectedId(newMessage.id);
    setIsComposeOpen(false);
    setDraftTo("");
    setDraftSubject("");
    setDraftBody("");

    // Emitir evento de tiempo real para que la víctima lo reciba
    if (socket?.connected) {
      socket.emit("simulation:event", {
        event: "mail:received",
        from: `${username} (tú)`,
        to: newMessage.to,
        subject: newMessage.subject,
        body: newMessage.body,
        time: newMessage.time,
      });
    }
  };

  // Escuchar eventos de correo entrante en tiempo real
  useEffect(() => {
    if (!socket) return;

    const handleMailReceived = (data: {
      from: string;
      to: string;
      subject: string;
      body: string;
      time: string;
    }) => {
    // Solo mostramos si va dirigido a este usuario (por simplicidad, cualquier correo entrante)
      const receivedMessage: MailMessage = {
        id: `received-${Date.now()}`,
        folder: "inbox",
        from: data.from ?? "Remitente desconocido",
        to: data.to ?? "",
        subject: data.subject ?? "Sin asunto",
        body: data.body ?? "",
        time: data.time ?? new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        unread: true,
        isNew: true,
      };

      setMessages((previous) => [receivedMessage, ...previous]);
      setSelectedId(receivedMessage.id);
      setFolder("inbox");

      // Mostrar notificación tipo toast
      show(
        `Nuevo correo de ${data.from}: ${data.subject}`,
        "alert",
      );
    };

    socket.on("mail:received", handleMailReceived);

    return () => {
      socket.off("mail:received", handleMailReceived);
    };
  }, [socket, show]);

  return (
    <div className="mail-app">
      <aside className="mail-sidebar">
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
                <span className={`mail-item__subject${message.isNew ? " is-new" : ""}`}>
                  {message.subject}
                  {message.isNew && (
                    <span className="mail-item__new-badge" />
                  )}
                </span>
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
              placeholder="usuario del destinatario (ej. david_perez)"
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
              placeholder="Escribe el contenido…"
              rows={10}
            />
            <div className="mail-compose__actions">
              <button
                type="button"
                className="mail-button mail-button--ghost"
                onClick={() => setIsComposeOpen(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="mail-button">
                <FontAwesomeIcon icon={faPaperPlane} /> Enviar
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
              <button type="button" className="mail-button mail-button--ghost" disabled>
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
