/**
 * Qdrant Client
 * 
 * Client for interacting with Qdrant vector database.
 * Handles collection management and vector operations.
 */

import { loadVectorStoreConfig } from '@comic-orchestrator/shared';

// ============================================================================
// Types
// ============================================================================

export interface QdrantConfig {
  url: string;
  collectionName: string;
  apiKey?: string;
}

export interface VectorPoint {
  id: string;
  vector: number[];
  payload: Record<string, unknown>;
}

export interface SearchResult {
  id: string;
  score: number;
  payload: Record<string, unknown>;
}

export interface CollectionInfo {
  name: string;
  vectorSize: number;
  pointCount: number;
}

export interface CharacterMemoryPayload {
  characterId: string;
  memoryType: string;
  issueId?: string;
  importance?: number;
  emotional?: string;
  summary?: string;
  createdAt: string;
  [key: string]: unknown;
}

export interface UpsertCharacterMemoryPayload {
  memoryType: string;
  createdAt: string;
  issueId?: string;
  importance?: number;
  emotional?: string;
  summary?: string;
}

export interface UpsertCharacterMemoryInput {
  memoryId: string;
  characterId: string;
  vector: number[];
  payload: UpsertCharacterMemoryPayload;
}

export interface SearchCharacterMemoriesInput {
  characterId?: string;
  queryVector: number[];
  topK?: number;
  minScore?: number;
  memoryTypes?: string[];
}

// ============================================================================
// Qdrant API Types
// ============================================================================

interface QdrantErrorResponse {
  status: {
    error: string;
  };
  time: number;
}

interface QdrantCollectionResponse {
  result: {
    status: string;
    vectors_count: number;
    points_count: number;
    config: {
      params: {
        vectors: {
          size: number;
          distance: string;
        };
      };
    };
  };
  status: string;
  time: number;
}

interface QdrantSearchResponse {
  result: Array<{
    id: string | number;
    score: number;
    payload: Record<string, unknown>;
  }>;
  status: string;
  time: number;
}

interface QdrantScrollResponse {
  result: {
    points: Array<{
      id: string | number;
      payload: Record<string, unknown>;
      vector?: number[];
    }>;
    next_page_offset?: string | number | null;
  };
  status: string;
  time: number;
}

// ============================================================================
// Constants
// ============================================================================

const CHARACTER_MEMORIES_COLLECTION = 'character_memories';
const VECTOR_SIZE = 3072; // Gemini gemini-embedding-001 dimension

// ============================================================================
// Qdrant Client Class
// ============================================================================

export class QdrantClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly timeout: number;

  constructor(config?: Partial<QdrantConfig>) {
    const defaultConfig = loadVectorStoreConfig();
    this.baseUrl = config?.url ?? defaultConfig.url;
    this.apiKey = config?.apiKey ?? process.env['QDRANT_API_KEY'];
    this.timeout = 30000;
  }

  // --------------------------------------------------------------------------
  // Collection Management
  // --------------------------------------------------------------------------

  /**
   * Ensure all required collections exist
   */
  async ensureCollections(): Promise<void> {
    await this.ensureCollection(CHARACTER_MEMORIES_COLLECTION, VECTOR_SIZE);
    console.log(`✅ Ensured collection: ${CHARACTER_MEMORIES_COLLECTION}`);
  }

  /**
   * Ensure a specific collection exists
   */
  async ensureCollection(name: string, vectorSize: number): Promise<void> {
    const exists = await this.collectionExists(name);
    if (!exists) {
      await this.createCollection(name, vectorSize);
    }
  }

  /**
   * Check if a collection exists
   */
  async collectionExists(name: string): Promise<boolean> {
    try {
      await this.request<QdrantCollectionResponse>(`/collections/${name}`, 'GET');
      return true;
    } catch (error) {
      if (error instanceof QdrantError && error.status === 404) {
        return false;
      }
      throw error;
    }
  }

  /**
   * Create a new collection
   */
  async createCollection(name: string, vectorSize: number): Promise<void> {
    await this.request(`/collections/${name}`, 'PUT', {
      vectors: {
        size: vectorSize,
        distance: 'Cosine',
      },
      optimizers_config: {
        default_segment_number: 2,
      },
      replication_factor: 1,
    });
    console.log(`📦 Created collection: ${name} (dim=${vectorSize})`);
  }

  /**
   * Delete a collection
   */
  async deleteCollection(name: string): Promise<void> {
    await this.request(`/collections/${name}`, 'DELETE');
    console.log(`🗑️ Deleted collection: ${name}`);
  }

  /**
   * Get collection info
   */
  async getCollectionInfo(name: string): Promise<CollectionInfo> {
    const response = await this.request<QdrantCollectionResponse>(
      `/collections/${name}`,
      'GET'
    );
    return {
      name,
      vectorSize: response.result.config.params.vectors.size,
      pointCount: response.result.points_count,
    };
  }

  // --------------------------------------------------------------------------
  // Character Memory Operations
  // --------------------------------------------------------------------------

  /**
   * Upsert a character memory embedding
   */
  async upsertCharacterMemoryEmbedding(input: UpsertCharacterMemoryInput): Promise<void> {
    const payload: CharacterMemoryPayload = {
      characterId: input.characterId,
      memoryType: input.payload.memoryType,
      createdAt: input.payload.createdAt,
      issueId: input.payload.issueId,
      importance: input.payload.importance,
      emotional: input.payload.emotional,
      summary: input.payload.summary,
    };

    await this.upsertPoints(CHARACTER_MEMORIES_COLLECTION, [
      {
        id: input.memoryId,
        vector: input.vector,
        payload,
      },
    ]);
  }

  /**
   * Upsert multiple character memory embeddings
   */
  async upsertCharacterMemoryEmbeddings(
    inputs: UpsertCharacterMemoryInput[]
  ): Promise<void> {
    const points = inputs.map((input) => ({
      id: input.memoryId,
      vector: input.vector,
      payload: {
        characterId: input.characterId,
        ...input.payload,
      } as CharacterMemoryPayload,
    }));

    await this.upsertPoints(CHARACTER_MEMORIES_COLLECTION, points);
  }

  /**
   * Search for similar character memories
   */
  async searchCharacterMemories(
    input: SearchCharacterMemoriesInput
  ): Promise<SearchResult[]> {
    const filter = this.buildCharacterMemoryFilter(input);
    
    return this.searchPoints(
      CHARACTER_MEMORIES_COLLECTION,
      input.queryVector,
      input.topK ?? 10,
      filter,
      input.minScore
    );
  }

  /**
   * Get all memories for a character
   */
  async getCharacterMemories(
    characterId: string,
    limit = 100
  ): Promise<SearchResult[]> {
    const response = await this.request<QdrantScrollResponse>(
      `/collections/${CHARACTER_MEMORIES_COLLECTION}/points/scroll`,
      'POST',
      {
        filter: {
          must: [
            { key: 'characterId', match: { value: characterId } },
          ],
        },
        limit,
        with_payload: true,
        with_vector: false,
      }
    );

    return response.result.points.map((point) => ({
      id: String(point.id),
      score: 1.0, // No score for scroll
      payload: point.payload,
    }));
  }

  /**
   * Delete a character memory embedding
   */
  async deleteCharacterMemoryEmbedding(memoryId: string): Promise<void> {
    await this.deletePoints(CHARACTER_MEMORIES_COLLECTION, [memoryId]);
  }

  /**
   * Delete all memories for a character
   */
  async deleteAllCharacterMemories(characterId: string): Promise<void> {
    await this.request(
      `/collections/${CHARACTER_MEMORIES_COLLECTION}/points/delete`,
      'POST',
      {
        filter: {
          must: [
            { key: 'characterId', match: { value: characterId } },
          ],
        },
      }
    );
  }

  // --------------------------------------------------------------------------
  // Generic Vector Operations
  // --------------------------------------------------------------------------

  /**
   * Upsert points to a collection
   */
  async upsertPoints(collection: string, points: VectorPoint[]): Promise<void> {
    const qdrantPoints = points.map((p) => ({
      id: p.id,
      vector: p.vector,
      payload: p.payload,
    }));

    await this.request(`/collections/${collection}/points`, 'PUT', {
      points: qdrantPoints,
    });
  }

  /**
   * Search for similar vectors
   */
  async searchPoints(
    collection: string,
    vector: number[],
    limit: number,
    filter?: Record<string, unknown>,
    minScore?: number
  ): Promise<SearchResult[]> {
    const response = await this.request<QdrantSearchResponse>(
      `/collections/${collection}/points/search`,
      'POST',
      {
        vector,
        limit,
        with_payload: true,
        ...(filter && { filter }),
        ...(minScore !== undefined && { score_threshold: minScore }),
      }
    );

    return response.result.map((point) => ({
      id: String(point.id),
      score: point.score,
      payload: point.payload,
    }));
  }

  /**
   * Delete points by IDs
   */
  async deletePoints(collection: string, ids: string[]): Promise<void> {
    await this.request(`/collections/${collection}/points/delete`, 'POST', {
      points: ids,
    });
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private buildCharacterMemoryFilter(
    input: SearchCharacterMemoriesInput
  ): Record<string, unknown> | undefined {
    const must: Array<Record<string, unknown>> = [];

    if (input.characterId) {
      must.push({ key: 'characterId', match: { value: input.characterId } });
    }

    if (input.memoryTypes && input.memoryTypes.length > 0) {
      must.push({
        key: 'memoryType',
        match: { any: input.memoryTypes },
      });
    }

    return must.length > 0 ? { must } : undefined;
  }

  private async request<T>(
    path: string,
    method: string,
    body?: unknown
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (this.apiKey) {
        headers['api-key'] = this.apiKey;
      }

      const response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null) as QdrantErrorResponse | null;
        throw new QdrantError(
          errorBody?.status?.error ?? `HTTP ${response.status}: ${response.statusText}`,
          response.status
        );
      }

      return await response.json() as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof QdrantError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new QdrantError(`Request timed out after ${this.timeout}ms`, 408);
      }

      throw new QdrantError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        0
      );
    }
  }
}

// ============================================================================
// Errors
// ============================================================================

export class QdrantError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'QdrantError';
  }
}

// ============================================================================
// Singleton
// ============================================================================

let _client: QdrantClient | null = null;

/**
 * Get or create singleton QdrantClient instance
 */
export function getQdrantClient(config?: Partial<QdrantConfig>): QdrantClient {
  if (!_client || config) {
    _client = new QdrantClient(config);
  }
  return _client;
}

/**
 * Reset the singleton client (useful for testing)
 */
export function resetQdrantClient(): void {
  _client = null;
}

export default QdrantClient;
