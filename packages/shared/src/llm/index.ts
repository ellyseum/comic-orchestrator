/**
 * LLM module exports
 */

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
} from './geminiClient.js';
