// ============================================================================
// Issue Types
// ============================================================================

export type IssueStatus =
  | 'DRAFT'
  | 'OUTLINING'
  | 'GENERATING_PAGES'
  | 'GENERATING_ART_PROMPTS'
  | 'COMPLETE'
  | 'ERROR';

export type PanelStatus =
  | 'PENDING'
  | 'SCENE_DESCRIBED'
  | 'DIALOGUE_ADDED'
  | 'LETTERING_PLANNED'
  | 'ART_PROMPT_GENERATED'
  | 'IMAGE_GENERATING'
  | 'IMAGE_GENERATED'
  | 'IMAGE_FAILED'
  | 'COMPLETE';

export type SpeakerType =
  | 'CHARACTER'
  | 'NARRATOR'
  | 'CAPTION'
  | 'SFX'
  | 'INTERNAL_MONOLOGUE';

export interface Issue {
  id: string;
  issueNumber: number;
  title: string;
  premise: string;
  synopsis: string | null;
  themes: string[];
  status: IssueStatus;
  generatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DialogueLine {
  id: string;
  lineOrder: number;
  text: string;
  characterId: string | null;
  speakerType: SpeakerType;
  emotion: string | null;
  deliveryStyle: string | null;
}

export interface PanelCharacter {
  characterId: string;
  expression: string | null;
  pose: string | null;
  position: string | null;
}

export interface Panel {
  id: string;
  panelNumber: number;
  sceneDescription: string;
  cameraAngle: string | null;
  artPrompt: string | null;
  imageUrl: string | null;
  imageStoragePath: string | null;
  imageMimeType: string | null;
  imageGeneratedAt: string | null;
  imageVariant: number;
  status: PanelStatus;
  characters: PanelCharacter[];
  dialogueLines: DialogueLine[];
}

export interface Page {
  id: string;
  pageNumber: number;
  sceneDescription: string | null;
  mood: string | null;
  status: string;
  panels: Panel[];
}

export interface IssueWithDetails extends Issue {
  pages: Page[];
}

export interface CreateIssueInput {
  premise: string;
  characterIds: string[];
  constraints?: {
    page_count?: number;
    tone?: string;
    act_structure?: number;
    genre?: string;
    themes?: string[];
  };
}

export interface CreateIssueResponse {
  issueId: string;
  title: string;
  pageCount: number;
}

export interface GenerateImagesResponse {
  issueId: string;
  generated: number;
  failed: number;
  panels: Array<{
    panelId: string;
    success: boolean;
    imageUrl?: string;
    error?: string;
  }>;
}

// ============================================================================
// Character Types
// ============================================================================

export interface CharacterAppearance {
  physicalDescription: string;
  age?: string;
  height?: string;
  build?: string;
  distinctiveFeatures?: string[];
  clothing?: string;
  accessories?: string[];
}

export interface CharacterPersonality {
  traits: string[];
  mannerisms?: string[];
  speechPatterns?: string[];
  motivations?: string[];
  fears?: string[];
  quirks?: string[];
}

export interface Character {
  id: string;
  name: string;
  aliases: string[];
  appearance: CharacterAppearance;
  personality: CharacterPersonality;
  visualTags: string[];
  backstory: string | null;
  relationships: Record<string, string> | null;
  isProtagonist: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCharacterInput {
  name: string;
  aliases?: string[];
  appearance: CharacterAppearance;
  personality: CharacterPersonality;
  visualTags?: string[];
  backstory?: string;
  relationships?: Record<string, string>;
  isProtagonist?: boolean;
}

export interface CharactersResponse {
  characters: Character[];
  count: number;
}

// ============================================================================
// Health Types
// ============================================================================

export interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: string;
  service: string;
}

// ============================================================================
// SSE Event Types
// ============================================================================

export interface SSEEvent {
  type: 'status' | 'progress' | 'complete' | 'error';
  data: IssueWithDetails | { message: string };
}
