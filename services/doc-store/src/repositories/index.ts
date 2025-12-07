/**
 * Repository exports
 */

// Character
export * as characterRepository from './characterRepository.js';
export {
  createCharacter,
  getCharacterById,
  getCharacterByName,
  getActiveCharacters,
  getCharactersByIds,
  updateCharacter,
  deleteCharacter,
} from './characterRepository.js';
export type {
  CreateCharacterInput,
  UpdateCharacterInput,
  CharacterAppearance,
  CharacterPersonality,
  CharacterWithMemories,
} from './characterRepository.js';

// Character Memory
export * as characterMemoryRepository from './characterMemoryRepository.js';
export {
  createMemory,
  getMemoryById,
  getMemoriesForCharacter,
  getMemoriesWithFilters,
  getImportantMemories,
  getRecentMemories,
  updateMemory,
  setMemoryVectorId,
  deleteMemory,
  getMemoriesFromIssue,
  getMemoryIdsByVectorIds,
} from './characterMemoryRepository.js';
export type {
  CreateMemoryInput,
  UpdateMemoryInput,
  MemorySearchFilters,
  MemoryWithCharacter,
} from './characterMemoryRepository.js';

// Issue
export * as issueRepository from './issueRepository.js';
export {
  createIssue,
  getIssueById,
  getIssueWithDetails,
  getAllIssues,
  getIssuesByStatus,
  updateIssue,
  deleteIssue,
} from './issueRepository.js';
export type {
  CreateIssueInput,
  UpdateIssueInput,
  IssueWithPages,
  IssueWithDetails,
} from './issueRepository.js';

// Page
export * as pageRepository from './pageRepository.js';
export {
  createPage,
  getPageById,
  getPagesForIssue,
  updatePage,
  deletePage,
} from './pageRepository.js';
export type {
  CreatePageInput,
  UpdatePageInput,
  PageWithPanels,
} from './pageRepository.js';

// Panel
export * as panelRepository from './panelRepository.js';
export {
  createPanel,
  getPanelById,
  getPanelWithDetails,
  getPanelsForPage,
  updatePanel,
  deletePanel,
  updatePanelImage,
  markPanelImageGenerating,
  markPanelImageFailed,
  getPanelsAwaitingImage,
  getPanelsWithImages,
  getFailedImagePanels,
} from './panelRepository.js';
export type {
  CreatePanelInput,
  UpdatePanelInput,
  PanelWithDetails,
  UpdatePanelImageInput,
} from './panelRepository.js';
