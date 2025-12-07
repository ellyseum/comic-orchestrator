import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { IssueStatus } from '@/types/api';

interface IssueStatusBadgeProps {
  status: IssueStatus;
  className?: string;
}

const statusConfig: Record<IssueStatus, { color: string; label: string }> = {
  DRAFT: { color: 'bg-gray-500', label: 'Draft' },
  OUTLINING: { color: 'bg-blue-500', label: 'Outlining' },
  GENERATING_PAGES: { color: 'bg-purple-500', label: 'Generating Pages' },
  GENERATING_ART_PROMPTS: { color: 'bg-orange-500', label: 'Art Prompts' },
  COMPLETE: { color: 'bg-green-500', label: 'Complete' },
  ERROR: { color: 'bg-red-500', label: 'Error' },
};

export function IssueStatusBadge({ status, className }: IssueStatusBadgeProps) {
  const config = statusConfig[status] ?? statusConfig.DRAFT;

  return (
    <Badge
      className={cn(
        config.color,
        'text-white border-0',
        status === 'OUTLINING' || status === 'GENERATING_PAGES' || status === 'GENERATING_ART_PROMPTS'
          ? 'animate-pulse'
          : '',
        className
      )}
    >
      {config.label}
    </Badge>
  );
}
