import { useEffect, useState, useCallback } from 'react';
import { getApiBase } from '@/api/client';
import type { IssueWithDetails } from '@/types/api';

interface JobProgressState {
  data: IssueWithDetails | null;
  isConnected: boolean;
  error: Error | null;
}

export function useJobProgress(issueId: string, enabled = true): JobProgressState {
  const [state, setState] = useState<JobProgressState>({
    data: null,
    isConnected: false,
    error: null,
  });

  const connect = useCallback(() => {
    if (!enabled || !issueId) return;

    const eventSource = new EventSource(`${getApiBase()}/issues/${issueId}/events`);

    eventSource.onopen = () => {
      setState((prev) => ({ ...prev, isConnected: true, error: null }));
    };

    eventSource.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === 'status') {
          setState((prev) => ({ ...prev, data: parsed.data }));
        }
      } catch (err) {
        console.error('Failed to parse SSE message:', err);
      }
    };

    eventSource.onerror = () => {
      setState((prev) => ({
        ...prev,
        isConnected: false,
        error: new Error('Connection lost'),
      }));
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [issueId, enabled]);

  useEffect(() => {
    const cleanup = connect();
    return cleanup;
  }, [connect]);

  return state;
}
