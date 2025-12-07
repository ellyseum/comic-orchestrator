import { useNavigate } from 'react-router-dom';
import { IssueForm } from '@/components/issues/IssueForm';
import { useCreateIssue } from '@/hooks/useIssues';
import type { CreateIssueInput } from '@/types/api';

export function NewIssuePage() {
  const navigate = useNavigate();
  const createIssue = useCreateIssue();

  const handleSubmit = async (input: CreateIssueInput) => {
    const result = await createIssue.mutateAsync(input);
    navigate(`/issues/${result.issueId}`);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <IssueForm
        onSubmit={handleSubmit}
        isLoading={createIssue.isPending}
        error={createIssue.error}
      />
    </div>
  );
}
