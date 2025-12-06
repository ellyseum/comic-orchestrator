/**
 * Vector Store Service exports
 */

// Qdrant Client
export {
  QdrantClient,
  getQdrantClient,
  resetQdrantClient,
  QdrantError,
  type QdrantConfig,
  type VectorPoint,
  type SearchResult,
  type CollectionInfo,
  type CharacterMemoryPayload,
  type UpsertCharacterMemoryPayload,
  type UpsertCharacterMemoryInput,
  type SearchCharacterMemoriesInput,
} from './qdrantClient.js';

// Embedding Pipeline
export {
  EmbeddingPipeline,
  getEmbeddingPipeline,
  resetEmbeddingPipeline,
  type CharacterMemoryInput,
  type EmbeddingResult,
  type BatchEmbeddingResult,
} from './embeddingPipeline.js';
