const BASE_URL = import.meta.env.VITE_API_URL || '/api';

type Params = Record<string, string | number | null | undefined>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }
}

export function apiUrl(path: string, params: Params = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  return `${BASE_URL}${path}${query.size > 0 ? `?${query}` : ''}`;
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'include',
      headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: isForm ? body : body && JSON.stringify(body)
    } as RequestInit);
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(data?.error ?? 'The server could not complete this request.', response.status);
  return data as T;
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>('GET', apiUrl(path, params)),
  post: <T>(path: string, body?: unknown) => request<T>('POST', apiUrl(path), body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', apiUrl(path), body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', apiUrl(path), body),
  delete: <T>(path: string) => request<T>('DELETE', apiUrl(path))
};
