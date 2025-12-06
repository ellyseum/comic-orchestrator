/**
 * Brain Agent Types
 *
 * TypeScript interfaces for all LLM brain agent inputs and outputs.
 * These define the JSON structures exchanged with Gemini.
 */

// ============================================================================
// Common Types
// ============================================================================

export type ImpactLevel = 'low' | 'medium' | 'high' | 'critical';
export type EmotionalImpact = 'low' | 'medium' | 'high' | 'severe';
export type ReadingDirection = 'ltr' | 'rtl';
export type PanelType = 'standard' | 'splash' | 'inset' | 'wide' | 'closeup';
export type BubbleType = 'dialogue' | 'shout' | 'whisper' | 'thought' | 'narration';

// ============================================================================
// Story Orchestrator Types
// ============================================================================

export interface StoryBeat {
  beat_id: string;
  summary: string;
  focus_characters: string[];
  location: string;
  is_major_moment: boolean;
}

export interface StoryPage {
  page_number: number;
  purpose: string;
  impact_level: ImpactLevel;
  beats: StoryBeat[];
}

export interface StoryAct {
  act_id: string;
  label: string;
  page_range: [number, number];
  summary: string;
  pages: StoryPage[];
}

export interface StoryPlanMeta {
  issue_title: string;
  target_page_count: number;
}

export interface StoryPlan {
  meta: StoryPlanMeta;
  acts: StoryAct[];
}

export interface StoryOrchestratorInput {
  premise: string;
  characters: CharacterProfile[];
  constraints: StoryConstraints;
}

export interface CharacterProfile {
  id: string;
  name: string;
  alias?: string;
  description: string;
  appearance: string;
  costume?: string;
  personality: string;
  powers?: string[];
  weaknesses?: string[];
}

export interface StoryConstraints {
  page_count: number;
  tone: string;
  act_structure?: number;
  genre?: string;
  themes?: string[];
}

// ============================================================================
// Layout Engine Types
// ============================================================================

export interface PanelBoundingBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayoutPanel {
  panel_id: string;
  type: PanelType;
  bbox: PanelBoundingBox;
  z_index: number;
  skew: number | null;
}

export interface LayoutPage {
  page_number: number;
  spread: boolean;
  layout_style: string;
  reading_direction: ReadingDirection;
  panels: LayoutPanel[];
}

export interface LayoutPlan {
  pages: LayoutPage[];
}

export interface LayoutEngineInput {
  pages: LayoutPageMetadata[];
}

export interface LayoutPageMetadata {
  page_number: number;
  impact_level: ImpactLevel;
  beat_count: number;
  character_count: number;
  is_double_spread_candidate: boolean;
}

// ============================================================================
// Scene Manager Types
// ============================================================================

export interface PanelCharacterAction {
  character_id: string;
  action: string;
  emotional_state: string;
}

export interface ScenePanel {
  panel_id: string;
  beat_ids: string[];
  summary: string;
  location: string;
  camera: string;
  characters: PanelCharacterAction[];
  tone: string;
  foreshadowing_notes: string;
}

export interface PageScenePlan {
  page_number: number;
  panels: ScenePanel[];
}

export interface SceneManagerInput {
  page_number: number;
  beats: StoryBeat[];
  layout: LayoutPage;
  characters: CharacterProfile[];
}

// ============================================================================
// Character Context Builder Types
// ============================================================================

export interface MemoryDocument {
  id: string;
  summary: string;
  emotional_impact: string;
  relationship_changes?: RelationshipChange[];
  growth_notes?: string;
  issue_id?: string;
  timestamp?: string;
}

export interface RelationshipChange {
  other_character_id: string;
  change: string;
  relationship_label: string;
}

export interface RelevantMemory {
  memory_id: string;
  summary: string;
  emotional_impact: string;
  timeframe: string;
}

export interface RelationshipView {
  other_character_id: string;
  relationship_label: string;
  current_feeling: string;
}

export interface CharacterContext {
  character_id: string;
  relevant_memories: RelevantMemory[];
  emotional_state: string;
  relationship_views: RelationshipView[];
  acting_notes: string;
}

export interface CharacterContextPlan {
  panel_id: string;
  character_context: CharacterContext[];
}

export interface CharacterContextBuilderInput {
  panel_id: string;
  panel_summary: string;
  characters: Array<{
    character_id: string;
    profile: CharacterProfile;
    memories: MemoryDocument[];
  }>;
}

// ============================================================================
// Character Actor (Dialogue) Types
// ============================================================================

export interface DialogueBlock {
  character_id: string;
  lines: string[];
  inner_thought: string | null;
  sfx: string[];
}

export interface PanelSfx {
  text: string;
  description: string;
}

export interface PanelDialoguePlan {
  panel_id: string;
  dialogue_blocks: DialogueBlock[];
  panel_sfx: PanelSfx[];
}

export interface CharacterActorInput {
  panel_id: string;
  panel_summary: string;
  character_context: CharacterContext[];
}

// ============================================================================
// Lettering Engine Types
// ============================================================================

export interface LetteringBubble {
  bubble_id: string;
  character_id: string;
  text: string;
  bubble_type: BubbleType;
  style_id: string;
  position_hint: string;
}

export interface LetteringSfx {
  sfx_id: string;
  text: string;
  style_id: string;
  position_hint: string;
}

export interface LetteringPlan {
  panel_id: string;
  bubbles: LetteringBubble[];
  sfx: LetteringSfx[];
}

export interface LetteringEngineInput {
  panel_id: string;
  panel_layout: LayoutPanel;
  dialogue_blocks: DialogueBlock[];
  panel_sfx: PanelSfx[];
  character_context: CharacterContext[];
}

// ============================================================================
// Panel Art Prompt Generator Types
// ============================================================================

export interface PanelArtPromptPlan {
  panel_id: string;
  positive_prompt: string;
  negative_prompt: string;
  camera: string;
  tone_tags: string[];
  style_tags: string[];
}

export interface PanelArtPromptGeneratorInput {
  panel_id: string;
  panel_summary: string;
  location: string;
  camera: string;
  tone: string;
  characters: Array<{
    character_id: string;
    action: string;
    emotional_state: string;
    appearance: string;
    costume?: string;
  }>;
  style_preferences: StylePreferences;
}

export interface StylePreferences {
  style: string;
  color_palette?: string;
  influences?: string[];
}

// ============================================================================
// Character Memory Writer Types
// ============================================================================

export interface MemoryEntry {
  memory_id: string;
  summary: string;
  emotional_impact: EmotionalImpact;
  relationship_changes: RelationshipChange[];
  growth_notes: string;
}

export interface CharacterMemoryEntry {
  character_id: string;
  memories: MemoryEntry[];
}

export interface CharacterMemoryPlan {
  issue_id: string;
  character_memories: CharacterMemoryEntry[];
}

export interface CharacterMemoryWriterInput {
  issue_id: string;
  issue_summary: string;
  characters: CharacterProfile[];
  events: IssueSummaryEvent[];
}

export interface IssueSummaryEvent {
  page_number: number;
  summary: string;
  characters_involved: string[];
  emotional_impact: ImpactLevel;
}
