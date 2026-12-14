"use strict";

// Puente entre los routers HTTP y Socket.IO.
// El servidor registra la instancia de Socket.IO y el mapa usuario -> socket
// para que cualquier módulo (p. ej. el banco) pueda notificar a un participante concreto.

let io = null;
const userSockets = new Map();

function initRealtime(serverIo) {
  io = serverIo;
}

function registerUserSocket(username, socketId) {
  userSockets.set(username, socketId);
}

function unregisterUserSocket(username, socketId) {
  if (userSockets.get(username) === socketId) {
    userSockets.delete(username);
  }
}

function getUserSocket(username) {
  return userSockets.get(username);
}

function emitToUser(username, event, payload) {
  const socketId = userSockets.get(username);
  if (io && socketId) {
    io.to(socketId).emit(event, payload);
    return true;
  }
  return false;
}

module.exports = {
  initRealtime,
  registerUserSocket,
  unregisterUserSocket,
  getUserSocket,
  emitToUser,
};
