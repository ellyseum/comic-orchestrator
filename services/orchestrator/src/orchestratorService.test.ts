/**
 * OrchestratorService Integration Tests
 *
 * Tests the full comic generation pipeline with mocked LLM agents,
 * doc-store repositories, and vector-store embedding pipeline.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ============================================================================
// Mock Setup - Must be before imports
// ============================================================================

// Mock LLM agents
vi.mock('@comic-orchestrator/llm-agents', () => ({
  runStoryOrchestrator: vi.fn(),
  runLayoutEngine: vi.fn(),
  runSceneManager: vi.fn(),
  runCharacterContextBuilder: vi.fn(),
  runCharacterActor: vi.fn(),
  runLetteringEngine: vi.fn(),
  runPanelArtPromptGenerator: vi.fn(),
  runCharacterMemoryWriter: vi.fn(),
}));

// Mock doc-store
vi.mock('@comic-orchestrator/doc-store', () => ({
  prisma: {
    issue: {
      findFirst: vi.fn(),
    },
    dialogueLine: {
      create: vi.fn(),
    },
    letteringInstruction: {
      create: vi.fn(),
    },
  },
  connectDatabase: vi.fn(),
  disconnectDatabase: vi.fn(),
  createIssue: vi.fn(),
  updateIssue: vi.fn(),
  createPage: vi.fn(),
  createPanel: vi.fn(),
  getCharacterById: vi.fn(),
  createMemory: vi.fn(),
  setMemoryVectorId: vi.fn(),
}));

// Mock vector-store with persistent implementation
vi.mock('@comic-orchestrator/vector-store', () => {
  const mockQdrantClient = {
    ensureCollections: vi.fn().mockResolvedValue(undefined),
  };
  const mockEmbeddingPipeline = {
    searchSimilarMemories: vi.fn().mockResolvedValue([]),
    embedAndStoreCharacterMemory: vi.fn().mockResolvedValue(undefined),
  };
  return {
    QdrantClient: vi.fn(() => mockQdrantClient),
    EmbeddingPipeline: vi.fn(() => mockEmbeddingPipeline),
    __mockQdrantClient: mockQdrantClient,
    __mockEmbeddingPipeline: mockEmbeddingPipeline,
  };
});

// Mock uuid
vi.mock('uuid', () => ({
  v4: vi.fn(() => 'mock-uuid-' + Math.random().toString(36).substring(7)),
}));

// ============================================================================
// Imports (after mocks)
// ============================================================================

import { OrchestratorService } from './orchestratorService.js';
import {
  runStoryOrchestrator,
  runLayoutEngine,
  runSceneManager,
  runCharacterContextBuilder,
  runCharacterActor,
  runLetteringEngine,
  runPanelArtPromptGenerator,
  runCharacterMemoryWriter,
} from '@comic-orchestrator/llm-agents';
import {
  prisma,
  connectDatabase,
  disconnectDatabase,
  createIssue,
  updateIssue,
  createPage,
  createPanel,
  getCharacterById,
  createMemory,
  setMemoryVectorId,
} from '@comic-orchestrator/doc-store';

// ============================================================================
// Test Fixtures
// ============================================================================

const mockCharacter = {
  id: 'char-1',
  name: 'Test Hero',
  aliases: ['The Tester'],
  backstory: 'A hero who tests things.',
  appearance: { description: 'Tall with blue cape' },
  personality: { traits: 'Brave and methodical' },
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockStoryPlan = {
  meta: {
    issue_title: 'The Test Adventure',
    target_page_count: 2,
    estimated_panel_count: 4,
    act_summaries: ['Act 1: Setup'],
  },
  acts: [
    {
      act_number: 1,
      label: 'Act 1',
      summary: 'The hero begins their journey',
      pages: [
        {
          page_number: 1,
          purpose: 'Introduction to the hero',
          impact_level: 'medium' as const,
          beats: [
            {
              beat_id: 'beat-1',
              description: 'Hero appears',
              focus_characters: ['char-1'],
              emotional_note: 'determined',
            },
          ],
        },
      ],
    },
  ],
};

const mockLayoutPlan = {
  pages: [
    {
      page_number: 1,
      layout_type: 'standard',
      panels: [
        {
          panel_id: 'panel-1-1',
          type: 'standard',
          bbox: { x: 0, y: 0, w: 1, h: 0.5 },
          z_index: 0,
          skew: null,
        },
        {
          panel_id: 'panel-1-2',
          type: 'standard',
          bbox: { x: 0, y: 0.5, w: 1, h: 0.5 },
          z_index: 1,
          skew: null,
        },
      ],
    },
  ],
};

const mockScenePlan = {
  panels: [
    {
      panel_id: 'panel-1-1',
      summary: 'Hero stands dramatically',
      location: 'City rooftop',
      camera: 'low angle',
      tone: 'heroic',
      characters: [
        {
          character_id: 'char-1',
          action: 'standing heroically',
          emotional_state: 'determined',
        },
      ],
    },
  ],
};

const mockContextPlan = {
  character_context: [
    {
      character_id: 'char-1',
      relevant_memories: [],
      current_emotional_state: 'determined',
      relationship_notes: [],
    },
  ],
};

const mockDialoguePlan = {
  dialogue_blocks: [
    {
      character_id: 'char-1',
      lines: ['This city needs a hero.'],
      inner_thought: 'I hope I am ready.',
      delivery_notes: 'confident',
    },
  ],
  panel_sfx: [],
  narrator_caption: null,
};

const mockLetteringPlan = {
  bubbles: [
    {
      bubble_type: 'speech',
      character_id: 'char-1',
      text: 'This city needs a hero.',
      position_hint: 'top-right',
      style_id: 'default',
    },
  ],
  sfx: [],
  captions: [],
};

const mockArtPromptPlan = {
  positive_prompt: 'heroic figure on rooftop, dramatic lighting',
  negative_prompt: 'blurry, low quality',
  composition_notes: 'Low angle shot emphasizing power',
  style_tags: ['dynamic', 'heroic'],
  tone_tags: ['determined', 'epic'],
};

const mockMemoryPlan = {
  character_memories: [
    {
      character_id: 'char-1',
      memories: [
        {
          summary: 'Declared intention to protect the city',
          emotional_impact: 'high',
          relationship_changes: [],
          growth_notes: 'Growing sense of responsibility',
        },
      ],
    },
  ],
};

// ============================================================================
// Tests
// ============================================================================

describe('OrchestratorService', () => {
  let service: OrchestratorService;

  beforeEach(() => {
    // Clear mock call history but preserve implementations
    vi.clearAllMocks();
    
    // Create fresh service for each test
    service = new OrchestratorService();

    // Set up default mock implementations
    (connectDatabase as any).mockResolvedValue(undefined);
    (disconnectDatabase as any).mockResolvedValue(undefined);

    (getCharacterById as any).mockResolvedValue(mockCharacter);

    (createIssue as any).mockResolvedValue({
      id: 'issue-1',
      issueNumber: 1,
      title: 'Generating...',
    });

    (updateIssue as any).mockResolvedValue({ id: 'issue-1' });

    (createPage as any).mockResolvedValue({
      id: 'page-1',
      pageNumber: 1,
    });

    (createPanel as any).mockResolvedValue({
      id: 'panel-1',
      panelNumber: 1,
    });

    (createMemory as any).mockResolvedValue({
      id: 'memory-1',
    });

    (setMemoryVectorId as any).mockResolvedValue(undefined);

    (prisma.issue.findFirst as any).mockResolvedValue(null);
    (prisma.dialogueLine.create as any).mockResolvedValue({ id: 'dialogue-1' });
    (prisma.letteringInstruction.create as any).mockResolvedValue({ id: 'lettering-1' });

    // Set up LLM agent mocks
    (runStoryOrchestrator as any).mockResolvedValue(mockStoryPlan);
    (runLayoutEngine as any).mockResolvedValue(mockLayoutPlan);
    (runSceneManager as any).mockResolvedValue(mockScenePlan);
    (runCharacterContextBuilder as any).mockResolvedValue(mockContextPlan);
    (runCharacterActor as any).mockResolvedValue(mockDialoguePlan);
    (runLetteringEngine as any).mockResolvedValue(mockLetteringPlan);
    (runPanelArtPromptGenerator as any).mockResolvedValue(mockArtPromptPlan);
    (runCharacterMemoryWriter as any).mockResolvedValue(mockMemoryPlan);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('initialize', () => {
    it('should connect to database and ensure vector collections', async () => {
      await service.initialize();

      expect(connectDatabase).toHaveBeenCalledTimes(1);
    });

    it('should not reinitialize if already initialized', async () => {
      await service.initialize();
      await service.initialize();

      expect(connectDatabase).toHaveBeenCalledTimes(1);
    });
  });

  describe('shutdown', () => {
    it('should disconnect from database', async () => {
      await service.initialize();
      await service.shutdown();

      expect(disconnectDatabase).toHaveBeenCalledTimes(1);
    });
  });

  describe('generateIssueFromPremise', () => {
    beforeEach(async () => {
      await service.initialize();
    });

    it('should create an Issue record', async () => {
      const result = await service.generateIssueFromPremise({
        premise: 'A hero saves the city',
        characterIds: ['char-1'],
      });

      expect(createIssue).toHaveBeenCalledWith(
        expect.objectContaining({
          premise: 'A hero saves the city',
        })
      );
      expect(result.issueId).toBe('issue-1');
    });

    it('should load character profiles', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(getCharacterById).toHaveBeenCalledWith('char-1');
    });

    it('should generate story plan via LLM agent', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(runStoryOrchestrator).toHaveBeenCalledWith(
        expect.objectContaining({
          premise: 'Test premise',
          characters: expect.arrayContaining([
            expect.objectContaining({ id: 'char-1' }),
          ]),
        })
      );
    });

    it('should generate layout plan', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(runLayoutEngine).toHaveBeenCalled();
    });

    it('should create Page records for each page', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(createPage).toHaveBeenCalledWith(
        expect.objectContaining({
          issueId: 'issue-1',
          pageNumber: 1,
        })
      );
    });

    it('should create Panel records for each panel', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(createPanel).toHaveBeenCalled();
    });

    it('should generate dialogue via character actor', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(runCharacterActor).toHaveBeenCalled();
    });

    it('should generate lettering instructions', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(runLetteringEngine).toHaveBeenCalled();
    });

    it('should generate art prompts', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(runPanelArtPromptGenerator).toHaveBeenCalled();
    });

    it('should generate and store character memories', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(runCharacterMemoryWriter).toHaveBeenCalled();
      expect(createMemory).toHaveBeenCalled();
    });

    it('should update issue to COMPLETE status', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      // Check that updateIssue was called with COMPLETE status
      expect(updateIssue).toHaveBeenCalledWith(
        'issue-1',
        expect.objectContaining({ status: 'COMPLETE' })
      );
    });

    it('should return issue details on success', async () => {
      const result = await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(result).toEqual({
        issueId: 'issue-1',
        title: 'The Test Adventure',
        pageCount: 2,
      });
    });

    it('should use default constraints when not provided', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
      });

      expect(runStoryOrchestrator).toHaveBeenCalledWith(
        expect.objectContaining({
          constraints: expect.objectContaining({
            page_count: 22, // default
            tone: 'dramatic', // default
            act_structure: 3, // default
          }),
        })
      );
    });

    it('should use provided constraints', async () => {
      await service.generateIssueFromPremise({
        premise: 'Test premise',
        characterIds: ['char-1'],
        constraints: {
          page_count: 10,
          tone: 'comedic',
        },
      });

      expect(runStoryOrchestrator).toHaveBeenCalledWith(
        expect.objectContaining({
          constraints: expect.objectContaining({
            page_count: 10,
            tone: 'comedic',
          }),
        })
      );
    });

    it('should handle errors and not mark issue as complete', async () => {
      (runStoryOrchestrator as any).mockRejectedValue(new Error('LLM error'));

      await expect(
        service.generateIssueFromPremise({
          premise: 'Test premise',
          characterIds: ['char-1'],
        })
      ).rejects.toThrow('LLM error');

      // Should not update to COMPLETE
      expect(updateIssue).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ status: 'COMPLETE' })
      );
    });
  });
});
