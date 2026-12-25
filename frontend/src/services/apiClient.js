import axios from 'axios';
import { tokenStorage } from '../utils/tokenStorage';

const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, newAccessToken = null) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve(newAccessToken);
    }
  });
  failedQueue = [];
}

function isAuthEndpoint(url = '') {
  return url.includes('/api/token/');
}

function notifySessionExpired() {
  tokenStorage.clearAuth();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('retailq:session-expired'));
  }
}

apiClient.interceptors.request.use(
  (config) => {
    if (!isAuthEndpoint(config.url)) {
      const accessToken = tokenStorage.getAccessToken();
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (!error.response || !originalRequest) {
      return Promise.reject(error);
    }

    // Do not attempt token refresh for login or refresh calls themselves
    if (error.response.status !== 401 || isAuthEndpoint(originalRequest.url)) {
      if (originalRequest.url?.includes('/api/token/refresh/') && error.response.status === 401) {
        notifySessionExpired();
      }
      return Promise.reject(error);
    }

    if (originalRequest._retry) {
      notifySessionExpired();
      return Promise.reject(error);
    }

    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) {
      notifySessionExpired();
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((newAccessToken) => {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const response = await refreshClient.post('/api/token/refresh/', {
        refresh: refreshToken,
      });

      const { access, refresh: rotatedRefresh } = response.data || {};
      if (!access) {
        throw new Error('Refresh response did not include an access token');
      }

      // Support SimpleJWT ROTATE_REFRESH_TOKENS + BLACKLIST_AFTER_ROTATION
      tokenStorage.setTokens({
        access,
        refresh: rotatedRefresh || refreshToken,
      });

      processQueue(null, access);
      originalRequest.headers.Authorization = `Bearer ${access}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      notifySessionExpired();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
