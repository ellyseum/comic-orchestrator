import { useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import type { CreateCharacterInput } from '@/types/api';

interface CharacterFormProps {
  onSubmit: (input: CreateCharacterInput) => void;
  isLoading?: boolean;
  error?: Error | null;
}

export function CharacterForm({ onSubmit, isLoading, error }: CharacterFormProps) {
  const [name, setName] = useState('');
  const [aliases, setAliases] = useState('');
  const [physicalDescription, setPhysicalDescription] = useState('');
  const [clothing, setClothing] = useState('');
  const [traits, setTraits] = useState('');
  const [motivations, setMotivations] = useState('');
  const [backstory, setBackstory] = useState('');
  const [isProtagonist, setIsProtagonist] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    onSubmit({
      name,
      aliases: aliases.split(',').map((a) => a.trim()).filter(Boolean),
      appearance: {
        physicalDescription,
        typicalAttire: clothing || undefined,
      },
      personality: {
        coreTraits: traits.split(',').map((t) => t.trim()).filter(Boolean),
        motivations: motivations.split(',').map((m) => m.trim()).filter(Boolean),
      },
      backstory: backstory || undefined,
      isProtagonist,
    });
  };

  const canSubmit = name.length > 0 && physicalDescription.length > 0 && traits.length > 0 && !isLoading;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="h-6 w-6" />
          Create New Character
        </CardTitle>
        <CardDescription>
          Define a character's appearance, personality, and backstory
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Character name"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Aliases</label>
              <Input
                value={aliases}
                onChange={(e) => setAliases(e.target.value)}
                placeholder="Comma-separated aliases"
              />
            </div>
          </div>

          {/* Appearance */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Physical Description *</label>
            <Textarea
              value={physicalDescription}
              onChange={(e) => setPhysicalDescription(e.target.value)}
              placeholder="Describe their physical appearance: height, build, hair, eyes, distinctive features..."
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Typical Attire</label>
            <Input
              value={clothing}
              onChange={(e) => setClothing(e.target.value)}
              placeholder="What do they usually wear?"
            />
          </div>

          {/* Personality */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Personality Traits *</label>
            <Input
              value={traits}
              onChange={(e) => setTraits(e.target.value)}
              placeholder="Comma-separated traits: brave, curious, impulsive..."
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Motivations</label>
            <Input
              value={motivations}
              onChange={(e) => setMotivations(e.target.value)}
              placeholder="What drives them? justice, revenge, love..."
            />
          </div>

          {/* Backstory */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Backstory</label>
            <Textarea
              value={backstory}
              onChange={(e) => setBackstory(e.target.value)}
              placeholder="Their history and background..."
              className="min-h-[100px]"
            />
          </div>

          {/* Protagonist */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isProtagonist"
              checked={isProtagonist}
              onChange={(e) => setIsProtagonist(e.target.checked)}
              className="h-4 w-4"
            />
            <label htmlFor="isProtagonist" className="text-sm font-medium">
              This is a protagonist character
            </label>
          </div>

          {/* Submit */}
          <Button type="submit" className="w-full" size="lg" disabled={!canSubmit}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Creating...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4 mr-2" />
                Create Character
              </>
            )}
          </Button>

          {error && (
            <p className="text-sm text-destructive text-center">{error.message}</p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
