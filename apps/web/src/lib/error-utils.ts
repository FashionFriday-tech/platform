const INTERNAL_ERROR_PATTERNS = [
  /Minified React error #\d+/i,
  /An error occurred in the Server Components render/i,
  /NEXT_NOT_FOUND/,
  /NEXT_REDIRECT/,
];

/**
 * Extracts a user-readable error message from an unknown error,
 * filtering out Next.js / React production-masked server action errors (e.g. #441).
 */
export function getSafeErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  let rawMessage = '';

  if (err instanceof Error) {
    rawMessage = err.message;
  } else if (typeof err === 'string') {
    rawMessage = err;
  } else if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (Array.isArray(msg)) {
      rawMessage = msg.filter((m): m is string => typeof m === 'string').join(', ');
    } else if (typeof msg === 'string') {
      rawMessage = msg;
    }
  }

  const trimmed = rawMessage.trim();
  if (!trimmed || INTERNAL_ERROR_PATTERNS.some((pattern) => pattern.test(trimmed))) {
    return fallback;
  }

  return trimmed;
}
