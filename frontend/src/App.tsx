import { Desktop } from "./desktop/components/Desktop";

/**
 * Punto de entrada de la interfaz.
 * Fase actual: solo el layout del escritorio (feature/desktop-layout).
 * Las rutas /attacker y /victim llegarán con los roles.
 */
export default function App() {
  return <Desktop />;
}
