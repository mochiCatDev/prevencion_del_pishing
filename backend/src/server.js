"use strict";

const http = require("http");

// Servidor principal: Express sirviendo solo la API de la simulación.
const cors = require("cors");
const express = require("express");
const { Server } = require("socket.io");
const { router: authRouter, requireSession, validateSocketToken } = require("./auth");
const webRouter = require("./web");
const bancoRouter = require("./banco");
const db = require("./db");
const realtime = require("./realtime");

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 3000;
// El frontend de desarrollo corre en otro puerto (Vite, :5173).
// En producción apunta a la URL de tu frontend (Vercel).
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/web", webRouter);
app.use("/api/banco", bancoRouter);

// Recuperar correos enviados por un usuario (para que no se borren al recargar).
app.get("/api/web/sent-mails/:from", requireSession, (req, res) => {
  const from = req.params.from;
  const misMails = Array.from(sentMails.values()).filter(
    (m) => m.from === from,
  );
  return res.json({ mails: misMails });
});

// ---------------------------------------------------------------------------
// Socket.IO: comunicación en tiempo real entre los dos escritorios.
// El backend es la fuente de verdad: valida acciones y emite eventos.
// ---------------------------------------------------------------------------

const io = new Server(server, {
  cors: {
    origin: FRONTEND_ORIGIN,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

realtime.initRealtime(io);

// Mapa de sesiones activas por socket.
const sessions = new Map(); // socket.id -> { username, role, desktopRole, token }

// Correos enviados por el atacante (memoria temporal, se pierde al reiniciar el servidor).
// Cada entrada: { id, from, to, subject, body, time, readBy }
const sentMails = new Map();

// Middleware de autenticación para sockets: valida el token enviado por el cliente.
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;
  let session;
  try {
    session = await validateSocketToken(token);
  } catch {
    return next(new Error("Sesión no válida"));
  }
  if (!session) {
    return next(new Error("Sesión no válida"));
  }

  socket.data.user = session.user;
  socket.data.token = token;
  sessions.set(socket.id, {
    username: session.user.username,
    role: session.user.role,
    desktopRole: session.user.desktopRole,
    token,
  });
  realtime.registerUserSocket(session.user.username, socket.id);

  next();
});

io.on("connection", (socket) => {
  const { user } = socket.data;
  console.log(
    `Participante conectado: ${user.username} (${user.desktopRole})`,
  );

  // Ambos participantes comparten la sala de simulación.
  socket.join("simulation");

  // Avisar a todos que se conectó un participante.
  io.to("simulation").emit("simulation:participant_joined", {
    username: user.username,
    role: user.role,
    desktopRole: user.desktopRole,
    at: new Date().toISOString(),
  });

  socket.on("disconnect", () => {
    sessions.delete(socket.id);
    realtime.unregisterUserSocket(user.username, socket.id);
    io.to("simulation").emit("simulation:participant_left", {
      username: user.username,
      at: new Date().toISOString(),
    });
  });

  // El atacante inicia la simulación.
  socket.on("simulation:started", (data) => {
    if (user.desktopRole !== "attacker") {
      return socket.emit("error", {
        message: "Solo el atacante puede iniciar la simulación.",
      });
    }
    io.to("simulation").emit("simulation:started", {
      startedBy: user.username,
      at: new Date().toISOString(),
      ...data,
    });
  });

  // Evento de correo: se entrega SOLO al socket del destinatario y se guarda
  // en la base de datos para que persista aunque el destinatario no esté conectado.
  // El backend es la fuente de verdad y valida a quién va dirigido cada mensaje.
  socket.on("simulation:event", async (data) => {
    console.log("[Backend] simulation:event recibido:", JSON.stringify(data));

    if (data.event === "mail:received") {
      // El `from` lo define el remitente (puede ser un alias ficticio). Esto
      // permite demostrar suplantación de identidad en la clase.
      const from = String(data.from || user.username);

      // Guardar el correo en la base de datos (persiste aunque el destinatario no esté conectado).
      try {
        await db.execute(
          "INSERT INTO emails (from_username, to_username, subject, body, is_read, is_new, created_at) VALUES (?, ?, ?, ?, 0, 1, ?)",
          [from, data.to, data.subject, data.body, Date.now()],
        );
      } catch {
        console.log("[Backend] error guardando correo en base de datos");
      }

      // Buscar el socket del destinatario por username exacto o por correo.
      let targetSocketId = realtime.getUserSocket(data.to);
      if (!targetSocketId) {
        // Intento por parte antes del @ del correo (ej. "david@nova.local" -> "david")
        const maybeUser = String(data.to).split("@")[0];
        targetSocketId = realtime.getUserSocket(maybeUser);
      }

      if (targetSocketId) {
        io.to(targetSocketId).emit("mail:received", {
          id: `mail-${Date.now()}`,
          from,
          to: data.to,
          subject: data.subject,
          body: data.body,
          time: new Date().toISOString(),
        });
        console.log(`[Backend] correo entregado a ${data.to} (socket ${targetSocketId})`);
      } else {
        console.log(`[Backend] correo guardado, destinatario no conectado: ${data.to}`);
      }

      // Confirmar al remitente que el mensaje fue aceptado para entrega.
      socket.emit("mail:sent", {
        from,
        to: data.to,
        subject: data.subject,
        at: new Date().toISOString(),
      });
      return;
    }

    // Otros eventos se emiten a todos los participantes.
    socket.to("simulation").emit("simulation:event", {
      from: user.username,
      ...data,
      at: new Date().toISOString(),
    });
  });
});

// Solo escuchar cuando las tablas existan (la capa de datos las crea al
// arrancar); si la base de datos no responde, fallar antes que a medias.
db.ready
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Backend de Phishing Lab escuchando en http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Error al preparar la base de datos:", err);
    process.exit(1);
  });
