import { Link } from 'react-router-dom';
import { Plus, Loader2, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { CharacterCard } from '@/components/characters/CharacterCard';
import { useCharacters } from '@/hooks/useCharacters';

export function CharactersPage() {
  const { data, isLoading, error } = useCharacters();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Characters</h1>
          <p className="text-muted-foreground">Manage your comic book characters</p>
        </div>
        <Link to="/characters/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Character
          </Button>
        </Link>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-destructive">Failed to load characters: {error.message}</p>
          </CardContent>
        </Card>
      ) : data?.characters.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No characters yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first character to use in comic issues
            </p>
            <Link to="/characters/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create First Character
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.characters.map((character) => (
            <CharacterCard key={character.id} character={character} />
          ))}
        </div>
      )}
    </div>
  );
}
