import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import "./TerminalApp.css";

interface TerminalLine {
  id: number;
  kind: "command" | "output";
  text: string;
}

const HELP_LINES = [
  "Comandos disponibles:",
  "  help        Muestra esta ayuda",
  "  whoami      Usuario de la sesión",
  "  pwd         Carpeta actual (simulada)",
  "  ls          Lista archivos virtuales",
  "  date        Fecha y hora actuales",
  "  echo texto  Repite el texto",
  "  simulacion  Estado de la demostración",
  "  neofetch    Información del sistema ficticio",
  "  clear       Limpia la pantalla",
  "  exit        Cierra la terminal",
];

interface TerminalAppProps {
  username: string;
  /** Cierra la ventana de la terminal (comando exit/salir). */
  onCloseWindow?: () => void;
}

/**
 * Terminal ficticia de NOVA OS (idea.md §11.1).
 * Solo interpreta comandos educativos predefinidos: nunca ejecuta
 * comandos reales del sistema operativo.
 */
export function TerminalApp({ username, onCloseWindow }: TerminalAppProps) {
  const [lines, setLines] = useState<TerminalLine[]>([
    {
      id: 1,
      kind: "output",
      text: "NOVA OS Terminal — modo simulación (sin acceso al sistema real).",
    },
    { id: 2, kind: "output", text: "Escribe «help» para ver los comandos." },
  ]);
  const [draft, setDraft] = useState("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number | null>(null);

  const nextLineIdRef = useRef(3);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const prompt = `${username}@nova:~$`;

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
        appendLines([{ kind: "output", text: username }]);
        break;
      case "pwd":
        appendLines([{ kind: "output", text: `/home/${username}` }]);
        break;
      case "ls":
        appendLines([
          { kind: "output", text: "Documentos  Descargas  Escritorio  demo_phi" },
          { kind: "output", text: "(contenido ficticio de la simulación)" },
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
      case "simulacion":
      case "estado":
        appendLines([
          { kind: "output", text: "Phishing Lab — simulación educativa" },
          { kind: "output", text: `Usuario: ${username}` },
          { kind: "output", text: "Rol: atacante" },
          { kind: "output", text: "Terminal: ficticia, sin comandos reales" },
        ]);
        break;
      case "neofetch":
        appendLines([
          { kind: "output", text: "NOVA OS (simulado)" },
          { kind: "output", text: "Kernel: nova-kernel-demo" },
          { kind: "output", text: "Shell: nova-sh (ficticia)" },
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
            className={`terminal-app__line terminal-app__line--${line.kind}`}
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
