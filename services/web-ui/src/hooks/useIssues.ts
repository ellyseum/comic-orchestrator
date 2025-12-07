import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import type {
  Issue,
  IssueWithDetails,
  CreateIssueInput,
  CreateIssueResponse,
  GenerateImagesResponse,
} from '@/types/api';

export function useIssues() {
  return useQuery({
    queryKey: ['issues'],
    queryFn: () => apiRequest<Issue[]>('/issues'),
  });
}

export function useIssue(id: string) {
  return useQuery({
    queryKey: ['issues', id],
    queryFn: () => apiRequest<IssueWithDetails>(`/issues/${id}`),
    enabled: !!id,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && !['COMPLETE', 'ERROR'].includes(data.status)) {
        return 2000;
      }
      return false;
    },
  });
}

export function useCreateIssue() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateIssueInput) =>
      apiRequest<CreateIssueResponse>('/issues', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}

export function useGenerateImages(issueId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      apiRequest<GenerateImagesResponse>(`/issues/${issueId}/generate-images`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues', issueId] });
    },
  });
}
