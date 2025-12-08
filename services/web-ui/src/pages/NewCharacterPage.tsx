import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Palette, FileText } from 'lucide-react';
import { CharacterForm } from '@/components/characters/CharacterForm';
import { VisualCharacterForm } from '@/components/characters/VisualCharacterForm';
import { useCreateCharacter, useCreateCharacterWithVisuals } from '@/hooks/useCharacters';
import { Button } from '@/components/ui/Button';
import type { CreateCharacterInput } from '@/types/api';
import type { CreateCharacterWithVisualsInput } from '@/types/characterVisuals';

type FormMode = 'visual' | 'text';

export function NewCharacterPage() {
  const navigate = useNavigate();
  const [formMode, setFormMode] = useState<FormMode>('visual');
  const createCharacter = useCreateCharacter();
  const createCharacterWithVisuals = useCreateCharacterWithVisuals();

  const handleTextSubmit = async (input: CreateCharacterInput) => {
    await createCharacter.mutateAsync(input);
    navigate('/characters');
  };

  const handleVisualSubmit = async (input: CreateCharacterWithVisualsInput) => {
    await createCharacterWithVisuals.mutateAsync(input);
    navigate('/characters');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Mode Toggle */}
      <div className="flex items-center justify-center gap-2 p-1 bg-muted rounded-lg w-fit mx-auto">
        <Button
          variant={formMode === 'visual' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setFormMode('visual')}
          className="flex items-center gap-2"
        >
          <Palette className="h-4 w-4" />
          Visual Tags
        </Button>
        <Button
          variant={formMode === 'text' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setFormMode('text')}
          className="flex items-center gap-2"
        >
          <FileText className="h-4 w-4" />
          Text Description
        </Button>
      </div>

      {/* Form */}
      {formMode === 'visual' ? (
        <VisualCharacterForm
          onSubmit={handleVisualSubmit}
          isLoading={createCharacterWithVisuals.isPending}
          error={createCharacterWithVisuals.error}
        />
      ) : (
        <CharacterForm
          onSubmit={handleTextSubmit}
          isLoading={createCharacter.isPending}
          error={createCharacter.error}
        />
      )}
    </div>
  );
}

