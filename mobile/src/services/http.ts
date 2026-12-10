export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const sessionExpired = 'Your session has ended. Please sign in again.';

export function createHttpClient(apiUrl: string | undefined, timeoutMs = 10000) {
  return async function request<T>(path: string, options: RequestInit = {}, token?: string) {
    let base: URL;
    try {
      base = new URL(apiUrl ?? '');
      if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password ||
          base.search || base.hash) {
        throw new Error('Invalid API URL');
      }
    } catch {
      throw new ApiError('Set EXPO_PUBLIC_API_URL to the address of your Spring Boot backend.');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json');
    if (options.body) headers.set('Content-Type', 'application/json');
    if (token) headers.set('Authorization', `Bearer ${token}`);

    try {
      const response = await fetch(base.href.replace(/\/$/, '') + path, {
        ...options, headers, signal: controller.signal,
      });
      if (response.status === 401) {
        throw new ApiError(token ? sessionExpired : 'The registration number or password is incorrect.', 401);
      }
      if (response.status === 403) {
        throw new ApiError('Smart Hostel mobile is available to students only.', 403);
      }
      if (response.status === 429 || response.status === 503) {
        throw new ApiError('The backend is busy. Try again in a moment.', response.status);
      }
      if ([400, 409, 413].includes(response.status)) {
        const detail: { message?: unknown } | null = await response.json().catch(() => null);
        throw new ApiError(typeof detail?.message === 'string' && detail.message.length <= 200
          ? detail.message : 'Check the submitted details and try again.', response.status);
      }
      if (!response.ok) {
        throw new ApiError(
          response.status === 404
            ? 'This backend does not have the mobile endpoints. Run the enhanced project.'
            : 'The backend could not complete the request. Try again.',
          response.status,
        );
      }
      if (response.status === 204) return undefined as T;
      try {
        return (await response.json()) as T;
      } catch {
        if (controller.signal.aborted) throw new ApiError('The backend took too long to respond. Try again.');
        throw new ApiError('The backend returned an unexpected response.');
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        controller.signal.aborted
          ? 'The backend took too long to respond. Try again.'
          : 'Cannot reach the backend. Check the server address and your local network.',
      );
    } finally {
      clearTimeout(timeout);
    }
  };
}
