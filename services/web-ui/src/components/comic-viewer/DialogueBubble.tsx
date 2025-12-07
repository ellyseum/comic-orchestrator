import { cn } from '@/lib/utils';
import type { SpeakerType } from '@/types/api';

interface DialogueBubbleProps {
  text: string;
  speakerType: SpeakerType;
  position: number;
}

const positionClasses = [
  'top-0 left-0',
  'top-0 right-0',
  'bottom-0 left-0',
];

const speakerTypeStyles: Record<SpeakerType, string> = {
  CHARACTER: 'bg-white text-black border-black',
  NARRATOR: 'bg-yellow-100 text-black border-yellow-600 italic',
  CAPTION: 'bg-gray-100 text-gray-800 border-gray-400',
  SFX: 'bg-red-500 text-white border-red-700 font-bold uppercase',
  INTERNAL_MONOLOGUE: 'bg-blue-50 text-blue-900 border-blue-300 italic',
};

export function DialogueBubble({ text, speakerType, position }: DialogueBubbleProps) {
  if (!text) return null;

  const positionClass = positionClasses[position] || positionClasses[0];
  const styleClass = speakerTypeStyles[speakerType] || speakerTypeStyles.CHARACTER;

  return (
    <div
      className={cn(
        'absolute max-w-[80%] p-2 rounded-lg border text-xs shadow-sm',
        positionClass,
        styleClass
      )}
    >
      <p className="line-clamp-2">{text}</p>
    </div>
  );
}
