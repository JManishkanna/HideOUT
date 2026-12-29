import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

let accessToken = null;
let onAuthUpdated = null;
let onAuthCleared = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function bindAuthCallbacks({ onUpdate, onClear }) {
  onAuthUpdated = onUpdate;
  onAuthCleared = onClear;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
];

export async function performSilentRefresh() {
  if (!refreshPromise) {
    refreshPromise = refreshClient
      .post('/auth/refresh', {})
      .then((res) => {
        const data = res.data;
        setAccessToken(data.accessToken);
        if (onAuthUpdated) onAuthUpdated(data);
        return data;
      })
      .catch((err) => {
        setAccessToken(null);
        if (onAuthCleared) onAuthCleared();
        throw err;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const requestUrl = original?.url || '';

    const shouldSkip = SKIP_REFRESH_PATHS.some((path) => requestUrl.includes(path));
    if (status === 401 && !original?._retry && !shouldSkip) {
      original._retry = true;
      try {
        const refreshed = await performSilentRefresh();
        original.headers.Authorization = `Bearer ${refreshed.accessToken}`;
        return api(original);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
