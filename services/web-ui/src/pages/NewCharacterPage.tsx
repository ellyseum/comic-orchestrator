import { useNavigate } from 'react-router-dom';
import { CharacterForm } from '@/components/characters/CharacterForm';
import { useCreateCharacter } from '@/hooks/useCharacters';
import type { CreateCharacterInput } from '@/types/api';

export function NewCharacterPage() {
  const navigate = useNavigate();
  const createCharacter = useCreateCharacter();

  const handleSubmit = async (input: CreateCharacterInput) => {
    await createCharacter.mutateAsync(input);
    navigate('/characters');
  };

  return (
    <div className="max-w-2xl mx-auto">
      <CharacterForm
        onSubmit={handleSubmit}
        isLoading={createCharacter.isPending}
        error={createCharacter.error}
      />
    </div>
  );
}
