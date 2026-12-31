import axios from 'axios';
import { io } from 'socket.io-client';

const ACCESS_TOKEN_KEY = 'lee_chat_access_token';
const REFRESH_TOKEN_KEY = 'lee_chat_refresh_token';

class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
    this.refreshing = false;
  }

  connect(token) {
    if (!token) return null;
    const url = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

    if (this.socket) {
      this.socket.disconnect();
    }

    this.socket = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
    });

    this.socket.on('connect', () => {
      this.connected = true;
    });

    this.socket.on('disconnect', () => {
      this.connected = false;
    });

    this.socket.on('connect_error', async (err) => {
      if (err?.message?.includes('INVALID_TOKEN') && !this.refreshing) {
        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        if (!refreshToken) return;
        this.refreshing = true;
        try {
          const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
          const res = await axios.post(`${baseURL}/auth/refresh`, { refreshToken });
          const tokens = res.data?.data?.tokens;
          if (tokens?.accessToken && tokens?.refreshToken) {
            localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
            localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
            if (this.socket) {
              this.socket.auth = { token: tokens.accessToken };
              this.socket.connect();
            }
          }
        } catch {
          // Refresh failed; user will re-authenticate
        } finally {
          this.refreshing = false;
        }
      }
    });

    return this.socket;
  }

  updateToken(newToken) {
    if (!this.socket || !newToken) return;
    this.socket.auth = { token: newToken };
    if (!this.socket.connected) {
      this.socket.connect();
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
  }

  emit(event, payload, ack) {
    if (this.socket && this.socket.connected) {
      if (typeof ack === 'function') {
        this.socket.emit(event, payload, ack);
      } else {
        this.socket.emit(event, payload);
      }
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
