'use server';

import { cookies } from 'next/headers';

import type { MyReferralsApiResponse } from '../types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';

async function setAuthCookies(accessToken: string, refreshToken: string) {
  const cookieStore = await cookies();
  cookieStore.set('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  });

  cookieStore.set('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 180 * 24 * 60 * 60, // 180 days
  });
}

async function getAuthHeaders(explicitToken?: string): Promise<Record<string, string>> {
  if (explicitToken) {
    return { Authorization: `Bearer ${explicitToken}` };
  }
  const cookieStore = await cookies();
  const token = cookieStore.get('accessToken')?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export type FetchMyReferralsResult =
  | { success: true; data: MyReferralsApiResponse }
  | { success: false; status: number; error: string };

/**
 * Server Action to fetch current user's referrals using HttpOnly auth cookies
 * with automatic refresh-token retry on 401.
 */
export async function fetchMyReferralsAction(
  explicitToken?: string,
): Promise<FetchMyReferralsResult> {
  try {
    let authHeaders = await getAuthHeaders(explicitToken);
    let response = await fetch(`${API_URL}/referrals/me`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
      },
      signal: AbortSignal.timeout(10000),
    });

    if (response.status === 401) {
      const cookieStore = await cookies();
      const refreshToken = cookieStore.get('refreshToken')?.value;

      if (refreshToken) {
        try {
          const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${refreshToken}`,
            },
            signal: AbortSignal.timeout(8000),
          });

          if (refreshRes.ok) {
            const tokens = (await refreshRes.json()) as {
              accessToken: string;
              refreshToken: string;
            };
            await setAuthCookies(tokens.accessToken, tokens.refreshToken);
            authHeaders = { Authorization: `Bearer ${tokens.accessToken}` };
            response = await fetch(`${API_URL}/referrals/me`, {
              method: 'GET',
              cache: 'no-store',
              headers: {
                'Content-Type': 'application/json',
                ...authHeaders,
              },
              signal: AbortSignal.timeout(10000),
            });
          }
        } catch (refreshErr) {
          console.error('[referrals.actions] Token refresh error:', refreshErr);
        }
      }
    }

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      const message =
        typeof errBody?.message === 'string'
          ? errBody.message
          : `Failed to load referrals (HTTP ${response.status})`;
      return { success: false, status: response.status, error: message };
    }

    const data = (await response.json()) as MyReferralsApiResponse;
    return { success: true, data };
  } catch (err) {
    console.error('[referrals.actions] Fetch error:', err);
    return {
      success: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Unable to connect to referrals server',
    };
  }
}
