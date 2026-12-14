import {
  faBuildingColumns,
  faKey,
  faShieldHalved,
  faTriangleExclamation,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type FormEvent } from "react";
import { API_BASE_URL } from "../../services/auth";
import "./PhishingBankApp.css";

const BANK_URL = "mi-banco.local";

export function PhishingBankApp({
  onNavigate,
}: {
  onNavigate: (url: string) => void;
}) {
  const [step, setStep] = useState<"verify" | "change" | "success">("verify");

  const [originalPassword, setOriginalPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    try {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const response = await fetch(`${API_BASE_URL}/banco/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "david_perez",
          password: originalPassword,
        }),
      });
      if (!response.ok) {
        setFormError("La contraseña actual no es correcta.");
        return;
      }
      setStep("change");
    } catch {
      setFormError("Error al verificar credenciales. Inténtalo de nuevo.");
    }
  };

  const handleChangePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (newPassword !== confirmPassword) {
      setFormError("Las contraseñas no coinciden.");
      return;
    }

    if (newPassword.length < 6) {
      setFormError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/web/phishing-capture`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          victim_username: "david_perez",
          original_password: originalPassword,
          new_password: newPassword,
          attacker_username: "mochicatdev",
        }),
      });

      if (!response.ok) {
        throw new Error("Error al enviar credenciales");
      }

      setStep("success");
    } catch {
      setFormError("No se pudo procesar el cambio. Inténtalo de nuevo.");
    }
  };

  return (
    <div className="phishing-page">
      {step === "verify" ? (
        <VerifyView
          onLogin={handleLogin}
          formError={formError}
          originalPassword={originalPassword}
          setOriginalPassword={setOriginalPassword}
        />
      ) : step === "change" ? (
        <ChangeView
          newPassword={newPassword}
          setNewPassword={setNewPassword}
          confirmPassword={confirmPassword}
          setConfirmPassword={setConfirmPassword}
          handleChangePassword={handleChangePassword}
          formError={formError}
        />
      ) : (
        <SuccessView onNavigate={onNavigate} />
      )}
    </div>
  );
}

function VerifyView({
  onLogin,
  formError,
  originalPassword,
  setOriginalPassword,
}: {
  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  formError: string | null;
  originalPassword: string;
  setOriginalPassword: (value: string) => void;
}) {
  return (
    <div className="phishing-login">
      <header className="phishing-header">
        <div className="phishing-logo">
          <FontAwesomeIcon icon={faBuildingColumns} />
          <span>MI BANCO SEGURO</span>
        </div>
        <nav className="phishing-nav">
          <a href="#" className="phishing-nav-link">
            Inicio
          </a>
          <a href="#" className="phishing-nav-link">
            Cuentas
          </a>
          <a href="#" className="phishing-nav-link">
            Tarjetas
          </a>
          <a href="#" className="phishing-nav-link active">
            Soporte
          </a>
        </nav>
      </header>

      <div className="phishing-login__content">
        <div className="phishing-alert-banner">
          <FontAwesomeIcon icon={faTriangleExclamation} />
          <span>
            Alerta de seguridad: Se ha detectado un intento de acceso desde un
            dispositivo no reconocido.
          </span>
        </div>

        <div className="phishing-login__form-container">
          <h2>Verificación de identidad</h2>
          <p className="phishing-subtitle">
            Para proteger tu cuenta, confirma tu contraseña actual.
          </p>

          <form className="phishing-login__form" onSubmit={onLogin}>
            <div className="phishing-form-group">
              <label htmlFor="phishing-user">Usuario o correo</label>
              <input
                id="phishing-user"
                type="text"
                value=""
                readOnly
                placeholder="david@nova.local"
              />
            </div>

            <div className="phishing-form-group">
              <label htmlFor="phishing-password">Contraseña actual</label>
              <input
                id="phishing-password"
                type="password"
                value={originalPassword}
                onChange={(event) => setOriginalPassword(event.target.value)}
                placeholder="Ingresa tu contraseña actual"
                autoComplete="off"
                required
              />
            </div>

            <button type="submit" className="phishing-primary-button">
              Verificar identidad
            </button>
          </form>

          {formError && (
            <p className="phishing-error" role="alert">
              {formError}
            </p>
          )}

          <p className="phishing-note">
            <FontAwesomeIcon icon={faShieldHalved} /> Esta página utiliza
            conexión cifrada SSL para proteger tus datos.
          </p>
        </div>
      </div>

      <footer className="phishing-footer">
        <div className="phishing-footer-links">
          <a href="#" className="phishing-footer-link">Ayuda</a>
          <a href="#" className="phishing-footer-link">Contacto</a>
          <a href="#" className="phishing-footer-link">Privacidad</a>
        </div>
        <p className="phishing-footer-text">
          © 2024 Mi Banco Seguro. Todos los derechos reservados.
        </p>
      </footer>
    </div>
  );
}

function ChangeView({
  newPassword,
  setNewPassword,
  confirmPassword,
  setConfirmPassword,
  handleChangePassword,
  formError,
}: {
  newPassword: string;
  setNewPassword: (value: string) => void;
  confirmPassword: string;
  setConfirmPassword: (value: string) => void;
  handleChangePassword: (event: FormEvent<HTMLFormElement>) => void;
  formError: string | null;
}) {
  return (
    <div className="phishing-login phishing-login--change">
      <div className="phishing-login__brand">
        <span className="phishing-login__icon" aria-hidden="true">
          <FontAwesomeIcon icon={faBuildingColumns} />
        </span>
        <div>
          <p className="phishing-badge">Mi Banco Seguro</p>
          <h2>Cambio de contraseña</h2>
          <p>
            Crea una nueva contraseña para restaurar el acceso a tu cuenta.
          </p>
        </div>
      </div>

      <div className="phishing-login__content">
        <form className="phishing-login__form" onSubmit={handleChangePassword}>
          <div className="phishing-form-group">
            <label htmlFor="phishing-new-password">Nueva contraseña</label>
            <input
              id="phishing-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete="off"
              required
            />
          </div>

          <div className="phishing-form-group">
            <label htmlFor="phishing-confirm-password">Repetir contraseña</label>
            <input
              id="phishing-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repite la nueva contraseña"
              autoComplete="off"
              required
            />
          </div>

          <button type="submit" className="phishing-primary-button">
            Cambiar contraseña
          </button>
        </form>

        {formError && (
          <p className="phishing-error" role="alert">
            {formError}
          </p>
        )}
      </div>
    </div>
  );
}

function SuccessView({
  onNavigate,
}: {
  onNavigate: (url: string) => void;
}) {
  return (
    <div className="phishing-login phishing-login--success">
      <div className="phishing-login__brand">
        <span className="phishing-login__icon" aria-hidden="true">
          <FontAwesomeIcon icon={faKey} />
        </span>
        <div>
          <p className="phishing-badge">Mi Banco Seguro</p>
          <h2>Contraseña actualizada</h2>
          <p>
            Tu contraseña se ha cambiado correctamente. Ya puedes acceder a tu
            cuenta con normalidad.
          </p>
        </div>
      </div>

      <div className="phishing-login__actions">
        <button
          type="button"
          className="phishing-primary-button"
          onClick={() => onNavigate(BANK_URL)}
        >
          Volver al inicio
        </button>
      </div>
    </div>
  );
}
