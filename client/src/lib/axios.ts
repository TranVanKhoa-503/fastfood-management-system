import axios from 'axios';

export const AUTH_TOKEN_KEY = 'fastfood_auth_token';
export const AUTH_UNAUTHORIZED_EVENT = 'fastfood:auth:unauthorized';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = String(error.config?.url || '');
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.dispatchEvent(new CustomEvent(AUTH_UNAUTHORIZED_EVENT));
    }

    const message =
      error.response?.data?.message || error.message || 'Đã xảy ra lỗi khi gọi máy chủ.';
    console.error('[API Error]:', message);
    return Promise.reject(new Error(message));
  }
);

export default api;
