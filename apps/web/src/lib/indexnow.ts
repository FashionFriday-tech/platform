import { SITE_URL } from '@/lib/seo';

export const INDEXNOW_KEY = 'ff8e3a9c2d1b4f7a90e6c5b3d8a1f4e2';
export const INDEXNOW_KEY_LOCATION = `${SITE_URL}/${INDEXNOW_KEY}.txt`;

/**
 * Notifies IndexNow (Bing, ChatGPT Search, Yandex) about new or updated URLs.
 * Best-effort and non-blocking so it never breaks cache revalidation.
 */
export async function submitIndexNow(pathsOrUrls: string[]): Promise<void> {
  if (process.env.NODE_ENV !== 'production' || pathsOrUrls.length === 0) {
    return;
  }

  const urlList = Array.from(
    new Set(
      pathsOrUrls
        .map((item) => {
          const trimmed = item.trim();
          if (!trimmed) {
            return '';
          }
          if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
            return trimmed;
          }
          return `${SITE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
        })
        .filter(Boolean),
    ),
  );

  if (urlList.length === 0) {
    return;
  }

  try {
    await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify({
        host: new URL(SITE_URL).host,
        key: INDEXNOW_KEY,
        keyLocation: INDEXNOW_KEY_LOCATION,
        urlList,
      }),
    });
  } catch (err) {
    console.warn('IndexNow submission failed (non-fatal):', err);
  }
}
