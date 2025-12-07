import { Link } from 'react-router-dom';
import { BookOpen, Github } from 'lucide-react';
import { useHealth } from '@/hooks/useHealth';
import { Badge } from '@/components/ui/Badge';

export function Header() {
  const { data: health, isError } = useHealth();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center">
        <Link to="/" className="flex items-center space-x-2">
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="font-bold text-lg">Comic Orchestrator</span>
        </Link>

        <div className="flex flex-1 items-center justify-end space-x-4">
          <Badge
            variant={health?.status === 'ok' ? 'default' : 'destructive'}
            className={health?.status === 'ok' ? 'bg-green-500' : ''}
          >
            {isError ? 'Disconnected' : health?.status === 'ok' ? 'Connected' : 'Checking...'}
          </Badge>

          <a
            href="https://github.com/ellyseum/comic-orchestrator"
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <Github className="h-5 w-5" />
          </a>
        </div>
      </div>
    </header>
  );
}
