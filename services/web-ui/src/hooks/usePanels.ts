import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';

interface RegeneratePanelResponse {
  panelId: string;
  imageUrl: string;
}

export function useRegeneratePanelImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (panelId: string) =>
      apiRequest<RegeneratePanelResponse>(`/panels/${panelId}/regenerate-image`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['issues'] });
    },
  });
}
