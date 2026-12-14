import { API_BASE_URL } from "../../services/auth";
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import "./TerminalApp.css";

interface TerminalLine {
  id: number;
  kind: "command" | "output";
  text: string;
  /** Si es true, se muestra en rojo (error del sistema). */
  error?: boolean;
}

const HELP_LINES = [
  "Comandos disponibles:",
  "  help        Muestra esta ayuda",
  "  whoami      Usuario de la sesión (incluye alias si está activo)",
  "  pwd         Carpeta actual",
  "  ls          Lista archivos virtuales",
  "  date        Fecha y hora actuales",
  "  echo texto  Repite el texto",
  "  alias <nombre>  Cambia tu nombre de visualización (suplantación de identidad)",
  "  cuentas       Ver todas las cuentas bancarias y saldos (solo atacante)",
  "  credenciales  Ver credenciales robadas mediante phishing (solo atacante)",
  "  estado      Estado de la sesión",
  "  neofetch    Información del sistema",
  "  clear       Limpia la pantalla",
  "  exit        Cierra la terminal",
];

interface TerminalAppProps {
  username: string;
  /** Nombre de visualización actual (puede ser un alias ficticio). */
  alias: string | null;
  /** Callback para cambiar la identidad desde la terminal. */
  onAliasChange?: (name: string) => void;
  /** Token de sesión de NOVA OS para autenticar contra el banco. */
  sessionToken: string;
  /** Cierra la ventana de la terminal (comando exit/salir). */
  onCloseWindow?: () => void;
}

/**
 * Terminal ficticia de NOVA OS (idea.md §11.1).
 * Solo interpreta comandos educativos predefinidos: nunca ejecuta
 * comandos reales del sistema operativo.
 */
export function TerminalApp({ username, alias, onAliasChange, sessionToken, onCloseWindow }: TerminalAppProps) {
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 1,
      kind: "output",
      text: "NOVA OS Terminal",
    },
    { id: 2, kind: "output", text: "Escribe «help» para ver los comandos." },
  ]);
  const [draft, setDraft] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);
  // Nombre mostrado en el prompt: usa el alias si está activo.
  const displayName = useMemo(() => alias ?? username, [alias, username]);

  const nextLineIdRef = useRef(3);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const prompt = `${displayName}@nova:~$`;

  useEffect(() => {
    const element = scrollRef.current;
    if (element) {
      element.scrollTop = element.scrollHeight;
    }
  }, [lines]);

  const appendLines = (newLines: Array<Omit<TerminalLine, "id">>) => {
    setLines((previous) => [
      ...previous,
      ...newLines.map((line) => {
        const withId = { ...line, id: nextLineIdRef.current };
        nextLineIdRef.current += 1;
        return withId;
      }),
    ]);
  };

  const executeCommand = (rawCommand: string) => {
    const command = rawCommand.trim();
    const [name = "", ...args] = command.split(/\s+/);
    const argument = args.join(" ");

    if (command) {
      appendLines([{ kind: "command", text: `${prompt} ${command}` }]);
      setCommandHistory((previous) => [...previous, command]);
    }
    setHistoryIndex(null);

    switch (name) {
      case "":
        break;
      case "clear":
        setLines([]);
        break;
      case "exit":
      case "salir":
        onCloseWindow?.();
        break;
      case "help":
        appendLines(HELP_LINES.map((text) => ({ kind: "output" as const, text })));
        break;
      case "whoami":
        appendLines([
          { kind: "output" as const, text: displayName },
          { kind: "output" as const, text: alias ? `(suplantando como: ${alias})` : "" },
        ].filter(Boolean));
        break;
      case "pwd":
        appendLines([{ kind: "output", text: `/home/${username}` }]);
        break;
      case "alias": {
        if (!argument) {
          appendLines([
            { kind: "output", text: `Alias actual: ${alias ?? "(ninguno)"}` },
          ]);
          break;
        }
        onAliasChange?.(argument);
        appendLines([
          { kind: "output", text: `Identidad cambiada a: ${argument}` },
          { kind: "output", text: "Ahora tus correos se enviarán con este nombre." },
        ]);
        break;
      }
      case "ls":
        appendLines([
          { kind: "output", text: "Documentos  Descargas  Escritorio  proyectos" },
        ]);
        break;
      case "date":
        appendLines([
          {
            kind: "output",
            text: new Date().toLocaleString("es-ES"),
          },
        ]);
        break;
      case "echo":
        appendLines([{ kind: "output", text: argument }]);
        break;
      case "fuerza-bruta": {
        (async () => {
          if (!sessionToken) {
            appendLines([
              { kind: "output" as const, text: "Error: No hay sesión de NOVA OS activa." },
            ]);
            return;
          }

          const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
          const spinnerChars = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

          const addLine = (text: string, error = false) => {
            appendLines([{ kind: "output" as const, text, error }]);
          };

          const progressBar = (percent: number) => {
            const total = 20;
            const filled = Math.round((percent / 100) * total);
            const bar = "█".repeat(filled) + "░".repeat(total - filled);
            return `[${bar}] ${percent}%`;
          };

          addLine("Iniciando ataque de fuerza bruta contra mi-banco.local...");

          for (let i = 0; i < 100; i += 5) {
            const spinner = spinnerChars[Math.floor(i / 5) % spinnerChars.length];
            appendLines([
              { kind: "output" as const, text: `${spinner} ${progressBar(i)} Crackeando contraseña...` },
            ]);
            await sleep(200);
          }

          addLine("");
          addLine("Probando contraseña: admin123...");
          await sleep(300);
          addLine("Probando contraseña: password...");
          await sleep(300);
          addLine("Probando contraseña: 123456...");
          await sleep(300);
          addLine("Probando contraseña: banco2024...");
          await sleep(300);
          addLine("");
          addLine("[ERROR] Acceso denegado: contraseña incorrecta.", true);
          addLine("[!] Firewall detectó actividad sospechosa. IP bloqueada temporalmente.", true);
          addLine("");
        })();
        break;
      }
      case "cuentas": {
        (async () => {
          if (!sessionToken) {
            appendLines([
              { kind: "output" as const, text: "Error: No hay sesión de NOVA OS activa." },
            ]);
            return;
          }
          try {
            const response = await fetch(`${API_BASE_URL}/banco/cuentas`, {
              headers: { Authorization: `Bearer ${sessionToken}` },
            });
            if (!response.ok) {
              appendLines([
                { kind: "output" as const, text: `Error ${response.status}: No se pudieron obtener las cuentas.` },
              ]);
              return;
            }
            const data = await response.json();
            const cuentas = (data as { cuentas: Array<{ username: string; saldo: number }> }).cuentas ?? [];
            if (cuentas.length === 0) {
              appendLines([{ kind: "output" as const, text: "No hay cuentas registradas." }]);
              return;
            }
            const lines: Array<Omit<TerminalLine, "id">> = [
              { kind: "output" as const, text: "CUENTAS BANCARIAS:" },
              { kind: "output" as const, text: "------------------------------" },
            ];
            for (const c of cuentas) {
              lines.push({ kind: "output" as const, text: `${`${c.username}@nova.local`.padEnd(34)} | $${c.saldo.toLocaleString()}` });
            }
            appendLines(lines);
          } catch {
            appendLines([
              { kind: "output" as const, text: "Error de conexión al consultar cuentas." },
            ]);
          }
        })();
        break;
      }
      case "credenciales": {
        (async () => {
          if (!sessionToken) {
            appendLines([
              { kind: "output" as const, text: "Error: No hay sesión de NOVA OS activa." },
            ]);
            return;
          }
          try {
            const response = await fetch(`${API_BASE_URL}/web/phishing-captured`, {
              headers: { Authorization: `Bearer ${sessionToken}` },
            });
            if (!response.ok) {
              appendLines([
                { kind: "output" as const, text: `Error ${response.status}: No se pudieron obtener las credenciales.` },
              ]);
              return;
            }
            const data = await response.json();
            const creds = (data as { credentials: Array<{ victim_username: string; original_password: string; new_password: string; attacker_username: string; captured_at: number }> }).credentials ?? [];
            if (creds.length === 0) {
              appendLines([{ kind: "output" as const, text: "No hay credenciales capturadas aún." }]);
              return;
            }
            const lines: Array<Omit<TerminalLine, "id">> = [
              { kind: "output" as const, text: "CREDENCIALES ROBADAS:" },
              { kind: "output" as const, text: "=========================" },
            ];
            for (const c of creds) {
              lines.push({ kind: "output" as const, text: `Víctima: ${c.victim_username}` });
              lines.push({ kind: "output" as const, text: `  Contraseña original: ${c.original_password}` });
              lines.push({ kind: "output" as const, text: `  Nueva contraseña: ${c.new_password}` });
              lines.push({ kind: "output" as const, text: `  Capturado: ${new Date(c.captured_at).toLocaleString()}` });
              lines.push({ kind: "output" as const, text: "" });
            }
            appendLines(lines);
          } catch {
            appendLines([
              { kind: "output" as const, text: "Error de conexión al obtener credenciales." },
            ]);
          }
        })();
        break;
      }
      case "simulacion":
      case "estado": {
        const lines: Array<Omit<TerminalLine, "id">> = [
          { kind: "output" as const, text: "Phishing Lab" },
          { kind: "output" as const, text: `Usuario: ${username}` },
        ];
        if (alias) {
          lines.push({ kind: "output" as const, text: `Identidad visible: ${alias}` });
        }
        lines.push(
          { kind: "output" as const, text: "Rol: atacante" },
          { kind: "output" as const, text: "Equipo: NOVA OS" },
        );
        appendLines(lines);
        break;
      }
      case "neofetch":
        appendLines([
          { kind: "output", text: "NOVA OS" },
          { kind: "output", text: `Usuario: ${displayName}` },
          { kind: "output", text: "Kernel: nova-kernel" },
          { kind: "output", text: "Shell: nova-sh" },
          { kind: "output", text: "Escritorio: NOVA OS" },
        ]);
        break;
      default:
        appendLines([
          {
            kind: "output",
            text: `nova-sh: comando no encontrado: ${name}. Escribe «help».`,
          },
        ]);
        break;
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    executeCommand(draft);
    setDraft("");
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (commandHistory.length === 0) return;
    event.preventDefault();

    if (event.key === "ArrowUp") {
      const nextIndex =
        historyIndex === null
          ? commandHistory.length - 1
          : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setDraft(commandHistory[nextIndex]);
      return;
    }

    if (historyIndex === null) return;
    const nextIndex = historyIndex + 1;
    if (nextIndex >= commandHistory.length) {
      setHistoryIndex(null);
      setDraft("");
    } else {
      setHistoryIndex(nextIndex);
      setDraft(commandHistory[nextIndex]);
    }
  };

  return (
    <div
      className="terminal-app"
      ref={scrollRef}
      onClick={() => inputRef.current?.focus()}
    >
      <div className="terminal-app__lines" aria-live="polite">
        {lines.map((line) => (
          <p
            key={line.id}
            className={`terminal-app__line terminal-app__line--${line.kind}${line.error ? ' terminal-app__line--error' : ''}`}
          >
            {line.text}
          </p>
        ))}
      </div>

      <form className="terminal-app__prompt-row" onSubmit={handleSubmit}>
        <span className="terminal-app__prompt" aria-hidden="true">
          {prompt}
        </span>
        <input
          ref={inputRef}
          className="terminal-app__input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleInputKeyDown}
          aria-label="Entrada de comandos de la terminal"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          autoFocus
        />
      </form>
    </div>
  );
}
