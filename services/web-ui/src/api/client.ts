const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  // Only set Content-Type for requests with a body
  const headers: Record<string, string> = {
    ...(options?.headers as Record<string, string>),
  };
  
  if (options?.body) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }));
    throw new ApiError(
      error.message ?? `Request failed: ${response.status}`,
      response.status,
      error.error
    );
  }

  return response.json();
}

export function getApiBase(): string {
  return API_BASE;
}

// API client with all methods
export const apiClient = {
  health: () => apiRequest<{ status: string; version: string }>('/health', { method: 'GET' }),

  getCharacters: () => apiRequest<unknown[]>('/characters', { method: 'GET' }),

  getCharacter: (id: string) => apiRequest<unknown>(`/characters/${id}`, { method: 'GET' }),

  createCharacter: (data: unknown) =>
    apiRequest<unknown>('/characters', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getIssues: () => apiRequest<unknown[]>('/issues', { method: 'GET' }),

  getIssue: (id: string) => apiRequest<unknown>(`/issues/${id}`, { method: 'GET' }),

  createIssue: (data: unknown) =>
    apiRequest<unknown>('/issues', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};
