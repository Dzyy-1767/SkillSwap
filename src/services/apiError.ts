export const API_REQUEST_TIMEOUT_TOKEN = 'SKILLSWAP_API_REQUEST_TIMEOUT';

type ErrorDetails = {
  name?: string;
  message?: string;
  code?: string;
  status?: number;
  statusCode?: number | string;
  cause?: unknown;
};

export type ApiResponseError = {
  error: unknown;
  status?: number;
  statusText?: string;
};

function readErrorDetails(error: unknown): ErrorDetails {
  if (error instanceof Error) {
    const details = error as Error & ErrorDetails;
    return {
      name: error.name,
      message: error.message,
      code: details.code,
      status: details.status,
      statusCode: details.statusCode,
      cause: details.cause,
    };
  }
  if (typeof error === 'object' && error !== null) return error as ErrorDetails;
  return { message: typeof error === 'string' ? error : undefined };
}

export function throwApiErrorIfPresent(result: ApiResponseError): void {
  if (!result.error) return;

  const details = readErrorDetails(result.error);
  const wrapped = new Error(details.message || result.statusText || 'API request failed');
  wrapped.name = details.name || 'ApiResponseError';
  Object.assign(wrapped, {
    status: result.status ?? details.status,
    statusText: result.statusText,
    code: details.code,
    cause: result.error,
  });
  throw wrapped;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const details = readErrorDetails(error);
  const cause = readErrorDetails(details.cause);
  const message = [details.message, cause.message].filter(Boolean).join(' ').toLowerCase();
  const statusValue = details.status ?? details.statusCode ?? cause.status ?? cause.statusCode;
  const status = typeof statusValue === 'string' ? Number(statusValue) : statusValue;

  if (
    message.includes(API_REQUEST_TIMEOUT_TOKEN.toLowerCase()) ||
    details.name === 'AbortError' ||
    cause.name === 'AbortError'
  ) {
    return 'Server terlalu lama merespons. Periksa status terbaru sebelum mencoba kembali.';
  }
  if (typeof status === 'number' && status >= 400 && status < 500) {
    if (status === 429) return 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.';
    return `Permintaan ditolak server (HTTP ${status}). Periksa data atau akses akun Anda.`;
  }
  if (typeof status === 'number' && status >= 500) {
    return `Server sedang bermasalah (HTTP ${status}). Coba lagi beberapa saat.`;
  }
  if (
    /network request failed|failed to fetch|fetch failed|networkerror|internet disconnected|offline|econn|enotfound/.test(
      message
    )
  ) {
    return 'Koneksi internet bermasalah. Data akan dimuat ulang saat koneksi pulih.';
  }
  return fallback;
}
