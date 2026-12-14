"use strict";

// Servidor principal: Express sirviendo solo la API de la simulación.

const cors = require("cors");
const express = require("express");
const { router: authRouter } = require("./auth");
const webRouter = require("./web");

const app = express();
const PORT = process.env.PORT || 3000;
// El frontend de desarrollo corre en otro puerto (Vite, :5173).
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use(cors({ origin: FRONTEND_ORIGIN }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/web", webRouter);

app.listen(PORT, () => {
  console.log(`Backend de Phishing Lab escuchando en http://localhost:${PORT}`);
});
