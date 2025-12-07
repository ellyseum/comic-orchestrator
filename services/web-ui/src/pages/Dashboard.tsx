import { Link } from 'react-router-dom';
import { BookOpen, Users, Plus, Wand2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { IssueCard } from '@/components/issues/IssueCard';
import { useIssues } from '@/hooks/useIssues';
import { useCharacters } from '@/hooks/useCharacters';

export function Dashboard() {
  const { data: issues, isLoading: issuesLoading } = useIssues();
  const { data: characters, isLoading: charactersLoading } = useCharacters();

  const recentIssues = issues?.slice(0, 3) ?? [];
  const issueCount = issues?.length ?? 0;
  const characterCount = characters?.count ?? 0;
  const completeCount = issues?.filter((i) => i.status === 'COMPLETE').length ?? 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome to Comic Orchestrator</p>
        </div>
        <Link to="/issues/new">
          <Button>
            <Wand2 className="h-4 w-4 mr-2" />
            New Issue
          </Button>
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Issues</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{issuesLoading ? '...' : issueCount}</div>
            <p className="text-xs text-muted-foreground">{completeCount} completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Characters</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{charactersLoading ? '...' : characterCount}</div>
            <p className="text-xs text-muted-foreground">Available for stories</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
            <Plus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Link to="/issues/new" className="block">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Wand2 className="h-3 w-3 mr-2" />
                Generate Issue
              </Button>
            </Link>
            <Link to="/characters/new" className="block">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Users className="h-3 w-3 mr-2" />
                Create Character
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Recent Issues */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Recent Issues</h2>
          <Link to="/issues" className="text-sm text-primary hover:underline">
            View all
          </Link>
        </div>

        {recentIssues.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No issues yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first comic issue to get started
              </p>
              <Link to="/issues/new">
                <Button>
                  <Wand2 className="h-4 w-4 mr-2" />
                  Generate First Issue
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
