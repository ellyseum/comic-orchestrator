import { User, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { Character } from '@/types/api';

interface CharacterCardProps {
  character: Character;
  onClick?: () => void;
}

export function CharacterCard({ character, onClick }: CharacterCardProps) {
  return (
    <Card
      className={onClick ? 'hover:border-primary/50 transition-colors cursor-pointer' : ''}
      onClick={onClick}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
              <User className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                {character.name}
                {character.isProtagonist && <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />}
              </CardTitle>
              {character.aliases.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  aka {character.aliases.join(', ')}
                </p>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {character.appearance.physicalDescription}
        </p>

        <div className="flex flex-wrap gap-1">
          {character.personality.coreTraits?.slice(0, 4).map((trait) => (
            <Badge key={trait} variant="secondary" className="text-xs">
              {trait}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
