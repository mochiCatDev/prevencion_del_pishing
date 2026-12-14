import { useEffect, useState } from "react";
import { LoginScreen } from "./applications/auth/LoginScreen";
import { Desktop } from "./desktop/components/Desktop";
import {
  fetchCurrentSession,
  logout,
  type AuthenticatedUser,
  type LoginResult,
} from "./services/auth";

/** Clave en localStorage donde vive solo el token de sesión (nunca la contraseña). */
const SESSION_TOKEN_KEY = "phishing-lab:session-token";

type AuthGateState = "checking" | "login" | "authenticated";

/**
 * Puerta de sesión: comprueba el token guardado contra el backend.
 * Sin sesión válida -> pantalla de login. Con sesión -> escritorio.
 */
export default function App() {
  // Sin token ni siquiera hace falta comprobar: directo al login.
  const [authState, setAuthState] = useState<AuthGateState>(() =>
    window.localStorage.getItem(SESSION_TOKEN_KEY) ? "checking" : "login",
  );
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const token = window.localStorage.getItem(SESSION_TOKEN_KEY);
    if (!token) {
      return;
    }

    fetchCurrentSession(token)
      .then((user) => {
        if (cancelled) return;
        setSessionToken(token);
        setCurrentUser(user);
        setAuthState("authenticated");
      })
      .catch(() => {
        if (cancelled) return;
        window.localStorage.removeItem(SESSION_TOKEN_KEY);
        setAuthState("login");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLoginSuccess = (result: LoginResult) => {
    window.localStorage.setItem(SESSION_TOKEN_KEY, result.token);
    setSessionToken(result.token);
    setCurrentUser(result.user);
    setAuthState("authenticated");
  };

  const handleLogout = () => {
    const tokenToInvalidate = sessionToken;
    setCurrentUser(null);
    setSessionToken(null);
    setAuthState("login");
    window.localStorage.removeItem(SESSION_TOKEN_KEY);
    if (tokenToInvalidate) {
      // Best effort: invalida el token en el servidor sin bloquear la UI.
      void logout(tokenToInvalidate).catch(() => undefined);
    }
  };

  if (authState === "checking") {
    return (
      <div className="auth-loading">
        <p>Comprobando sesión…</p>
      </div>
    );
  }

  if (authState === "authenticated" && currentUser !== null) {
    return (
      <Desktop
        username={currentUser.username}
        accountRole={currentUser.role}
        desktopRole={currentUser.desktopRole}
        sessionToken={sessionToken ?? ""}
        onLogout={handleLogout}
      />
    );
  }

  return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
}
