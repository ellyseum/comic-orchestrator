import { Check, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Character } from '@/types/api';

interface CharacterSelectProps {
  characters: Character[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

export function CharacterSelect({ characters, selected, onChange }: CharacterSelectProps) {
  const toggleCharacter = (id: string) => {
    if (selected.includes(id)) {
      onChange(selected.filter((s) => s !== id));
    } else {
      onChange([...selected, id]);
    }
  };

  if (characters.length === 0) {
    return (
      <div className="text-center py-8 border rounded-md bg-muted/50">
        <User className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">No characters available</p>
        <p className="text-xs text-muted-foreground">Create characters first to use them in issues</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {characters.map((character) => {
        const isSelected = selected.includes(character.id);

        return (
          <button
            key={character.id}
            type="button"
            onClick={() => toggleCharacter(character.id)}
            className={cn(
              'flex items-center gap-3 p-3 rounded-md border text-left transition-colors',
              isSelected
                ? 'border-primary bg-primary/10 text-primary'
                : 'border-input hover:border-primary/50'
            )}
          >
            <div
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center',
                isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted'
              )}
            >
              {isSelected ? <Check className="h-4 w-4" /> : <User className="h-4 w-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{character.name}</p>
              <p className="text-xs text-muted-foreground truncate">
                {character.personality.coreTraits?.slice(0, 2).join(', ')}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
