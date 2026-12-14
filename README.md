# Phishing Lab · NOVA OS

Simulador educativo e interactivo de un ataque de phishing, pensado para presentaciones en clase. Recrea un sistema operativo ficticio, **NOVA OS**, con dos escritorios sincronizados en tiempo real: el del **atacante** y el de la **víctima**. Ambos se comunican a través de un backend propio que actúa como fuente de verdad de la simulación.

> ⚠️ **Proyecto exclusivamente educativo.** No usa cuentas bancarias, correos ni contraseñas reales. Todos los datos son ficticios y solo existen dentro de la simulación.

## Credenciales de demostración

Acceso a NOVA OS (pantalla de inicio):

| Usuario | Contraseña | Rol |
|---|---|---|
| `mochicatdev` | `mochicatdev428` | Administrador — puede entrar como atacante o como víctima |
| `david_perez` | `david_perez_pro` | Usuario — siempre entra como víctima |
| `invitado` | `123456` | Invitado — solo navegador, diapositivas y fondos de pantalla |

Cuentas del banco ficticio (`mi-banco.local` dentro de Bicho Browser): contraseña demo `banco123` para todas. La víctima (`david_perez`) empieza con saldo ficticio de $5,000.

> Las contraseñas se guardan en la base de datos como **hash scrypt** (nunca en claro). Son credenciales inventadas para la demo: **nunca las reutilices en ningún servicio real.**

## Ejecución en local

Requisitos: Node.js 20 o superior.

**Backend** (Express + Socket.IO, puerto 3000):

```bash
cd backend
npm install
npm run dev   # node --watch src/server.js
```

Sin configuración adicional usa una SQLite local (`backend/data/phishing-lab.db`, se crea sola). Para usar TiDB/MySQL en la nube, copia `.env.example` a `.env` y rellena `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` y `DB_NAME`.

**Frontend** (React + TypeScript + Vite, puerto 5173):

```bash
cd frontend
npm install
npm run dev
```

Por defecto el frontend habla con `http://localhost:3000`. Puedes cambiarlo con las variables `VITE_API_URL` y `VITE_SOCKET_URL` (ver **Despliegue**).

## Cómo es la demo

1. **Preparación** — El atacante muestra la Terminal ficticia de NOVA OS.
2. **Actividad normal** — La víctima consulta su banco demo en `mi-banco.local`.
3. **Ingeniería social** — El atacante se suplanta como «Equipo de Seguridad» (`alias` en la terminal) y envía un correo falso de alerta bancaria. El guion listo para copiar está en [`mensaje-correo-phishing.md`](mensaje-correo-phishing.md).
4. **Recepción** — El correo aparece en tiempo real en la bandeja de la víctima (Socket.IO).
5. **Interacción** — La víctima abre el enlace `mi-banco-seguridad.local` (parecido al dominio real, pero falso) y «verifica» su identidad.
6. **Consecuencias** — El atacante ve las credenciales robadas (`credenciales` en la terminal o en el Panel de control), entra al banco como la víctima y realiza una transferencia ficticia; la víctima ve cómo su saldo baja en tiempo real.
7. **Prevención** — Las diapositivas integradas en el Panel de control explican las señales del engaño (dominio parecido, urgencia, amenazas, saludo genérico) y cómo evitarlo.

La especificación funcional completa del proyecto está en [`idea.md`](idea.md).

## Arquitectura

```
┌──────────────┐   Socket.IO    ┌─────────────────────┐
│  Atacante    │ ◄────────────► │                     │
│  (NOVA OS)   │                │  Backend (Express)  │
└──────────────┘                │  · sesiones y roles │
┌──────────────┐   Socket.IO    │  · correo y banco   │
│  Víctima     │ ◄────────────► │  · hash scrypt      │
│  (NOVA OS)   │                └─────────┬───────────┘
└──────────────┘                          │
                          SQLite local ───┴─── TiDB/MySQL
```

- **Frontend** (`frontend/`): React 19 + TypeScript + Vite. Un único componente `Desktop` reutilizable para ambos roles; la diferencia está en las aplicaciones visibles (Terminal y Control solo para el atacante; el invitado solo ve navegador, diapositivas y Ajustes).
- **Window Manager**: ventanas flotantes con mover, redimensionar, minimizar, maximizar, restaurar y orden de superposición. Una ventana por aplicación.
- **Aplicaciones NOVA OS**: Bicho Browser (navegador ficticio con hosts internos, búsqueda web real vía backend y proxy de páginas externas), Correo, Banco demo, Terminal ficticia, Ajustes (fondos de pantalla, incluidos los subidos por el atacante y guardados como BLOB) y Panel de control (diapositivas de la presentación + administración de la demo, solo atacante).
- **Backend** (`backend/src/`): `server.js` (HTTP + Socket.IO), `auth.js` (sesiones NOVA OS), `banco.js` (cuentas y transferencias ficticias), `web.js` (buscador/proxy web, fondos, captura de credenciales de la simulación, correos y reset del laboratorio) y `db.js` (capa de datos dual SQLite/MySQL con siembra automática).
- **Tiempo real**: Socket.IO con autenticación por token. El correo se entrega solo al socket de la víctima y persiste en BD aunque no esté conectada.

## Estructura del repositorio

```
├── backend/                 # API Express + Socket.IO (src/, data/ para SQLite)
├── frontend/                # Aplicación React (src/desktop, src/applications)
├── idea.md                  # Especificación funcional y técnica
└── mensaje-correo-phishing.md  # Guion del correo del atacante
```

## Despliegue

El proyecto está pensado para desplegarse con el frontend en Vercel y el backend en Render, con TiDB Cloud como base de datos (SQLite local en desarrollo).

Variables importantes:

| Variable | Dónde | Para qué |
|---|---|---|
| `FRONTEND_ORIGIN` | backend | Origen permitido en CORS (URL del frontend) |
| `PORT` | backend | Puerto del servidor (Render lo asigna) |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL` | backend | Conexión a TiDB/MySQL (sin `DB_HOST` se usa SQLite) |
| `VITE_API_URL` | frontend | URL base de la API, ej. `https://…/api` |
| `VITE_SOCKET_URL` | frontend | URL del servidor Socket.IO |

## Seguridad y limitaciones

- Sin cuentas, correos, transferencias ni contraseñas reales: todo es ficticio y local a la simulación.
- Las contraseñas demo se almacenan hasheadas con scrypt; las sesiones usan tokens aleatorios con caducidad.
- La Terminal solo interpreta comandos ficticios predefinidos; nunca ejecuta comandos del sistema anfitrión.
- El proxy web del navegador solo descarga dominios públicos (bloquea hosts locales/privados y puertos no estándar) y no puede con logins, captchas o apps pesadas: es un mejor esfuerzo para la demo.

## Autoría y uso de IA

Desarrollado por **mochicatdev** con apoyo de IA (OpenCode + Muse Spark); especificación, arquitectura, pruebas y despliegue propios.

Hecho con: React, TypeScript, Vite, Express, Socket.IO, SQLite/TiDB y Font Awesome.

## Licencia

Este proyecto se publica bajo la licencia [MIT](LICENSE) — úsalo, modifícalo y compártelo libremente, manteniendo el aviso de copyright. Es un proyecto educativo: si lo usas en clase, ¡cuenta lo aprendido! 🎓
