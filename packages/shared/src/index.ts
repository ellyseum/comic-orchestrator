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
  getConfig,
  resetConfig,
  type AppConfig,
  type GeminiConfig,
  type DatabaseConfig,
  type VectorStoreConfig,
  type ServiceConfig,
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
} from './llm/index.js';

// Brain Agent Types
export * from './types/brain.js';
