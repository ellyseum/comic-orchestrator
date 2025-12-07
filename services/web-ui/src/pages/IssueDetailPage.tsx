import { useParams } from 'react-router-dom';
import { Loader2, ImagePlus, AlertCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useIssue, useGenerateImages } from '@/hooks/useIssues';
import { useRegeneratePanelImage } from '@/hooks/usePanels';
import { ComicViewer } from '@/components/comic-viewer/ComicViewer';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { IssueStatusBadge } from '@/components/issues/IssueStatus';

export function IssueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: issue, isLoading, error, refetch } = useIssue(id!);
  const generateImages = useGenerateImages(id!);
  const regeneratePanel = useRegeneratePanelImage();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-lg text-destructive">Failed to load issue</p>
        <Link to="/issues">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Issues
          </Button>
        </Link>
      </div>
    );
  }

  const isGenerating = !['COMPLETE', 'ERROR'].includes(issue.status);
  const hasArtPrompts = issue.pages.some((p) =>
    p.panels.some((panel) => panel.status !== 'PENDING')
  );

  const handleGenerateImages = async () => {
    await generateImages.mutateAsync();
  };

  const handleRegeneratePanel = async (panelId: string) => {
    await regeneratePanel.mutateAsync(panelId);
    refetch();
  };

  const totalPanels = issue.pages.reduce((sum, p) => sum + p.panels.length, 0);
  const imagesGenerated = issue.pages.reduce(
    (sum, p) => sum + p.panels.filter((panel) => panel.imageUrl).length,
    0
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <Link to="/issues" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" />
            Back to Issues
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{issue.title}</h1>
            <IssueStatusBadge status={issue.status} />
          </div>
          <p className="text-muted-foreground">Issue #{issue.issueNumber}</p>
        </div>

        <div className="flex gap-2">
          {hasArtPrompts && issue.status === 'COMPLETE' && (
            <Button onClick={handleGenerateImages} disabled={generateImages.isPending}>
              {generateImages.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <ImagePlus className="h-4 w-4 mr-2" />
              )}
              Generate Images
            </Button>
          )}
        </div>
      </div>

      {/* Generation Progress */}
      {isGenerating && (
        <Card className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
              <div>
                <p className="font-medium text-blue-900 dark:text-blue-100">
                  Generation in progress...
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  This may take a few minutes
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Premise */}
      <Card>
        <CardHeader>
          <CardTitle>Premise</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{issue.premise}</p>
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{issue.pages.length}</div>
            <p className="text-xs text-muted-foreground">Pages</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{totalPanels}</div>
            <p className="text-xs text-muted-foreground">Panels</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{imagesGenerated}</div>
            <p className="text-xs text-muted-foreground">Images Generated</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-2xl font-bold">{issue.themes?.length ?? 0}</div>
            <p className="text-xs text-muted-foreground">Themes</p>
          </CardContent>
        </Card>
      </div>

      {/* Comic Viewer */}
      <Card>
        <CardHeader>
          <CardTitle>Comic Preview</CardTitle>
        </CardHeader>
        <CardContent>
          <ComicViewer issue={issue} onRegeneratePanel={handleRegeneratePanel} />
        </CardContent>
      </Card>
    </div>
  );
}
