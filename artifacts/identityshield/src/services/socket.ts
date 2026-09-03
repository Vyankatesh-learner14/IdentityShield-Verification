import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket() {
  if (!socket) {
    const base = (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_BASE_URL || window.location.origin).replace(/\/$/, '');
    socket = io(base, { autoConnect: false, withCredentials: true, transports: ['websocket', 'polling'] });
  }
  return socket;
}

export function connectSocket() {
  const client = getSocket();
  if (!client.connected) client.connect();
  return client;
}

export function disconnectSocket() {
  socket?.disconnect();
}
