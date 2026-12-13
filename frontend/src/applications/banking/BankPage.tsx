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
import "./BankPage.css";

type BankView = "resumen" | "movimientos" | "transferir";

interface BankMovement {
  id: string;
  description: string;
  category: string;
  date: string;
  /** Positivo = ingreso, negativo = egreso (pesos ficticios). */
  amount: number;
}

const INITIAL_BALANCE = 12450;
const SERVICE_PAYMENT_AMOUNT = 350;

const INITIAL_MOVEMENTS: BankMovement[] = [
  {
    id: "mov-1",
    description: "Nómina demo",
    category: "Ingresos",
    date: "Hoy",
    amount: 8000,
  },
  {
    id: "mov-2",
    description: "Pago de servicio demo",
    category: "Servicios",
    date: "Ayer",
    amount: -350,
  },
  {
    id: "mov-3",
    description: "Compra en tienda demo",
    category: "Compras",
    date: "12 dic",
    amount: -1200,
  },
  {
    id: "mov-4",
    description: "Transferencia recibida demo",
    category: "Transferencias",
    date: "10 dic",
    amount: 2500,
  },
];

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(amount);
}

/**
 * Banco ficticio legítimo (mi-banco.local, idea.md §11.4).
 * Todo es local y de demostración: el saldo y los movimientos viven en
 * estado del navegador; ningún dato sale a un servidor real.
 */
export function BankPage() {
  const [entered, setEntered] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [view, setView] = useState<BankView>("resumen");
  const [balance, setBalance] = useState(INITIAL_BALANCE);
  const [movements, setMovements] = useState<BankMovement[]>(INITIAL_MOVEMENTS);

  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferConcept, setTransferConcept] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const incomeTotal = movements
    .filter((movement) => movement.amount > 0)
    .reduce((total, movement) => total + movement.amount, 0);
  const expenseTotal = Math.abs(
    movements
      .filter((movement) => movement.amount < 0)
      .reduce((total, movement) => total + movement.amount, 0),
  );

  const handleLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEntered(true);
    setSuccessMessage(null);
  };

  const handleLogout = () => {
    setEntered(false);
    setPassword("");
    setView("resumen");
    setBalance(INITIAL_BALANCE);
    setMovements(INITIAL_MOVEMENTS);
    setTransferTo("");
    setTransferAmount("");
    setTransferConcept("");
    setFormError(null);
    setSuccessMessage(null);
  };

  const handleTransfer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setSuccessMessage(null);

    const amount = Number(transferAmount);
    const destination = transferTo.trim();
    const concept = transferConcept.trim() || "Transferencia demo";

    if (!destination) {
      setFormError("Escribe un destinatario demo.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Escribe un monto válido mayor que cero.");
      return;
    }
    if (amount > balance) {
      setFormError("Saldo insuficiente para esta transferencia demo.");
      return;
    }

    setBalance((previous) => previous - amount);
    setMovements((previous) => [
      {
        id: `mov-transfer-${Date.now()}`,
        description: `Transferencia a ${destination}`,
        category: concept,
        date: "Hoy",
        amount: -amount,
      },
      ...previous,
    ]);
    setSuccessMessage(
      `Transferencia de ${formatMoney(amount)} enviada a ${destination} (demo).`,
    );
    setTransferTo("");
    setTransferAmount("");
    setTransferConcept("");
    setView("resumen");
  };

  const handlePayService = () => {
    setFormError(null);
    if (balance < SERVICE_PAYMENT_AMOUNT) {
      setSuccessMessage(null);
      setFormError("Saldo insuficiente para pagar el servicio demo.");
      setView("resumen");
      return;
    }

    setBalance((previous) => previous - SERVICE_PAYMENT_AMOUNT);
    setMovements((previous) => [
      {
        id: `mov-service-${Date.now()}`,
        description: "Pago de servicio demo",
        category: "Servicios",
        date: "Hoy",
        amount: -SERVICE_PAYMENT_AMOUNT,
      },
      ...previous,
    ]);
    setSuccessMessage(
      `Servicio pagado: ${formatMoney(SERVICE_PAYMENT_AMOUNT)} (demo).`,
    );
    setView("resumen");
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
              <p className="bank-badge">Mi Banco · Demo educativa</p>
              <h2>Bienvenido a tu banco ficticio</h2>
              <p>
                Accede a la cuenta de demostración: saldos y movimientos son
                inventados y no salen de tu navegador.
              </p>
            </div>
          </div>

          <form className="bank-login__form" onSubmit={handleLogin}>
            <label htmlFor="bank-login-user">Usuario demo</label>
            <input
              id="bank-login-user"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="usuario.demo"
              autoComplete="off"
              required
            />
            <label htmlFor="bank-login-password">Contraseña demo</label>
            <input
              id="bank-login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="No escribas una contraseña real"
              autoComplete="off"
              required
            />
            <button type="submit" className="bank-primary-button">
              Entrar a la cuenta demo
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
            <p className="bank-badge">Mi Banco · Demo</p>
            <strong>Hola, {username || "usuario demo"}</strong>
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

      <nav className="bank-tabs" aria-label="Secciones del banco demo">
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
          <section className="bank-balance-card" aria-label="Saldo de la cuenta demo">
            <p className="bank-balance-card__label">Saldo ficticio</p>
            <p className="bank-balance-card__amount">{formatMoney(balance)}</p>
            <p className="bank-balance-card__account">
              Cuenta demo ···· 1234 · Titular: {username || "usuario demo"}
            </p>
          </section>

          <div className="bank-stats">
            <div className="bank-stat">
              <span>Ingresos demo</span>
              <strong className="is-income">+{formatMoney(incomeTotal)}</strong>
            </div>
            <div className="bank-stat">
              <span>Gastos demo</span>
              <strong className="is-expense">−{formatMoney(expenseTotal)}</strong>
            </div>
          </div>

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
              {formatMoney(SERVICE_PAYMENT_AMOUNT)}
            </button>
          </div>

          <h3 className="bank-section-title">Movimientos recientes</h3>
          {renderMovements(movements.slice(0, 4))}
          <p className="bank-page__note">
            <FontAwesomeIcon icon={faShieldHalved} /> Página ficticia: ningún
            dato se guarda ni se envía fuera de esta demo.
          </p>
        </>
      )}

      {view === "movimientos" && (
        <>
          <h3 className="bank-section-title">Todos los movimientos demo</h3>
          {renderMovements(movements)}
        </>
      )}

      {view === "transferir" && (
        <form className="bank-transfer-form" onSubmit={handleTransfer}>
          <h3 className="bank-section-title">Transferencia ficticia</h3>
          <p className="bank-page__note">
            Saldo disponible demo: <strong>{formatMoney(balance)}</strong>. Al
            confirmar, el saldo y la lista se actualizan solo en esta pestaña.
          </p>

          <label htmlFor="bank-transfer-to">Destinatario demo</label>
          <input
            id="bank-transfer-to"
            value={transferTo}
            onChange={(event) => setTransferTo(event.target.value)}
            placeholder="Nombre o cuenta demo"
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
            placeholder="Transferencia demo"
            autoComplete="off"
          />

          {formError && (
            <p className="bank-form-error" role="alert">
              {formError}
            </p>
          )}

          <button type="submit" className="bank-primary-button">
            Confirmar transferencia demo
          </button>
        </form>
      )}
    </div>
  );
}
