import axios from 'axios';

/**
 * Shared Axios HTTP client for Lee Chat backend integration.
 * Target backend: Node.js + Express.js + MongoDB (Mongoose) + JWT Auth.
 */
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('lee_chat_access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Integration point: handle 401 token refresh via POST /auth/refresh
    return Promise.reject(error);
  }
);

export default apiClient;
