import { useState } from 'react';
import { Loader2, Wand2, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { CharacterSelect } from '@/components/characters/CharacterSelect';
import { useCharacters } from '@/hooks/useCharacters';
import type { CreateIssueInput } from '@/types/api';

// Random story premises for quick testing
const RANDOM_PREMISES = [
  'A young hero discovers their beloved mentor has secretly been the villain orchestrating every crisis they\'ve faced. Now they must confront the person who taught them everything while the city burns around them.',
  'Two rival heroes are forced to work together when their nemeses form an unexpected alliance. Old grudges threaten to tear them apart as they race against time to stop a doomsday weapon.',
  'A retired superhero is pulled back into action when their old team starts disappearing one by one. Someone knows all their secrets, and the hunter is becoming the hunted.',
  'An ordinary person accidentally gains the powers of the city\'s greatest fallen hero. Now every villain wants them dead, every hero wants answers, and they just want to survive.',
  'The villain wins. In the aftermath, a small resistance forms to take back their city from the new regime, but not everyone agrees on how far they\'re willing to go.',
  'A hero from the future arrives with a warning: in three days, everything ends. But their presence might be the very thing that causes the catastrophe they\'re trying to prevent.',
  'When a hero\'s secret identity is exposed to the world, they must protect their loved ones from every enemy they\'ve ever made while the public turns against them.',
  'A mysterious new power is awakening across the city, turning ordinary people into unstable metahumans. The heroes must find the source before the chaos becomes irreversible.',
  'Two heroes who were once lovers find themselves on opposite sides of a moral divide when one decides to cross the line and become judge, jury, and executioner.',
  'A hero wakes up in an alternate reality where they\'re the villain and their nemesis is the world\'s greatest champion. They must find a way home before losing themselves to this dark reflection.',
  'The city\'s protector makes a deal with a cosmic entity to save millions, but the price may cost them their humanity. Each day they feel themselves slipping further from who they used to be.',
  'A team of young sidekicks must step up when all the adult heroes vanish during a massive attack. They\'re not ready, but the city needs someone to stand.',
  'A reformed villain tries to atone by becoming a hero, but their past keeps catching up with them. Former allies want revenge, and the heroes don\'t trust their change of heart.',
  'An ancient evil awakens beneath the city, and the only ones who know how to stop it are a hero and the immortal villain who imprisoned it centuries ago.',
  'When time starts looping, a hero realizes they\'re stuck reliving the same disastrous day. Each iteration reveals new clues, but also new horrors they couldn\'t prevent.',
];

const TONES = ['dramatic', 'action', 'dark', 'comedic', 'romantic', 'horror'];
const GENRES = ['action', 'superhero', 'fantasy', 'sci-fi', 'horror', 'noir', 'slice-of-life'];

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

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

  // Randomize all fields for quick testing
  const handleRandomize = () => {
    setPremise(randomElement(RANDOM_PREMISES));
    
    // Randomly select 1-3 characters if available
    const availableCharacters = charactersData?.characters ?? [];
    if (availableCharacters.length > 0) {
      const shuffled = [...availableCharacters].sort(() => Math.random() - 0.5);
      const count = Math.min(Math.floor(Math.random() * 3) + 1, shuffled.length);
      setSelectedCharacters(shuffled.slice(0, count).map(c => c.id));
    }
    
    setConstraints({
      page_count: Math.floor(Math.random() * 8) + 3, // 3-10 pages
      tone: randomElement(TONES),
      act_structure: Math.floor(Math.random() * 3) + 2, // 2-4 acts
      genre: randomElement(GENRES),
    });
  };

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
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Wand2 className="h-6 w-6" />
              Generate New Comic Issue
            </CardTitle>
            <CardDescription>
              Enter a premise and select characters to generate a complete comic issue
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleRandomize}
            className="flex items-center gap-2"
          >
            <Shuffle className="h-4 w-4" />
            Randomize
          </Button>
        </div>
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
