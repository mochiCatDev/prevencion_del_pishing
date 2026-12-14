/**
 * Cliente de autenticación: habla con el backend propio (idea.md §12).
 * Aquí nunca se guarda la contraseña: solo el token de sesión recibido.
 */

export const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

/** Tipo de cuenta en el sistema. */
export type AccountRole = "admin" | "user";

/** Computadora de la simulación en la que entra el usuario. */
export type DesktopRole = "attacker" | "victim";

export interface AuthenticatedUser {
  username: string;
  role: AccountRole;
  desktopRole: DesktopRole;
}

export interface LoginResult {
  token: string;
  user: AuthenticatedUser;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof (data as { error: unknown }).error === "string"
  ) {
    return (data as { error: string }).error;
  }
  return fallback;
}

/** Inicia sesión en el backend y devuelve el token + usuario. */
export async function login(
  username: string,
  password: string,
  desktopRole: DesktopRole,
): Promise<LoginResult> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password, desktopRole }),
  });
  const data = await readJson(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "No se pudo iniciar sesión"));
  }

  const result = data as LoginResult;
  if (typeof result.token !== "string" || !result.user) {
    throw new Error("Respuesta no válida del servidor");
  }
  return result;
}

/** Valida el token guardado y devuelve el usuario de la sesión. */
export async function fetchCurrentSession(
  token: string,
): Promise<AuthenticatedUser> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await readJson(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Sesión no válida"));
  }

  return (data as { user: AuthenticatedUser }).user;
}

/** Invalida el token en el servidor (best effort: la UI limpia igualmente). */
export async function logout(token: string): Promise<void> {
  await fetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}
