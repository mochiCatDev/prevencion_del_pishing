import {
  faArrowRight,
  faBuildingColumns,
  faCheck,
  faReceipt,
  faRightFromBracket,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type FormEvent } from "react";
import { API_BASE_URL } from "../../services/auth";
import "./BankPage.css";

type BankView = "resumen" | "movimientos" | "transferir";

interface BankMovement {
  id: string;
  description: string;
  category: string;
  date: string;
  /** Positivo = ingreso, negativo = egreso. */
  amount: number;
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(amount);
}

/**
 * Banco ficticio legítimo (mi-banco.local, idea.md §11.4).
 * Todo vive en el backend propio: login, saldo y transferencias son
 * reales dentro de la simulación. Ningún dato sale a servidores externos.
 */
export function BankPage() {
  const [entered, setEntered] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [view, setView] = useState<BankView>("resumen");
  const [balance, setBalance] = useState<number | null>(null);
  const [movements, setMovements] = useState<BankMovement[]>([]);

  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferConcept, setTransferConcept] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Token de sesión del banco (se obtiene al hacer login en el banco).
  const [bankToken, setBankToken] = useState<string | null>(null);

  async function fetchSaldo() {
    if (!bankToken) return;
    try {
      const response = await fetch(`${API_BASE_URL}/banco/saldo`, {
        headers: { Authorization: `Bearer ${bankToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        setBalance(data.saldo);
      } else {
        setBalance(null);
      }
    } catch {
      setBalance(null);
    }
  }

  async function fetchCuentas() {
    if (!bankToken) return;
    try {
      const response = await fetch(`${API_BASE_URL}/banco/cuentas`, {
        headers: { Authorization: `Bearer ${bankToken}` },
      });
      if (response.ok) {
        const data = await response.json();
        console.log("[Banco] Cuentas:", data.cuentas);
      }
    } catch {
      // Ignorar errores de cuentas
    }
  }

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    try {
      const response = await fetch(`${API_BASE_URL}/banco/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        setFormError(data.error || "Usuario o contraseña incorrectos");
        return;
      }

      setBankToken(data.token ?? data.username);
      // Guardar el saldo inmediatamente desde la respuesta del login
      if (data.saldo !== undefined) {
        setBalance(data.saldo);
      }
      setEntered(true);
      // También cargar cuentas para referencia
      try {
        await fetchCuentas();
      } catch {
        // Ignorar errores de cuentas
      }
    } catch {
      setFormError("No se pudo conectar con el banco. Inténtalo de nuevo.");
    }

  const handleLogout = () => {
    setEntered(false);
    setBankToken(null);
    setUsername("");
    setPassword("");
    setView("resumen");
    setBalance(null);
    setMovements([]);
    setTransferTo("");
    setTransferAmount("");
    setTransferConcept("");
    setFormError(null);
    setSuccessMessage(null);
  };

  const handleTransfer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    if (!bankToken) {
      setFormError("Sesión no válida");
      return;
    }

    const amount = Number(transferAmount);
    const destination = transferTo.trim();
    const concept = transferConcept.trim() || "Transferencia";

    if (!destination) {
      setFormError("Escribe un destinatario.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Escribe un monto válido mayor que cero.");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/banco/transferir`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${bankToken}`,
        },
        body: JSON.stringify({ destino: destination, monto: amount }),
      });
      const data = await response.json();

      if (!response.ok) {
        setFormError(data.error || "Error al transferir");
        return;
      }

      setBalance(data.saldoNuevo);
      setMovements((previous) => [
        {
          id: `mov-${Date.now()}`,
          description: `Transferencia a ${destination}`,
          category: concept,
          date: "Hoy",
          amount: -amount,
        },
        ...previous,
      ]);
      setSuccessMessage(
        `Transferencia de ${formatMoney(amount)} enviada a ${destination}.`,
      );
      setTransferTo("");
      setTransferAmount("");
      setTransferConcept("");
      setView("resumen");
    } catch {
      setFormError("Error de conexión al transferir.");
    }
  };

  const handlePayService = async () => {
    setFormError(null);
    setSuccessMessage(null);

    if (!bankToken || balance === null) return;

    const SERVICE_PAYMENT_AMOUNT = 350;

    if (balance < SERVICE_PAYMENT_AMOUNT) {
      setFormError("Saldo insuficiente para pagar el servicio.");
      setView("resumen");
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/banco/transferir`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${bankToken}`,
        },
        body: JSON.stringify({
          destino: "servicios",
          monto: SERVICE_PAYMENT_AMOUNT,
        }),
      });

      if (!response.ok) {
        setFormError("Error al pagar servicio");
        return;
      }

      const data = await response.json();
      setBalance(data.saldoNuevo);
      setMovements((previous) => [
        {
          id: `mov-service-${Date.now()}`,
          description: "Pago de servicio",
          category: "Servicios",
          date: "Hoy",
          amount: -SERVICE_PAYMENT_AMOUNT,
        },
        ...previous,
      ]);
      setSuccessMessage(
        `Servicio pagado: ${formatMoney(SERVICE_PAYMENT_AMOUNT)}.`,
      );
      setView("resumen");
    } catch {
      setFormError("Error de conexión al pagar servicio.");
    }
  };

  const renderMovements = (items: BankMovement[]) => (
    <ul className="bank-movement-list">
      {items.map((movement) => (
        <li key={movement.id} className="bank-movement">
          <span className="bank-movement__texts">
            <strong>{movement.description}</strong>
            <small>
              {movement.category} · {movement.date}
            </small>
          </span>
          <strong
            className={`bank-movement__amount${movement.amount < 0 ? " is-expense" : " is-income"}`}
          >
            {movement.amount > 0 ? "+" : "−"}
            {formatMoney(Math.abs(movement.amount))}
          </strong>
        </li>
      ))}
    </ul>
  );

  if (!entered) {
    return (
      <div className="bank-page bank-page--login">
        <div className="bank-login">
          <div className="bank-login__brand">
            <span className="bank-login__icon" aria-hidden="true">
              <FontAwesomeIcon icon={faBuildingColumns} />
            </span>
            <div>
              <p className="bank-badge">Mi Banco</p>
              <h2>Bienvenido a Mi Banco</h2>
              <p>Accede a tu cuenta para consultar saldos y movimientos.</p>
            </div>
          </div>

          <form className="bank-login__form" onSubmit={handleLogin}>
            <label htmlFor="bank-login-user">Usuario</label>
            <input
              id="bank-login-user"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="tu.usuario"
              autoComplete="off"
              required
            />
            <label htmlFor="bank-login-password">Contraseña</label>
            <input
              id="bank-login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Tu contraseña"
              autoComplete="off"
              required
            />
            <button type="submit" className="bank-primary-button">
              Entrar a mi cuenta
            </button>
          </form>

          <p className="bank-security-note">
            <FontAwesomeIcon icon={faShieldHalved} /> Consejo real: tu banco
            nunca te pedirá la contraseña desde un correo.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bank-page">
      <header className="bank-header">
        <div className="bank-header__brand">
          <span className="bank-header__icon" aria-hidden="true">
            <FontAwesomeIcon icon={faBuildingColumns} />
          </span>
          <div>
            <p className="bank-badge">Mi Banco</p>
            <strong>Hola, {username || "usuario"}</strong>
          </div>
        </div>
        <button
          type="button"
          className="bank-ghost-button"
          onClick={handleLogout}
        >
          <FontAwesomeIcon icon={faRightFromBracket} /> Cerrar sesión
        </button>
      </header>

      <nav className="bank-tabs" aria-label="Secciones del banco">
        {(
          [
            { id: "resumen", label: "Resumen" },
            { id: "movimientos", label: "Movimientos" },
            { id: "transferir", label: "Transferir" },
          ] as Array<{ id: BankView; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={view === tab.id ? "is-active" : ""}
            onClick={() => {
              setView(tab.id);
              setFormError(null);
            }}
            aria-pressed={view === tab.id}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {successMessage && (
        <p className="bank-success" role="status">
          <FontAwesomeIcon icon={faCheck} /> {successMessage}
        </p>
      )}

      {view === "resumen" && (
        <>
          <section className="bank-balance-card" aria-label="Saldo de la cuenta">
            <p className="bank-balance-card__label">Saldo disponible</p>
            <p className="bank-balance-card__amount">
              {balance === null ? "Cargando…" : formatMoney(balance)}
            </p>
            <p className="bank-balance-card__account">
              Cuenta ···· 1234 · Titular: {username || "usuario"}
            </p>
          </section>

          <div className="bank-quick-actions">
            <button
              type="button"
              className="bank-primary-button"
              onClick={() => setView("transferir")}
            >
              Transferir <FontAwesomeIcon icon={faArrowRight} />
            </button>
            <button
              type="button"
              className="bank-ghost-button"
              onClick={handlePayService}
            >
              <FontAwesomeIcon icon={faReceipt} /> Pagar servicio{" "}
              {formatMoney(350)}
            </button>
          </div>

          <h3 className="bank-section-title">Movimientos recientes</h3>
          {renderMovements(movements.slice(0, 4))}
          <p className="bank-page__note">
            <FontAwesomeIcon icon={faShieldHalved} /> Por tu seguridad,
            verifica siempre que estés en mi-banco.local antes de entrar.
          </p>
        </>
      )}

      {view === "movimientos" && (
        <>
          <h3 className="bank-section-title">Todos los movimientos</h3>
          {renderMovements(movements)}
        </>
      )}

      {view === "transferir" && (
        <form className="bank-transfer-form" onSubmit={handleTransfer}>
          <h3 className="bank-section-title">Nueva transferencia</h3>
          <p className="bank-page__note">
            Saldo disponible:{balance === null ? " cargando…" : ` ${formatMoney(balance)}`}. Al
            confirmar, el saldo y la lista se actualizan al instante.
          </p>

          <label htmlFor="bank-transfer-to">Destinatario</label>
          <input
            id="bank-transfer-to"
            value={transferTo}
            onChange={(event) => setTransferTo(event.target.value)}
            placeholder="Nombre o cuenta"
            autoComplete="off"
          />

          <label htmlFor="bank-transfer-amount">Monto</label>
          <input
            id="bank-transfer-amount"
            type="number"
            min="0"
            step="0.01"
            value={transferAmount}
            onChange={(event) => setTransferAmount(event.target.value)}
            placeholder="0.00"
            autoComplete="off"
          />

          <label htmlFor="bank-transfer-concept">Concepto</label>
          <input
            id="bank-transfer-concept"
            value={transferConcept}
            onChange={(event) => setTransferConcept(event.target.value)}
            placeholder="Transferencia"
            autoComplete="off"
          />

          {formError && (
            <p className="bank-form-error" role="alert">
              {formError}
            </p>
          )}

          <button type="submit" className="bank-primary-button">
            Confirmar transferencia
          </button>
        </form>
      )}
    </div>
  );
}
