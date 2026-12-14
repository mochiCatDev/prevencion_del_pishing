import { useState, type FormEvent } from "react";
import {
  login,
  type DesktopRole,
  type LoginResult,
} from "../../services/auth";
import "./LoginScreen.css";

// Perfiles visibles en la pantalla de inicio (sin contraseñas: esas solo
// las conoce el backend).
const PROFILES = [
  {
    username: "mochicatdev",
    roleLabel: "Administrador",
    isAdmin: true,
    avatar: "/perfiles/mochicatdev.png",
  },
  {
    username: "david_perez",
    roleLabel: "Usuario",
    isAdmin: false,
    avatar: "/perfiles/david_perez.png",
  },
  {
    username: "invitado",
    roleLabel: "Invitado",
    isAdmin: false,
    avatar: "/perfiles/invitado.png",
  },
] as const;

interface LoginScreenProps {
  onLoginSuccess: (result: LoginResult) => void;
}

/** Pantalla de inicio de sesión de NOVA OS, previa al escritorio. */
export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [selectedUsername, setSelectedUsername] = useState<string>(
    PROFILES[0].username,
  );
  const [password, setPassword] = useState("");
  const [desktopRole, setDesktopRole] = useState<DesktopRole>("attacker");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedProfile =
    PROFILES.find((profile) => profile.username === selectedUsername) ??
    PROFILES[0];

  const handleProfileSelect = (username: string) => {
    setSelectedUsername(username);
    setPassword("");
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      const requestedRole = selectedProfile.isAdmin ? desktopRole : "victim";
      const result = await login(selectedUsername, password, requestedRole);
      onLoginSuccess(result);
      return;
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "No se pudo iniciar sesión. Inténtalo de nuevo.",
      );
    }
    setIsSubmitting(false);
  };

  return (
    <main className="auth-screen">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-card__side">
          <p className="auth-brand">NOVA OS</p>
        <h1>Iniciar sesión</h1>
        <p className="auth-subtitle">Bienvenido a NOVA OS</p>

        <div className="auth-profiles" role="group" aria-label="Selecciona tu usuario">
          {PROFILES.map((profile) => {
            const isSelected = profile.username === selectedUsername;
            return (
              <button
                key={profile.username}
                type="button"
                className={`auth-profile${isSelected ? " is-selected" : ""}`}
                onClick={() => handleProfileSelect(profile.username)}
                aria-pressed={isSelected}
              >
                <img
                  className="auth-profile__avatar"
                  src={profile.avatar}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                />
                <span className="auth-profile__name">{profile.username}</span>
                <span className="auth-profile__role">{profile.roleLabel}</span>
              </button>
            );
          })}
          </div>
        </div>

        <div className="auth-card__main">
          <label className="auth-field" htmlFor="auth-password">
          Contraseña
        </label>
        <input
          id="auth-password"
          className="auth-input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Escribe tu contraseña"
        />

        {selectedProfile.username === "invitado" && (
          <p className="auth-note">Contraseña del invitado: 123456</p>
        )}

        {selectedProfile.isAdmin ? (
          <fieldset className="auth-role">
            <legend>Entrar como</legend>
            <label>
              <input
                type="radio"
                name="desktop-role"
                value="attacker"
                checked={desktopRole === "attacker"}
                onChange={() => setDesktopRole("attacker")}
              />
              Atacante
            </label>
            <label>
              <input
                type="radio"
                name="desktop-role"
                value="victim"
                checked={desktopRole === "victim"}
                onChange={() => setDesktopRole("victim")}
              />
              Víctima
            </label>
          </fieldset>
        ) : (
          <p className="auth-note">Entrará como víctima.</p>
        )}

        {error !== null && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="auth-submit"
          disabled={isSubmitting || password.length === 0}
        >
            {isSubmitting ? "Entrando…" : "Iniciar sesión"}
          </button>
        </div>
      </form>
    </main>
  );
}
