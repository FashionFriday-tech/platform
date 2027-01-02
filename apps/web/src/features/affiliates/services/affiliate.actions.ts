'use server';

import { cookies } from 'next/headers';

import { type MyAffiliateDashboardResponse } from '../types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

export type AffiliateDashboardActionResult =
  | { success: true; data: MyAffiliateDashboardResponse }
  | { success: false; status: number; error: string };

async function setAuthCookies(accessToken: string, refreshToken?: string) {
  const cookieStore = await cookies();

  cookieStore.set('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  });

  if (refreshToken) {
    cookieStore.set('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 180 * 24 * 60 * 60,
    });
  }
}

async function fetchDashboardWithToken(token: string): Promise<Response> {
  return fetch(`${API_URL}/affiliates/me`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  });
}

/**
 * Fetches the authenticated user's affiliate dashboard server-side using the
 * HttpOnly auth cookies so it never suffers from cross-subdomain cookie issues
 * or missing/stale localStorage tokens on client navigation.
 */
export async function getMyAffiliateDashboardAction(): Promise<AffiliateDashboardActionResult> {
  try {
    const cookieStore = await cookies();
    let accessToken = cookieStore.get('accessToken')?.value;
    const refreshToken = cookieStore.get('refreshToken')?.value;

    if (!accessToken && !refreshToken) {
      return { success: false, status: 401, error: 'Unauthorized' };
    }

    let res: Response | null = null;

    if (accessToken) {
      res = await fetchDashboardWithToken(accessToken);
    }

    if ((!res || res.status === 401) && refreshToken) {
      const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${refreshToken}`,
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });

      if (refreshRes.ok) {
        const refreshed = (await refreshRes.json()) as {
          accessToken?: string;
          refreshToken?: string;
        };
        if (refreshed.accessToken) {
          accessToken = refreshed.accessToken;
          await setAuthCookies(refreshed.accessToken, refreshed.refreshToken);
          res = await fetchDashboardWithToken(accessToken);
        }
      }
    }

    if (!res) {
      return { success: false, status: 401, error: 'Unauthorized' };
    }

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      return {
        success: false,
        status: res.status,
        error: body.message || `HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as MyAffiliateDashboardResponse;
    return { success: true, data };
  } catch (err: unknown) {
    return {
      success: false,
      status: 500,
      error: err instanceof Error ? err.message : 'Unable to load partner store',
    };
  }
}
