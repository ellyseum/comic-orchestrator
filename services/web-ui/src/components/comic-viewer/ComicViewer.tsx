import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PanelGrid } from './PanelGrid';
import type { IssueWithDetails } from '@/types/api';

interface ComicViewerProps {
  issue: IssueWithDetails;
  onRegeneratePanel?: (panelId: string) => void;
}

export function ComicViewer({ issue, onRegeneratePanel }: ComicViewerProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const pages = issue.pages;

  const goToPreviousPage = () => setCurrentPage((p) => Math.max(0, p - 1));
  const goToNextPage = () => setCurrentPage((p) => Math.min(pages.length - 1, p + 1));

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 bg-muted rounded-lg">
        <p className="text-muted-foreground">No pages generated yet</p>
      </div>
    );
  }

  const page = pages[currentPage];

  return (
    <div className="flex flex-col gap-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">
          Page {page.pageNumber} of {pages.length}
        </h3>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={goToPreviousPage}
            disabled={currentPage === 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-muted-foreground min-w-[3rem] text-center">
            {currentPage + 1} / {pages.length}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={goToNextPage}
            disabled={currentPage === pages.length - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Scene Description */}
      {page.sceneDescription && (
        <p className="text-sm text-muted-foreground italic">
          {page.sceneDescription}
        </p>
      )}

      {/* Panel Grid */}
      <PanelGrid panels={page.panels} onRegeneratePanel={onRegeneratePanel} />

      {/* Page Navigation Thumbnails */}
      <div className="flex gap-2 overflow-x-auto py-2">
        {pages.map((p, index) => (
          <button
            key={p.id}
            onClick={() => setCurrentPage(index)}
            className={`flex-shrink-0 w-16 h-20 rounded border-2 transition-colors flex items-center justify-center ${
              index === currentPage
                ? 'border-primary bg-primary/10'
                : 'border-muted hover:border-primary/50'
            }`}
          >
            <span className="text-xs font-medium">{p.pageNumber}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
