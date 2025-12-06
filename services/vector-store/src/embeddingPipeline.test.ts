/**
 * EmbeddingPipeline Unit Tests
 *
 * Tests the embedding pipeline with mocked Gemini client and Qdrant client.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EmbeddingPipeline, type CharacterMemoryInput } from './embeddingPipeline.js';

// Create mock implementations
const mockGeminiClient = {
  embedText: vi.fn(),
  embedBatch: vi.fn(),
  generateText: vi.fn(),
  generateJson: vi.fn(),
};

const mockQdrantClient = {
  ensureCollections: vi.fn(),
  upsertCharacterMemoryEmbedding: vi.fn(),
  upsertCharacterMemoryEmbeddings: vi.fn(),
  searchCharacterMemories: vi.fn(),
  deleteCharacterMemoryEmbedding: vi.fn(),
  deleteAllCharacterMemories: vi.fn(),
};

describe('EmbeddingPipeline', () => {
  let pipeline: EmbeddingPipeline;

  beforeEach(() => {
    vi.clearAllMocks();
    // Create pipeline with mocked dependencies
    pipeline = new EmbeddingPipeline(
      mockGeminiClient as any,
      mockQdrantClient as any
    );
  });

  describe('initialize', () => {
    it('should call ensureCollections on Qdrant client', async () => {
      mockQdrantClient.ensureCollections.mockResolvedValueOnce(undefined);

      await pipeline.initialize();

      expect(mockQdrantClient.ensureCollections).toHaveBeenCalledTimes(1);
    });
  });

  describe('embedAndStoreCharacterMemory', () => {
    it('should embed text and store in Qdrant', async () => {
      const mockEmbedding = new Array(3072).fill(0).map((_, i) => i * 0.001);
      mockGeminiClient.embedText.mockResolvedValueOnce(mockEmbedding);
      mockQdrantClient.upsertCharacterMemoryEmbedding.mockResolvedValueOnce(undefined);

      const memory: CharacterMemoryInput = {
        id: 'mem-123',
        characterId: 'char-456',
        summary: 'Character had a meaningful conversation',
        memoryType: 'EXPERIENCE',
        importance: 7,
        emotional: 'positive',
        issueId: 'issue-789',
      };

      await pipeline.embedAndStoreCharacterMemory(memory);

      // Verify embedText was called with correct parameters
      expect(mockGeminiClient.embedText).toHaveBeenCalledWith({
        input: memory.summary,
        taskType: 'RETRIEVAL_DOCUMENT',
      });

      // Verify upsertCharacterMemoryEmbedding was called
      expect(mockQdrantClient.upsertCharacterMemoryEmbedding).toHaveBeenCalledWith({
        memoryId: memory.id,
        characterId: memory.characterId,
        vector: mockEmbedding,
        payload: expect.objectContaining({
          memoryType: memory.memoryType,
          summary: memory.summary,
          importance: memory.importance,
          emotional: memory.emotional,
          issueId: memory.issueId,
        }),
      });
    });

    it('should handle optional fields gracefully', async () => {
      const mockEmbedding = [0.1, 0.2, 0.3];
      mockGeminiClient.embedText.mockResolvedValueOnce(mockEmbedding);
      mockQdrantClient.upsertCharacterMemoryEmbedding.mockResolvedValueOnce(undefined);

      const memory: CharacterMemoryInput = {
        id: 'mem-123',
        characterId: 'char-456',
        summary: 'A simple memory',
        memoryType: 'EXPERIENCE',
      };

      await pipeline.embedAndStoreCharacterMemory(memory);

      expect(mockQdrantClient.upsertCharacterMemoryEmbedding).toHaveBeenCalledWith({
        memoryId: memory.id,
        characterId: memory.characterId,
        vector: mockEmbedding,
        payload: expect.objectContaining({
          memoryType: 'EXPERIENCE',
          summary: 'A simple memory',
        }),
      });
    });
  });

  describe('embedAndStoreCharacterMemories (batch)', () => {
    it('should embed and store multiple memories', async () => {
      const mockEmbeddings = [
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
      ];
      mockGeminiClient.embedBatch.mockResolvedValueOnce(mockEmbeddings);
      mockQdrantClient.upsertCharacterMemoryEmbeddings.mockResolvedValueOnce(undefined);

      const memories: CharacterMemoryInput[] = [
        {
          id: 'mem-1',
          characterId: 'char-1',
          summary: 'First memory',
          memoryType: 'EXPERIENCE',
        },
        {
          id: 'mem-2',
          characterId: 'char-1',
          summary: 'Second memory',
          memoryType: 'RELATIONSHIP',
        },
      ];

      const result = await pipeline.embedAndStoreCharacterMemories(memories);

      expect(result.successful).toBe(2);
      expect(result.failed).toBe(0);
      expect(result.results).toHaveLength(2);
      expect(result.results[0]!.success).toBe(true);
      expect(result.results[1]!.success).toBe(true);

      expect(mockGeminiClient.embedBatch).toHaveBeenCalledWith({
        inputs: ['First memory', 'Second memory'],
        taskType: 'RETRIEVAL_DOCUMENT',
      });
    });

    it('should handle batch errors gracefully', async () => {
      mockGeminiClient.embedBatch.mockRejectedValueOnce(new Error('API error'));

      const memories: CharacterMemoryInput[] = [
        {
          id: 'mem-1',
          characterId: 'char-1',
          summary: 'First memory',
          memoryType: 'EXPERIENCE',
        },
      ];

      const result = await pipeline.embedAndStoreCharacterMemories(memories);

      expect(result.successful).toBe(0);
      expect(result.failed).toBe(1);
      expect(result.results[0]!.success).toBe(false);
      expect(result.results[0]!.error).toBe('API error');
    });
  });

  describe('searchSimilarMemories', () => {
    it('should embed query and search Qdrant', async () => {
      const mockQueryEmbedding = [0.1, 0.2, 0.3];
      const mockSearchResults = [
        {
          id: 'mem-1',
          score: 0.95,
          payload: {
            summary: 'Found memory 1',
            characterId: 'char-1',
            memoryType: 'EXPERIENCE',
          },
        },
        {
          id: 'mem-2',
          score: 0.85,
          payload: {
            summary: 'Found memory 2',
            characterId: 'char-1',
            memoryType: 'RELATIONSHIP',
          },
        },
      ];

      mockGeminiClient.embedText.mockResolvedValueOnce(mockQueryEmbedding);
      mockQdrantClient.searchCharacterMemories.mockResolvedValueOnce(mockSearchResults);

      const results = await pipeline.searchSimilarMemories('search query', {
        characterId: 'char-1',
        topK: 5,
      });

      expect(mockGeminiClient.embedText).toHaveBeenCalledWith({
        input: 'search query',
        taskType: 'RETRIEVAL_QUERY',
      });

      expect(mockQdrantClient.searchCharacterMemories).toHaveBeenCalledWith({
        characterId: 'char-1',
        queryVector: mockQueryEmbedding,
        topK: 5,
        minScore: undefined,
        memoryTypes: undefined,
      });

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        memoryId: 'mem-1',
        score: 0.95,
        summary: 'Found memory 1',
        characterId: 'char-1',
        memoryType: 'EXPERIENCE',
      });
    });

    it('should use default topK when not provided', async () => {
      mockGeminiClient.embedText.mockResolvedValueOnce([0.1]);
      mockQdrantClient.searchCharacterMemories.mockResolvedValueOnce([]);

      await pipeline.searchSimilarMemories('query');

      expect(mockQdrantClient.searchCharacterMemories).toHaveBeenCalledWith(
        expect.objectContaining({
          topK: 10, // default value
        })
      );
    });

    it('should filter by memory types when provided', async () => {
      mockGeminiClient.embedText.mockResolvedValueOnce([0.1]);
      mockQdrantClient.searchCharacterMemories.mockResolvedValueOnce([]);

      await pipeline.searchSimilarMemories('query', {
        memoryTypes: ['EXPERIENCE', 'TRAUMA'],
      });

      expect(mockQdrantClient.searchCharacterMemories).toHaveBeenCalledWith(
        expect.objectContaining({
          memoryTypes: ['EXPERIENCE', 'TRAUMA'],
        })
      );
    });
  });

  describe('deleteMemoryEmbedding', () => {
    it('should delete embedding from Qdrant', async () => {
      mockQdrantClient.deleteCharacterMemoryEmbedding.mockResolvedValueOnce(undefined);

      await pipeline.deleteMemoryEmbedding('mem-123');

      expect(mockQdrantClient.deleteCharacterMemoryEmbedding).toHaveBeenCalledWith('mem-123');
    });
  });

  describe('deleteAllCharacterEmbeddings', () => {
    it('should delete all embeddings for a character', async () => {
      mockQdrantClient.deleteAllCharacterMemories.mockResolvedValueOnce(undefined);

      await pipeline.deleteAllCharacterEmbeddings('char-123');

      expect(mockQdrantClient.deleteAllCharacterMemories).toHaveBeenCalledWith('char-123');
    });
  });
});
