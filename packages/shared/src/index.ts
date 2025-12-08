/**
 * Shared package exports
 */

// Configuration
export {
  loadConfig,
  loadGeminiConfig,
  loadDatabaseConfig,
  loadVectorStoreConfig,
  loadServiceConfig,
  loadImageStorageConfig,
  getConfig,
  resetConfig,
  type AppConfig,
  type GeminiConfig,
  type DatabaseConfig,
  type VectorStoreConfig,
  type ServiceConfig,
  type ImageStorageConfig,
} from './config.js';

// LLM Client
export {
  GeminiClient,
  getGeminiClient,
  resetGeminiClient,
  GeminiError,
  GeminiRateLimitError,
  GeminiTimeoutError,
  GeminiJsonParseError,
  type Message,
  type MessageRole,
  type GenerateTextOptions,
  type GenerateJsonOptions,
  type EmbedTextOptions,
  type EmbedBatchOptions,
  type EmbeddingTaskType,
  type JsonSchema,
  type GenerateImageOptions,
  type GeneratedImage,
  type GenerateImageResult,
} from './llm/index.js';

// Storage
export {
  ImageStorageService,
  getImageStorageService,
  resetImageStorageService,
  type StoredImage,
  type StoreImageOptions,
} from './storage/index.js';

// Brain Agent Types
export * from './types/brain.js';

// Character Visual Types
export * from './types/characterVisuals.js';
