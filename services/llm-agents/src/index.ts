/**
 * LLM Agents Package
 *
 * Brain agents for AI comic generation. Each agent calls Gemini
 * with specific system prompts and expects structured JSON outputs.
 */

// Story Orchestrator
export {
  runStoryOrchestrator,
  STORY_ORCHESTRATOR_SYSTEM_PROMPT,
} from './storyOrchestrator.js';

// Layout Engine
export {
  runLayoutEngine,
  LAYOUT_ENGINE_SYSTEM_PROMPT,
} from './layoutEngine.js';

// Scene Manager
export {
  runSceneManager,
  SCENE_MANAGER_SYSTEM_PROMPT,
} from './sceneManager.js';

// Character Context Builder
export {
  runCharacterContextBuilder,
  CHARACTER_CONTEXT_BUILDER_SYSTEM_PROMPT,
} from './characterContextBuilder.js';

// Character Actor (Dialogue)
export {
  runCharacterActor,
  CHARACTER_ACTOR_SYSTEM_PROMPT,
} from './characterActor.js';

// Lettering Engine
export {
  runLetteringEngine,
  LETTERING_ENGINE_SYSTEM_PROMPT,
} from './letteringEngine.js';

// Panel Art Prompt Generator
export {
  runPanelArtPromptGenerator,
  PANEL_ART_PROMPT_SYSTEM_PROMPT,
} from './panelArtPromptGenerator.js';

// Panel Image Generator
export {
  runPanelImageGenerator,
  type PanelImageGeneratorInput,
  type PanelImageGeneratorOutput,
} from './panelImageGenerator.js';

// Character Memory Writer
export {
  runCharacterMemoryWriter,
  CHARACTER_MEMORY_WRITER_SYSTEM_PROMPT,
} from './characterMemoryWriter.js';

// Character Visual Prompt Builder
export {
  buildPhysicalDescription,
  buildCostumeDescription,
  buildReferenceSheetPrompt,
  buildCanonicalPromptPrefix,
  getArtStylePrompt,
  REFERENCE_NEGATIVE_PROMPT,
} from './characterVisualPromptBuilder.js';

// Character Reference Generator
export { generateCharacterReference } from './characterReferenceGenerator.js';

// Character Image Analyzer
export {
  analyzeCharacterImage,
  fetchImageForAnalysis,
} from './characterImageAnalyzer.js';
