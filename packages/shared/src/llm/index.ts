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
  type GenerateJsonWithImageOptions,
  type ImageInput,
  type EmbedTextOptions,
  type EmbedBatchOptions,
  type EmbeddingTaskType,
  type JsonSchema,
  type GenerateImageOptions,
  type GeneratedImage,
  type GenerateImageResult,
} from './geminiClient.js';
