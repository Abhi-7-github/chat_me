import axios from 'axios';
import { socketService } from './socketService';

const ACCESS_TOKEN_KEY = 'lee_chat_access_token';
const REFRESH_TOKEN_KEY = 'lee_chat_refresh_token';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const apiClient = axios.create({
  baseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(ACCESS_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh');

    if (status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        originalRequest._retry = true;
        try {
          if (!refreshPromise) {
            refreshPromise = axios
              .post(`${baseURL}/auth/refresh`, { refreshToken })
              .then((res) => {
                const tokens = res.data?.data?.tokens;
                if (tokens?.accessToken && tokens?.refreshToken) {
                  localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
                  localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
                  socketService.updateToken(tokens.accessToken);
                  return tokens.accessToken;
                }
                throw new Error('Invalid refresh response');
              })
              .finally(() => {
                refreshPromise = null;
              });
          }

          const newAccessToken = await refreshPromise;
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return apiClient(originalRequest);
        } catch {
          localStorage.removeItem(ACCESS_TOKEN_KEY);
          localStorage.removeItem(REFRESH_TOKEN_KEY);
        }
      }
    }

    const details = error.response?.data?.details;
    const detailMsg =
      Array.isArray(details) && details.length > 0
        ? details.map((d) => `${d.path ? `${d.path}: ` : ''}${d.message}`).join(', ')
        : null;
    const message =
      detailMsg || error.response?.data?.message || error.message || 'Request failed';
    return Promise.reject(new Error(message));
  }
);

export default apiClient;
