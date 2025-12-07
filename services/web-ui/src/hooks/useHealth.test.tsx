import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useHealth } from './useHealth';
import * as client from '@/api/client';
import type { ReactNode } from 'react';

vi.mock('@/api/client', () => ({
  apiRequest: vi.fn(),
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useHealth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns health status on success', async () => {
    const mockHealth = { status: 'ok', version: '1.0.0' };
    vi.mocked(client.apiRequest).mockResolvedValueOnce(mockHealth);

    const { result } = renderHook(() => useHealth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockHealth);
  });

  it('handles errors correctly', async () => {
    vi.mocked(client.apiRequest).mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useHealth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeDefined();
  });

  it('shows loading state initially', () => {
    vi.mocked(client.apiRequest).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    const { result } = renderHook(() => useHealth(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
  });
});
