import { RefreshCw, ImageOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DialogueBubble } from './DialogueBubble';
import { getApiBase } from '@/api/client';
import type { Panel } from '@/types/api';

interface PanelGridProps {
  panels: Panel[];
  onRegeneratePanel?: (panelId: string) => void;
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-gray-500',
  SCENE_DESCRIBED: 'bg-yellow-500',
  DIALOGUE_ADDED: 'bg-blue-500',
  ART_PROMPT_GENERATED: 'bg-purple-500',
  IMAGE_GENERATING: 'bg-orange-500 animate-pulse',
  IMAGE_GENERATED: 'bg-green-500',
  IMAGE_FAILED: 'bg-red-500',
  COMPLETE: 'bg-green-600',
};

export function PanelGrid({ panels, onRegeneratePanel }: PanelGridProps) {
  const apiBase = getApiBase();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {panels.map((panel) => (
        <div
          key={panel.id}
          className="relative border rounded-lg overflow-hidden bg-card"
        >
          {/* Panel Image */}
          <div className="aspect-[4/3] relative bg-muted">
            {panel.imageUrl ? (
              <img
                src={panel.imageUrl.startsWith('http') ? panel.imageUrl : `${apiBase}${panel.imageUrl}`}
                alt={`Panel ${panel.panelNumber}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                <ImageOff className="h-8 w-8 mb-2" />
                <span className="text-xs">No image</span>
              </div>
            )}

            {/* Dialogue Bubbles Overlay */}
            <div className="absolute inset-0 pointer-events-none p-2">
              {panel.dialogueLines.slice(0, 3).map((line, idx) => (
                <DialogueBubble
                  key={line.id}
                  text={line.text}
                  speakerType={line.speakerType}
                  position={idx}
                />
              ))}
            </div>
          </div>

          {/* Panel Footer */}
          <div className="p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Panel {panel.panelNumber}</span>
              <Badge className={`${statusColors[panel.status] ?? 'bg-gray-500'} text-white border-0`}>
                {panel.status.replace(/_/g, ' ')}
              </Badge>
            </div>

            <p className="text-xs text-muted-foreground line-clamp-2">
              {panel.sceneDescription}
            </p>

            {onRegeneratePanel && (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => onRegeneratePanel(panel.id)}
                disabled={panel.status === 'IMAGE_GENERATING'}
              >
                <RefreshCw className="h-3 w-3 mr-2" />
                Regenerate Image
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
