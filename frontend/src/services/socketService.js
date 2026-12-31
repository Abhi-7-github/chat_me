import { io } from 'socket.io-client';

/**
 * Socket.IO Client Service for Lee Chat
 *
 * Prepared for real-time messaging, typing indicators, presence, and multi-device sync.
 * Currently operates in offline-safe demo mode until `VITE_SOCKET_URL` backend is running.
 */
class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
  }

  connect(token) {
    const url = import.meta.env.VITE_SOCKET_URL;
    if (!url) {
      // Demo mode: no live socket server configured yet
      this.connected = true;
      return null;
    }

    this.socket = io(url, {
      auth: { token },
      transports: ['websocket'],
      autoConnect: true,
    });

    this.socket.on('connect', () => {
      this.connected = true;
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
  }

  emit(event, payload) {
    if (this.socket && this.socket.connected) {
      this.socket.emit(event, payload);
    }
  }

  on(event, handler) {
    if (this.socket) {
      this.socket.on(event, handler);
    }
  }

  off(event, handler) {
    if (this.socket) {
      this.socket.off(event, handler);
    }
  }
}

export const socketService = new SocketService();
