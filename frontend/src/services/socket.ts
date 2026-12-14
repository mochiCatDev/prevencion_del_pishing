import { io, type Socket } from "socket.io-client";

/** URL del backend. En producción apunta a tu instancia de Render. */
const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ?? "http://localhost:3000";

let socket: Socket | null = null;

/**
 * Conecta el escritorio al backend de tiempo real.
 * El token de sesión se envía en el handshake para que el servidor
 * sepa quién es cada participante (atacante o víctima).
 */
export function connectSocket(token: string): Socket {
  if (socket && socket.connected) {
    socket.auth = { token };
    return socket;
  }

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
  });

  return socket;
}

/** Devuelve la instancia activa, o null si no está conectada. */
export function getSocket(): Socket | null {
  return socket;
}

/** Desconecta el escritorio del backend. */
export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

/**
 * Tipos de eventos de la simulación (idea.md §12.4).
 * Se emiten y se escuchan entre los dos escritorios a través del backend.
 */
export type SimulationEvent =
  | "simulation:started"
  | "mail:received"
  | "mail:opened"
  | "simulation:alert"
  | "bank:transfer"
  | "simulation:completed";
