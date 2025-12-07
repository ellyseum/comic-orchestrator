import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/api/client';
import type { Character, CharactersResponse, CreateCharacterInput } from '@/types/api';

export function useCharacters() {
  return useQuery({
    queryKey: ['characters'],
    queryFn: () => apiRequest<CharactersResponse>('/characters'),
  });
}

export function useCharacter(id: string) {
  return useQuery({
    queryKey: ['characters', id],
    queryFn: () => apiRequest<Character>(`/characters/${id}`),
    enabled: !!id,
  });
}

export function useCreateCharacter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateCharacterInput) =>
      apiRequest<Character>('/characters', {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['characters'] });
    },
  });
}
