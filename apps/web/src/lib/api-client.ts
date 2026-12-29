const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

// Internal helper for refreshing access token when 401 occurs in client
async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') {
    return null;
  }
  const refreshToken = localStorage.getItem('refreshToken');

  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include', // Industry standard: Send HttpOnly cookies automatically
      headers: {
        'Content-Type': 'application/json',
        ...(refreshToken ? { Authorization: `Bearer ${refreshToken}` } : {}),
      },
    });

    if (!res.ok) {
      throw new Error('Refresh failed');
    }

    const data = await res.json();
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
    }
    if (data.refreshToken) {
      localStorage.setItem('refreshToken', data.refreshToken);
    }
    return data.accessToken || 'cookie-refreshed';
  } catch (err) {
    console.warn('[API Client] Token refresh failed:', err);
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    return null;
  }
}

/**
 * Production-Grade Secure Fetch API Client
 * Supports HttpOnly Cookies (`credentials: 'include'`) & Bearer Tokens
 */
export async function fetcher<T = unknown>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { params, headers: customHeaders, credentials = 'include', ...customOptions } = options;

  let url = endpoint.startsWith('http') ? endpoint : `${BASE_URL}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined) {
        searchParams.append(key, String(val));
      }
    }
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const buildHeaders = (token?: string | null) => {
    const headers = new Headers(customHeaders);
    const isFormData = typeof FormData !== 'undefined' && customOptions.body instanceof FormData;
    if (!isFormData && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  };

  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
  const method = options.method || 'GET';
  console.log(`[API Client] ${method} ${url}`, { hasToken: !!token });

  const signal = customOptions.signal ?? AbortSignal.timeout(10000);

  let response = await fetch(url, {
    ...customOptions,
    signal,
    credentials, // Industry Standard: Automatically attaches HttpOnly cookies
    headers: buildHeaders(token),
  });

  // If 401 Unauthorized, attempt refresh once
  if (response.status === 401 && typeof window !== 'undefined') {
    console.warn(`[API Client] 401 Unauthorized for ${url}, attempting refresh...`);
    const newToken = await refreshAccessToken();
    if (newToken) {
      console.log(`[API Client] Retrying ${method} ${url} with refreshed token`);
      response = await fetch(url, {
        ...customOptions,
        signal: customOptions.signal ?? AbortSignal.timeout(10000),
        credentials,
        headers: buildHeaders(newToken !== 'cookie-refreshed' ? newToken : null),
      });
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.message || `HTTP ${response.status}: ${response.statusText}`;
    console.error(`[API Client] Request failed: ${method} ${url} (${response.status})`, errorData);
    throw new Error(errorMessage);
  }

  return response.json() as Promise<T>;
}

// Convenience wrapper object matching HTTP methods
export const api = {
  get: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    fetcher<T>(endpoint, { ...options, method: 'GET' }),

  post: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    fetcher<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  put: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    fetcher<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  patch: <T = unknown>(endpoint: string, body?: unknown, options?: RequestOptions) =>
    fetcher<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),

  delete: <T = unknown>(endpoint: string, options?: RequestOptions) =>
    fetcher<T>(endpoint, { ...options, method: 'DELETE' }),
};

export interface SendOtpResponse {
  message: string;
  cooldownSeconds?: number;
  attemptNumber?: number;
}

export interface VerifyOtpResponse {
  isNewUser: boolean;
  otpToken: string;
  accessToken?: string;
  refreshToken?: string;
  user?: {
    id: string;
    phone: string;
    name: string;
    email: string;
    role: string;
    avatarUrl?: string;
    loyaltyPoints?: number;
  };
}

export interface SignupResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    phone: string;
    name: string;
    email: string;
    role: string;
    avatarUrl?: string;
    loyaltyPoints?: number;
  };
}

export default api;
