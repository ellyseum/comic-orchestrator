import { useState } from 'react';
import { Loader2, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { CharacterSelect } from '@/components/characters/CharacterSelect';
import { useCharacters } from '@/hooks/useCharacters';
import type { CreateIssueInput } from '@/types/api';

interface IssueFormProps {
  onSubmit: (input: CreateIssueInput) => void;
  isLoading?: boolean;
  error?: Error | null;
}

export function IssueForm({ onSubmit, isLoading, error }: IssueFormProps) {
  const { data: charactersData } = useCharacters();

  const [premise, setPremise] = useState('');
  const [selectedCharacters, setSelectedCharacters] = useState<string[]>([]);
  const [constraints, setConstraints] = useState({
    page_count: 5,
    tone: 'dramatic',
    act_structure: 3,
    genre: 'action',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      premise,
      characterIds: selectedCharacters,
      constraints,
    });
  };

  const canSubmit = premise.length >= 10 && selectedCharacters.length > 0 && !isLoading;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wand2 className="h-6 w-6" />
          Generate New Comic Issue
        </CardTitle>
        <CardDescription>
          Enter a premise and select characters to generate a complete comic issue
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Premise */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Story Premise</label>
            <Textarea
              value={premise}
              onChange={(e) => setPremise(e.target.value)}
              className="min-h-[120px]"
              placeholder="A young hero discovers their mentor has secretly been the villain all along..."
              required
              minLength={10}
            />
            <p className="text-xs text-muted-foreground">
              {premise.length}/10 characters minimum
            </p>
          </div>

          {/* Character Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Characters</label>
            <CharacterSelect
              characters={charactersData?.characters ?? []}
              selected={selectedCharacters}
              onChange={setSelectedCharacters}
            />
            {selectedCharacters.length === 0 && (
              <p className="text-xs text-amber-600">Select at least one character for your story</p>
            )}
          </div>

          {/* Constraints */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Page Count</label>
              <Input
                type="number"
                min={1}
                max={50}
                value={constraints.page_count}
                onChange={(e) =>
                  setConstraints({ ...constraints, page_count: parseInt(e.target.value) || 5 })
                }
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Acts</label>
              <Select
                value={constraints.act_structure.toString()}
                onChange={(e) =>
                  setConstraints({ ...constraints, act_structure: parseInt(e.target.value) })
                }
              >
                <option value="1">1 Act</option>
                <option value="2">2 Acts</option>
                <option value="3">3 Acts</option>
                <option value="4">4 Acts</option>
                <option value="5">5 Acts</option>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Tone</label>
              <Select
                value={constraints.tone}
                onChange={(e) => setConstraints({ ...constraints, tone: e.target.value })}
              >
                <option value="dramatic">Dramatic</option>
                <option value="action">Action</option>
                <option value="dark">Dark</option>
                <option value="comedic">Comedic</option>
                <option value="romantic">Romantic</option>
                <option value="horror">Horror</option>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Genre</label>
              <Select
                value={constraints.genre}
                onChange={(e) => setConstraints({ ...constraints, genre: e.target.value })}
              >
                <option value="action">Action</option>
                <option value="superhero">Superhero</option>
                <option value="fantasy">Fantasy</option>
                <option value="sci-fi">Sci-Fi</option>
                <option value="horror">Horror</option>
                <option value="noir">Noir</option>
                <option value="slice-of-life">Slice of Life</option>
              </Select>
            </div>
          </div>

          {/* Submit */}
          <Button type="submit" className="w-full" size="lg" disabled={!canSubmit}>
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Generating...
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4 mr-2" />
                Generate Issue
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
