import { Link } from 'react-router-dom';
import { BookOpen, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { IssueStatusBadge } from './IssueStatus';
import { formatRelativeTime, truncate } from '@/lib/utils';
import type { Issue } from '@/types/api';

interface IssueCardProps {
  issue: Issue;
}

export function IssueCard({ issue }: IssueCardProps) {
  return (
    <Link to={`/issues/${issue.id}`}>
      <Card className="hover:border-primary/50 transition-colors cursor-pointer">
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <CardTitle className="text-lg flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                {issue.title}
              </CardTitle>
              <p className="text-sm text-muted-foreground">Issue #{issue.issueNumber}</p>
            </div>
            <IssueStatusBadge status={issue.status} />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">{truncate(issue.premise, 150)}</p>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {formatRelativeTime(issue.createdAt)}
            </div>
            {issue.themes.length > 0 && (
              <div className="flex gap-1">
                {issue.themes.slice(0, 2).map((theme) => (
                  <Badge key={theme} variant="outline" className="text-xs">
                    {theme}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
