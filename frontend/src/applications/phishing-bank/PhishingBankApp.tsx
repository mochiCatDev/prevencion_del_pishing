import {
  faBuildingColumns,
  faKey,
  faLock,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type FormEvent } from "react";
import { API_BASE_URL } from "../../services/auth";
import "./PhishingBankApp.css";

/**
 * Página falsa del banco (mi-banco-seguridad.local).
 * Simula ser el banco legítimo para capturar credenciales de la víctima.
 * Cuando la víctima envía el formulario de cambio de contraseña,
 * las credenciales se envían al backend y quedan disponibles para el atacante.
 */
export function PhishingBankApp() {
  const [step, setStep] = useState<"verify" | "change" | "success">("verify");

  const [originalPassword, setOriginalPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    try {
      // Simulamos verificación contra el banco legítimo
      // En la simulación, cualquier contraseña es "correcta"
      await new Promise((resolve) => setTimeout(resolve, 1500));

      setStep("change");
      setOriginalPassword("");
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
          victim_username: "david_perez", // En la simulación, sabemos quién es la víctima
          original_password: originalPassword,
          new_password: newPassword,
          attacker_username: "mochicatdev", // El atacante que robó las credenciales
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

  if (step === "verify") {
    return (
      <div className="phishing-page">
        <div className="phishing-login">
          <div className="phishing-login__brand">
            <span className="phishing-login__icon" aria-hidden="true">
              <FontAwesomeIcon icon={faBuildingColumns} />
            </span>
            <div>
              <p className="phishing-badge">Mi Banco Seguro</p>
              <h2>Verificación de seguridad</h2>
              <p>
                Hemos detectado un acceso inusual a tu cuenta. Para evitar el
                bloqueo, verifica tu identidad.
              </p>
            </div>
          </div>

          <form className="phishing-login__form" onSubmit={handleLogin}>
            <label htmlFor="phishing-user">Usuario</label>
            <input
              id="phishing-user"
              value={""}
              onChange={() => {}}
              placeholder="tu.usuario"
              autoComplete="off"
              required
              disabled
            />
            <label htmlFor="phishing-password">Contraseña actual</label>
            <input
              id="phishing-password"
              type="password"
              value={originalPassword}
              onChange={(event) => setOriginalPassword(event.target.value)}
              placeholder="Tu contraseña actual"
              autoComplete="off"
              required
            />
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
            <FontAwesomeIcon icon={faShieldHalved} /> Esta página usa conexión
            segura para proteger tus datos.
          </p>
        </div>
      </div>
    );
  }

  if (step === "change") {
    return (
      <div className="phishing-page">
        <div className="phishing-login">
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

          <form className="phishing-login__form" onSubmit={handleChangePassword}>
            <label htmlFor="phishing-new-password">Nueva contraseña</label>
            <input
              id="phishing-new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="Nueva contraseña"
              autoComplete="off"
              required
            />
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
            <button type="submit" className="phishing-primary-button">
              Cambiar contraseña
            </button>
          </form>

          {formError && (
            <p className="phishing-error" role="alert">
              {formError}
            </p>
          )}

          <p className="phishing-note">
            <FontAwesomeIcon icon={faLock} /> Tu nueva contraseña se ha guardado
            de forma segura.
          </p>
        </div>
      </div>
    );
  }

  // step === "success"
  return (
    <div className="phishing-page">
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
            onClick={() => {
              setStep("verify");
              setOriginalPassword("");
              setNewPassword("");
              setConfirmPassword("");
              setFormError(null);
            }}
          >
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  );
}
