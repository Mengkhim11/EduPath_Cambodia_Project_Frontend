import axios from 'axios';
import { trackRequests } from './requestActivity.js';

const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL ||
  import.meta.env?.VITE_API_URL ||
  'http://localhost:5000/api'
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'edupath_access_token';

const PUBLIC_AUTH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/google',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
]);

export function getStoredAccessToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setStoredAccessToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function normalizeRequestPath(url = '') {
  const withoutBase = url.startsWith(API_BASE_URL) ? url.slice(API_BASE_URL.length) : url;
  const pathOnly = withoutBase.split('?')[0];
  return pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`;
}

function isPublicAuthRequest(config) {
  return PUBLIC_AUTH_PATHS.has(normalizeRequestPath(config?.url));
}

function setAuthorizationHeader(config, token) {
  if (config.headers?.set) {
    config.headers.set('Authorization', `Bearer ${token}`);
  } else {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
}

function normalizeApiError(error) {
  if (!error.response) {
    error.isNetworkError = true;
    error.message =
      'Unable to reach the EduPath server. Please make sure the backend server is running.';
  } else {
    error.status = error.response.status;
    error.data = error.response.data;
    error.message =
      error.response.data?.message ||
      `Request failed (${error.response.status})`;
  }
  return error;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: true,
});

export const requestActivity = trackRequests(api);

let refreshPromise = null;

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/auth/refresh', undefined, {
        useAccessToken: false,
        _retry: true,
      })
      .then((res) => {
        const nextToken = res.data?.accessToken;
        if (nextToken) {
          setStoredAccessToken(nextToken);
          return nextToken;
        }
        return null;
      })
      .catch(error => {
        if (error.status === 401) setStoredAccessToken(null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// Strip empty query parameters and attach stored access token when applicable
api.interceptors.request.use((config) => {
  if (
    config.params &&
    typeof config.params === 'object' &&
    !(config.params instanceof URLSearchParams)
  ) {
    const cleanedParams = {};
    for (const [key, value] of Object.entries(config.params)) {
      if (value !== undefined && value !== null && value !== '') {
        cleanedParams[key] = value;
      }
    }
    config.params = cleanedParams;
  }

  if (config.useAccessToken !== false && !isPublicAuthRequest(config)) {
    const token = getStoredAccessToken();
    const existingAuth = config.headers?.get
      ? config.headers.get('Authorization')
      : config.headers?.Authorization;
    if (token && !existingAuth) {
      setAuthorizationHeader(config, token);
    }
  }

  return config;
});

// Refresh expired access tokens on 401 and normalize error shape
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      originalRequest.useAccessToken !== false &&
      !isPublicAuthRequest(originalRequest)
    ) {
      originalRequest._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        setAuthorizationHeader(originalRequest, newToken);
        return api(originalRequest);
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);

export default api;
