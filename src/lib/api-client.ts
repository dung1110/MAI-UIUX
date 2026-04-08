const API_BASE = '/api';
const DEFAULT_TIMEOUT = 30_000;

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { timeout?: number } = {},
): Promise<T> {
  const { timeout = DEFAULT_TIMEOUT, signal: callerSignal, ...fetchOptions } = options;

  // Combine caller's signal with timeout signal
  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), timeout);

  // If caller provides a signal, abort on either
  const onCallerAbort = () => timeoutController.abort();
  callerSignal?.addEventListener('abort', onCallerAbort);

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...fetchOptions,
      signal: timeoutController.signal,
      headers: {
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
      },
    });

    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText);
      throw new ApiError(res.status, text);
    }

    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) =>
    request<T>(path, { signal }),

  post: <T>(path: string, body: unknown, signal?: AbortSignal) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body), signal }),

  /**
   * Open an SSE stream. Returns Response for caller to read via
   * `response.body.getReader()`. Pass an AbortSignal to cancel.
   * Throws ApiError on non-2xx status.
   */
  stream: async (
    path: string,
    body: unknown,
    signal?: AbortSignal,
  ): Promise<Response> => {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText);
      throw new ApiError(res.status, text);
    }
    return res;
  },
};

export { ApiError };
