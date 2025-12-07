import { Link } from 'react-router-dom';
import { Plus, Loader2, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { IssueCard } from '@/components/issues/IssueCard';
import { useIssues } from '@/hooks/useIssues';

export function IssuesPage() {
  const { data: issues, isLoading, error } = useIssues();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Issues</h1>
          <p className="text-muted-foreground">Manage your comic book issues</p>
        </div>
        <Link to="/issues/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Issue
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
            <p className="text-destructive">Failed to load issues: {error.message}</p>
          </CardContent>
        </Card>
      ) : issues?.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No issues yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first comic issue to get started
            </p>
            <Link to="/issues/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create First Issue
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {issues?.map((issue) => (
            <IssueCard key={issue.id} issue={issue} />
          ))}
        </div>
      )}
    </div>
  );
}
