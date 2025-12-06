/**
 * Embedding Pipeline
 * 
 * Handles the process of embedding text and storing vectors in Qdrant.
 * Uses the GeminiClient for text embeddings.
 */

import { getGeminiClient, type GeminiClient } from '@comic-orchestrator/shared';
import { getQdrantClient, type QdrantClient, type UpsertCharacterMemoryPayload } from './qdrantClient.js';

// ============================================================================
// Types
// ============================================================================

export interface CharacterMemoryInput {
  id: string;
  characterId: string;
  summary: string;
  memoryType: string;
  issueId?: string;
  importance?: number;
  emotional?: string;
}

export interface EmbeddingResult {
  memoryId: string;
  success: boolean;
  error?: string;
}

export interface BatchEmbeddingResult {
  successful: number;
  failed: number;
  results: EmbeddingResult[];
}

// ============================================================================
// Pipeline Class
// ============================================================================

export class EmbeddingPipeline {
  private readonly geminiClient: GeminiClient;
  private readonly qdrantClient: QdrantClient;

  constructor(geminiClient?: GeminiClient, qdrantClient?: QdrantClient) {
    this.geminiClient = geminiClient ?? getGeminiClient();
    this.qdrantClient = qdrantClient ?? getQdrantClient();
  }

  /**
   * Initialize the pipeline (ensure collections exist)
   */
  async initialize(): Promise<void> {
    await this.qdrantClient.ensureCollections();
  }

  /**
   * Embed and store a single character memory
   */
  async embedAndStoreCharacterMemory(memory: CharacterMemoryInput): Promise<void> {
    // Generate embedding from the summary
    const embedding = await this.geminiClient.embedText({
      input: memory.summary,
      taskType: 'RETRIEVAL_DOCUMENT',
    });

    // Build payload
    const payload: UpsertCharacterMemoryPayload = {
      memoryType: memory.memoryType,
      summary: memory.summary,
      createdAt: new Date().toISOString(),
      ...(memory.issueId && { issueId: memory.issueId }),
      ...(memory.importance !== undefined && { importance: memory.importance }),
      ...(memory.emotional && { emotional: memory.emotional }),
    };

    // Store in Qdrant
    await this.qdrantClient.upsertCharacterMemoryEmbedding({
      memoryId: memory.id,
      characterId: memory.characterId,
      vector: embedding,
      payload,
    });
  }

  /**
   * Embed and store multiple character memories
   */
  async embedAndStoreCharacterMemories(
    memories: CharacterMemoryInput[]
  ): Promise<BatchEmbeddingResult> {
    const results: EmbeddingResult[] = [];
    let successful = 0;
    let failed = 0;

    // Process in batches to avoid rate limits
    const batchSize = 10;
    for (let i = 0; i < memories.length; i += batchSize) {
      const batch = memories.slice(i, i + batchSize);
      
      // Get embeddings for the batch
      const summaries = batch.map((m) => m.summary);
      
      try {
        const embeddings = await this.geminiClient.embedBatch({
          inputs: summaries,
          taskType: 'RETRIEVAL_DOCUMENT',
        });

        // Prepare points for upsert
        const inputs = batch.map((memory, idx) => ({
          memoryId: memory.id,
          characterId: memory.characterId,
          vector: embeddings[idx]!,
          payload: {
            memoryType: memory.memoryType,
            summary: memory.summary,
            createdAt: new Date().toISOString(),
            ...(memory.issueId && { issueId: memory.issueId }),
            ...(memory.importance !== undefined && { importance: memory.importance }),
            ...(memory.emotional && { emotional: memory.emotional }),
          },
        }));

        // Upsert to Qdrant
        await this.qdrantClient.upsertCharacterMemoryEmbeddings(inputs);

        // Record successes
        for (const memory of batch) {
          results.push({ memoryId: memory.id, success: true });
          successful++;
        }
      } catch (error) {
        // Record failures for the batch
        for (const memory of batch) {
          results.push({
            memoryId: memory.id,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          failed++;
        }
      }
    }

    return { successful, failed, results };
  }

  /**
   * Search for similar memories using a text query
   */
  async searchSimilarMemories(
    query: string,
    options: {
      characterId?: string;
      topK?: number;
      minScore?: number;
      memoryTypes?: string[];
    } = {}
  ): Promise<Array<{
    memoryId: string;
    score: number;
    summary: string;
    characterId: string;
    memoryType: string;
  }>> {
    // Embed the query
    const queryEmbedding = await this.geminiClient.embedText({
      input: query,
      taskType: 'RETRIEVAL_QUERY',
    });

    // Search in Qdrant
    const results = await this.qdrantClient.searchCharacterMemories({
      characterId: options.characterId,
      queryVector: queryEmbedding,
      topK: options.topK ?? 10,
      minScore: options.minScore,
      memoryTypes: options.memoryTypes,
    });

    // Transform results
    return results.map((result) => ({
      memoryId: result.id,
      score: result.score,
      summary: result.payload['summary'] as string,
      characterId: result.payload['characterId'] as string,
      memoryType: result.payload['memoryType'] as string,
    }));
  }

  /**
   * Delete a memory embedding
   */
  async deleteMemoryEmbedding(memoryId: string): Promise<void> {
    await this.qdrantClient.deleteCharacterMemoryEmbedding(memoryId);
  }

  /**
   * Delete all embeddings for a character
   */
  async deleteAllCharacterEmbeddings(characterId: string): Promise<void> {
    await this.qdrantClient.deleteAllCharacterMemories(characterId);
  }
}

// ============================================================================
// Singleton
// ============================================================================

let _pipeline: EmbeddingPipeline | null = null;

/**
 * Get or create singleton EmbeddingPipeline instance
 */
export function getEmbeddingPipeline(): EmbeddingPipeline {
  if (!_pipeline) {
    _pipeline = new EmbeddingPipeline();
  }
  return _pipeline;
}

/**
 * Reset the singleton pipeline (useful for testing)
 */
export function resetEmbeddingPipeline(): void {
  _pipeline = null;
}

export default EmbeddingPipeline;
