import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import type { ApiResponse } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5001/api/v1';

// ---------------------------------------------------------------------------
// Create Axios instance
// ---------------------------------------------------------------------------
export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

const SUPPLIER_API_PREFIXES = [
  '/supplier-panel',
  '/upload/supplier-image',
  '/transactions/supplier',
  '/supplier/requests',
];

const isSupplierPortalPath = (pathname: string) =>
  pathname.startsWith('/supplier/') && !/^\/supplier\/[a-f0-9]{24}$/i.test(pathname);

// ---------------------------------------------------------------------------
// Request interceptor — attach JWT access token for admin & supplier routes
// ---------------------------------------------------------------------------
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const supplierToken = localStorage.getItem('kr_supplier_token');
    const adminToken = localStorage.getItem('kr_access_token');
    const url = config.url || '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';

    const prefersSupplier =
      SUPPLIER_API_PREFIXES.some((prefix) => url.includes(prefix)) ||
      (isSupplierPortalPath(pathname) && !url.startsWith('/admin'));

    if (prefersSupplier && supplierToken && config.headers) {
      config.headers.Authorization = `Bearer ${supplierToken}`;
    } else if (adminToken && config.headers) {
      config.headers.Authorization = `Bearer ${adminToken}`;
    } else if (supplierToken && config.headers && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${supplierToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ---------------------------------------------------------------------------
// Response interceptor — unwrap data, silent JWT refresh on 401
// ---------------------------------------------------------------------------
let adminRefreshPromise: Promise<string | null> | null = null;
let supplierRefreshPromise: Promise<string | null> | null = null;

async function performTokenRefresh(isSupplier: boolean): Promise<string | null> {
  const refreshKey = isSupplier ? 'kr_supplier_refresh_token' : 'kr_refresh_token';
  const accessKey = isSupplier ? 'kr_supplier_token' : 'kr_access_token';
  const refreshToken = localStorage.getItem(refreshKey);

  if (!refreshToken) return null;

  try {
    const res = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken });
    const tokens = res.data?.data;
    if (tokens?.accessToken) {
      localStorage.setItem(accessKey, tokens.accessToken);
      if (tokens.refreshToken) {
        localStorage.setItem(refreshKey, tokens.refreshToken);
      }
      return tokens.accessToken;
    }
    return null;
  } catch {
    return null;
  }
}

function getOrStartRefresh(isSupplier: boolean): Promise<string | null> {
  if (isSupplier) {
    if (!supplierRefreshPromise) {
      supplierRefreshPromise = performTokenRefresh(true).finally(() => {
        supplierRefreshPromise = null;
      });
    }
    return supplierRefreshPromise;
  }
  if (!adminRefreshPromise) {
    adminRefreshPromise = performTokenRefresh(false).finally(() => {
      adminRefreshPromise = null;
    });
  }
  return adminRefreshPromise;
}

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;
    const url = originalRequest?.url || '';
    const isAuthCall =
      url.includes('/auth/refresh') ||
      url.includes('/auth/admin/login') ||
      url.includes('/auth/supplier/login') ||
      url.includes('/supplier-panel/login');

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthCall) {
      originalRequest._retry = true;
      const path = window.location.pathname;
      const isSupplier =
        SUPPLIER_API_PREFIXES.some((prefix) => url.includes(prefix)) ||
        (isSupplierPortalPath(path) && !url.startsWith('/admin'));

      const newAccessToken = await getOrStartRefresh(isSupplier);
      if (newAccessToken) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(originalRequest);
      }

      if (path.startsWith('/admin') && path !== '/admin/login') {
        localStorage.removeItem('kr_access_token');
        localStorage.removeItem('kr_refresh_token');
        localStorage.removeItem('kr_admin');
        window.location.href = '/admin/login';
      } else if (isSupplierPortalPath(path) && path !== '/supplier/login' && path !== '/supplier/register') {
        localStorage.removeItem('kr_supplier_token');
        localStorage.removeItem('kr_supplier_refresh_token');
        localStorage.removeItem('kr_supplier');
        window.location.href = '/supplier/login';
      }
    }
    return Promise.reject(error);
  }
);

// ---------------------------------------------------------------------------
// Generic helper — extract `.data` from the ApiResponse wrapper
// ---------------------------------------------------------------------------
export async function apiFetch<T>(
  promise: Promise<AxiosResponse<ApiResponse<T>>>
): Promise<ApiResponse<T>> {
  const res = await promise;
  return res.data;
}
