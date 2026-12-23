'use server';

import { cookies, headers } from 'next/headers';

import type { UpdateUserBaseInput } from '@ff/schemas';

import type { SendOtpResponse, SignupResponse, VerifyOtpResponse } from '@/lib/api-client';
import { getSafeErrorMessage } from '@/lib/error-utils';

export type AuthActionResult<T> = { success: true; data: T } | { success: false; error: string };

async function extractApiError(res: Response, fallback: string): Promise<string> {
  const body: unknown = await res.json().catch(() => null);
  return getSafeErrorMessage(body, fallback);
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

async function setAuthCookies(accessToken: string, refreshToken: string) {
  const cookieStore = await cookies();

  // Set access token cookie (30 days for continuous seamless session)
  cookieStore.set('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  });

  // Set refresh token cookie (180 days)
  cookieStore.set('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 180 * 24 * 60 * 60, // 180 days
  });
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const cookieStore = await cookies();
  const token = cookieStore.get('accessToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

const refreshPromises = new Map<string, Promise<boolean>>();

// Function to handle authenticated requests, including refresh token logic
async function fetchWithAuth(endpoint: string, options: RequestInit = {}): Promise<Response> {
  let authHeaders = await getAuthHeaders();

  const buildHeaders = (baseAuthHeaders: Record<string, string>) => {
    const h = new Headers(options.headers);
    if (!h.has('Content-Type')) {
      h.set('Content-Type', 'application/json');
    }
    for (const [key, value] of Object.entries(baseAuthHeaders)) {
      h.set(key, value);
    }
    return h;
  };

  let response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: buildHeaders(authHeaders),
    signal: options.signal ?? AbortSignal.timeout(4000),
  });

  if (response.status === 401) {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('refreshToken')?.value;

    if (!refreshToken) {
      return response;
    }

    // If another request is currently refreshing this token, wait for it
    if (refreshPromises.has(refreshToken)) {
      const success = await refreshPromises.get(refreshToken);
      if (success) {
        authHeaders = await getAuthHeaders();
        return fetch(`${API_URL}${endpoint}`, {
          ...options,
          headers: buildHeaders(authHeaders),
          signal: AbortSignal.timeout(2500),
        });
      }
      return response;
    }

    // Start a new token refresh promise for this specific refresh token
    const refreshPromise = (async () => {
      const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${refreshToken}`,
        },
        signal: AbortSignal.timeout(2500),
      });

      if (refreshRes.ok) {
        const data = await refreshRes.json();
        await setAuthCookies(data.accessToken, data.refreshToken);
        return true;
      } else {
        // Refresh failed, clear cookies
        await logoutAction();
        return false;
      }
    })();

    // Store the promise so other concurrent requests can await it
    refreshPromises.set(refreshToken, refreshPromise);
    let success = false;
    try {
      success = await refreshPromise;
    } finally {
      refreshPromises.delete(refreshToken); // Always cleanup even if refresh throws
    }

    // Retry original request if refresh succeeded
    if (success) {
      authHeaders = await getAuthHeaders();
      response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: buildHeaders(authHeaders),
        signal: AbortSignal.timeout(2500),
      });
    }
  }

  return response;
}

export async function sendOtpAction(phone: string): Promise<AuthActionResult<SendOtpResponse>> {
  try {
    const headerStore = await headers();
    const clientIp = headerStore.get('x-forwarded-for') || headerStore.get('x-real-ip') || '';

    const res = await fetch(`${API_URL}/auth/send-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(clientIp ? { 'x-forwarded-for': clientIp } : {}),
      },
      body: JSON.stringify({ phone }),
    });

    if (!res.ok) {
      return {
        success: false,
        error: await extractApiError(res, 'Failed to send verification code. Please try again.'),
      };
    }

    const data = (await res.json()) as SendOtpResponse;
    return { success: true, data };
  } catch (err) {
    console.error('[sendOtpAction] Unexpected error:', err);
    return {
      success: false,
      error: 'Unable to send verification code right now. Please try again.',
    };
  }
}

export async function verifyOtpAction(
  phone: string,
  otp: string,
): Promise<AuthActionResult<VerifyOtpResponse>> {
  try {
    const res = await fetch(`${API_URL}/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, otp }),
    });

    if (!res.ok) {
      return {
        success: false,
        error: await extractApiError(res, 'Invalid verification code. Please try again.'),
      };
    }

    const data = (await res.json()) as VerifyOtpResponse;

    if (data.accessToken && data.refreshToken) {
      await setAuthCookies(data.accessToken, data.refreshToken);
    }

    return { success: true, data };
  } catch (err) {
    console.error('[verifyOtpAction] Unexpected error:', err);
    return {
      success: false,
      error: 'Unable to verify code right now. Please try again.',
    };
  }
}

export async function signupAction(
  phone: string,
  name: string,
  email?: string,
  otpToken?: string,
  referralCode?: string,
): Promise<AuthActionResult<SignupResponse>> {
  try {
    const cleanDigits = phone.replace(/\D/g, '');
    const userEmail = email?.trim() || `${cleanDigits}@fashionfriday.in`;
    const res = await fetch(`${API_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone,
        name,
        email: userEmail,
        otpToken,
        ...(referralCode ? { referralCode } : {}),
      }),
    });

    if (!res.ok) {
      return {
        success: false,
        error: await extractApiError(res, 'Could not complete signup. Please try again.'),
      };
    }

    const data = (await res.json()) as SignupResponse;

    if (data.accessToken && data.refreshToken) {
      await setAuthCookies(data.accessToken, data.refreshToken);
    }

    return { success: true, data };
  } catch (err) {
    console.error('[signupAction] Unexpected error:', err);
    return {
      success: false,
      error: 'Unable to complete signup right now. Please try again.',
    };
  }
}

export async function sendEmailOtpAction(): Promise<SendOtpResponse> {
  const res = await fetchWithAuth('/auth/email/send-otp', { method: 'POST' });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to send email OTP');
  }

  return res.json();
}

export async function verifyEmailOtpAction(
  otp: string,
): Promise<{ success: boolean; message: string; user: SignupResponse['user'] }> {
  const res = await fetchWithAuth('/auth/email/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ otp }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to verify email OTP');
  }

  return res.json();
}

export async function getMeAction(): Promise<SignupResponse['user'] | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('accessToken')?.value;
    const refreshToken = cookieStore.get('refreshToken')?.value;

    // If no tokens present in cookies, user is guest
    if (!token && !refreshToken) {
      return null;
    }

    const res = await fetchWithAuth('/auth/me', {
      method: 'GET',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return null;
    }

    return res.json();
  } catch {
    // Unauthenticated or temporary network disconnect
    return null;
  }
}

export async function updateProfileAction(
  data: UpdateUserBaseInput,
): Promise<SignupResponse['user']> {
  const res = await fetchWithAuth('/auth/profile', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to update profile');
  }

  return res.json();
}

export async function deleteAccountAction(): Promise<{ success: boolean; message: string }> {
  const res = await fetchWithAuth('/auth/account', { method: 'DELETE' });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to delete account');
  }

  await logoutAction();
  return res.json();
}

export async function logoutAction(): Promise<{ success: boolean; message: string }> {
  try {
    // Attempt backend logout, but don't fail if it doesn't work
    await fetchWithAuth('/auth/logout', { method: 'POST' });
  } catch {
    // Ignore server error for logout
  }

  const cookieStore = await cookies();
  cookieStore.delete('accessToken');
  cookieStore.delete('refreshToken');

  return { success: true, message: 'Logged out successfully' };
}

export async function sendPhoneOtpAction(): Promise<{ success: boolean; message: string }> {
  const res = await fetchWithAuth('/auth/phone/send-otp', { method: 'POST' });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Failed to send WhatsApp OTP');
  }

  return res.json();
}

export async function verifyPhoneOtpAction(otp: string): Promise<SignupResponse['user']> {
  const res = await fetchWithAuth('/auth/phone/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ otp }),
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.message || 'Invalid WhatsApp OTP');
  }

  return res.json();
}
