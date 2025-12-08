/**
 * Gemini API Client
 * 
 * A lightweight, reusable client for Google's Gemini APIs supporting:
 * - Text generation (chat/completion)
 * - JSON structured output
 * - Text embeddings
 */

import { loadGeminiConfig, type GeminiConfig } from '../config.js';

// ============================================================================
// Types
// ============================================================================

export type MessageRole = 'user' | 'model';

export interface Message {
  role: MessageRole;
  content: string;
}

export interface GenerateTextOptions {
  /** System instruction for the model */
  systemPrompt?: string;
  /** Conversation messages */
  messages: Message[];
  /** Model to use (overrides default) */
  model?: string;
  /** Temperature for generation (0-2) */
  temperature?: number;
  /** Maximum tokens to generate */
  maxOutputTokens?: number;
  /** Stop sequences */
  stopSequences?: string[];
}

export interface GenerateJsonOptions<_T = unknown> extends GenerateTextOptions {
  /** JSON schema describing the expected output structure (optional - can rely on system prompt) */
  jsonSchema?: JsonSchema;
}

export interface EmbedTextOptions {
  /** Text to embed */
  input: string;
  /** Model to use (overrides default) */
  model?: string;
  /** Task type for the embedding */
  taskType?: EmbeddingTaskType;
}

export interface EmbedBatchOptions {
  /** Texts to embed */
  inputs: string[];
  /** Model to use (overrides default) */
  model?: string;
  /** Task type for the embedding */
  taskType?: EmbeddingTaskType;
}

export type EmbeddingTaskType = 
  | 'RETRIEVAL_QUERY'
  | 'RETRIEVAL_DOCUMENT'
  | 'SEMANTIC_SIMILARITY'
  | 'CLASSIFICATION'
  | 'CLUSTERING';

// ============================================================================
// Image Generation Types
// ============================================================================

export interface GenerateImageOptions {
  /** The prompt describing the image to generate */
  prompt: string;
  /** Negative prompt - elements to avoid */
  negativePrompt?: string;
  /** Number of images to generate (1-4) */
  numberOfImages?: number;
  /** Aspect ratio: "1:1", "3:4", "4:3", "9:16", "16:9" */
  aspectRatio?: '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
  /** Model to use */
  model?: string;
  /** Safety filter level */
  safetyFilterLevel?: 'BLOCK_LOW_AND_ABOVE' | 'BLOCK_MEDIUM_AND_ABOVE' | 'BLOCK_ONLY_HIGH';
  /** Person generation setting */
  personGeneration?: 'DONT_ALLOW' | 'ALLOW_ADULT';
}

export interface GeneratedImage {
  /** Base64-encoded image data */
  imageData: string;
  /** MIME type (image/png or image/jpeg) */
  mimeType: string;
}

export interface GenerateImageResult {
  images: GeneratedImage[];
}

// ============================================================================
// Vision Types (Image Analysis)
// ============================================================================

export interface ImageInput {
  /** Base64-encoded image data */
  data: string;
  /** MIME type (image/png, image/jpeg, image/webp) */
  mimeType: string;
}

export interface GenerateJsonWithImageOptions extends GenerateTextOptions {
  /** Image to analyze */
  image: ImageInput;
  /** JSON schema describing the expected output structure */
  jsonSchema?: JsonSchema;
}

export interface JsonSchema {
  type: string;
  properties?: Record<string, JsonSchema>;
  items?: JsonSchema;
  required?: string[];
  description?: string;
  enum?: string[];
  [key: string]: unknown;
}

// ============================================================================
// Gemini API Request/Response Types
// ============================================================================

interface GeminiContent {
  role: string;
  parts: Array<{ text: string }>;
}

interface GeminiGenerateRequest {
  contents: GeminiContent[];
  systemInstruction?: {
    parts: Array<{ text: string }>;
  };
  generationConfig?: {
    temperature?: number;
    maxOutputTokens?: number;
    stopSequences?: string[];
    responseMimeType?: string;
    responseSchema?: JsonSchema;
  };
}

interface GeminiGenerateResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text: string }>;
      role: string;
    };
    finishReason: string;
    safetyRatings?: Array<{
      category: string;
      probability: string;
    }>;
  }>;
  usageMetadata?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

interface GeminiEmbedRequest {
  model: string;
  content: {
    parts: Array<{ text: string }>;
  };
  taskType?: EmbeddingTaskType;
}

interface GeminiEmbedResponse {
  embedding: {
    values: number[];
  };
}

interface GeminiBatchEmbedRequest {
  requests: GeminiEmbedRequest[];
}

interface GeminiBatchEmbedResponse {
  embeddings: Array<{
    values: number[];
  }>;
}

interface GeminiErrorResponse {
  error: {
    code: number;
    message: string;
    status: string;
  };
}

// Gemini Flash Image Generation types (using generateContent with image modality)
interface GeminiFlashImageRequest {
  contents: Array<{
    parts: Array<{ text: string }>;
  }>;
  generationConfig: {
    responseModalities: string[];
    image_config?: {
      aspect_ratio?: string;
    };
  };
}

interface GeminiFlashImageResponse {
  candidates?: Array<{
    content: {
      parts: Array<{
        text?: string;
        inlineData?: {
          mimeType: string;
          data: string;
        };
      }>;
      role: string;
    };
    finishReason: string;
  }>;
}

// ============================================================================
// Errors
// ============================================================================

export class GeminiError extends Error {
  constructor(
    message: string,
    public readonly code?: number,
    public readonly status?: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'GeminiError';
  }
}

export class GeminiRateLimitError extends GeminiError {
  constructor(message: string, public readonly retryAfterMs?: number) {
    super(message, 429, 'RESOURCE_EXHAUSTED');
    this.name = 'GeminiRateLimitError';
  }
}

export class GeminiTimeoutError extends GeminiError {
  constructor(message: string) {
    super(message, 408, 'TIMEOUT');
    this.name = 'GeminiTimeoutError';
  }
}

export class GeminiJsonParseError extends GeminiError {
  constructor(message: string, public readonly rawResponse: string) {
    super(message);
    this.name = 'GeminiJsonParseError';
  }
}

// ============================================================================
// Client Implementation
// ============================================================================

export class GeminiClient {
  private readonly config: GeminiConfig;

  constructor(config?: Partial<GeminiConfig>) {
    const defaultConfig = loadGeminiConfig();
    this.config = { ...defaultConfig, ...config };
  }

  // --------------------------------------------------------------------------
  // Text Generation
  // --------------------------------------------------------------------------

  /**
   * Generate text completion from the model
   */
  async generateText(options: GenerateTextOptions): Promise<string> {
    const model = options.model ?? this.config.textModel;
    const url = `${this.config.baseUrl}/models/${model}:generateContent?key=${this.config.apiKey}`;

    const request = this.buildGenerateRequest(options);
    const response = await this.makeRequest<GeminiGenerateResponse>(url, request);

    return this.extractTextFromResponse(response);
  }

  /**
   * Generate structured JSON output from the model
   */
  async generateJson<T>(options: GenerateJsonOptions<T>): Promise<T> {
    const maxRetries = 3;
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const model = options.model ?? this.config.textModel;
        const url = `${this.config.baseUrl}/models/${model}:generateContent?key=${this.config.apiKey}`;

        const generationConfig: Record<string, unknown> = {
          responseMimeType: 'application/json',
        };

        if (options.jsonSchema) {
          generationConfig.responseSchema = options.jsonSchema;
        }

        const request = this.buildGenerateRequest(options, generationConfig);

        const response = await this.makeRequest<GeminiGenerateResponse>(url, request);
        const text = this.extractTextFromResponse(response);

        try {
          return JSON.parse(text) as T;
        } catch (error) {
          throw new GeminiJsonParseError(
            `Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`,
            text
          );
        }
      } catch (error) {
        lastError = error as Error;
        
        // Retry on specific errors
        if (error instanceof GeminiError && 
            (error.message.includes('No content parts') || 
             error.message.includes('No candidate') ||
             error.code === 500)) {
          if (attempt < maxRetries) {
            console.warn(`   ⚠️ Gemini API error (attempt ${attempt}/${maxRetries}): ${error.message}. Retrying...`);
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt)); // Exponential backoff
            continue;
          }
        }
        
        // Don't retry other errors
        break;
      }
    }

    throw lastError!;
  }

  /**
   * Generate structured JSON output from text + image input (vision)
   * Uses Gemini's vision capabilities to analyze images
   */
  async generateJsonWithImage<T>(options: GenerateJsonWithImageOptions): Promise<T> {
    const maxRetries = 3;
    let lastError: Error;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Use gemini-2.5-flash for vision (supports image input)
        const model = options.model ?? this.config.textModel;
        const url = `${this.config.baseUrl}/models/${model}:generateContent?key=${this.config.apiKey}`;

        // Build contents with both text and image
        const contents: Array<{
          role: string;
          parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
        }> = options.messages.map((msg: Message) => ({
          role: msg.role === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }],
        }));

        // Add image to the last user message
        let lastUserMessage: typeof contents[number] | undefined;
        for (let i = contents.length - 1; i >= 0; i--) {
          if (contents[i]?.role === 'user') {
            lastUserMessage = contents[i];
            break;
          }
        }
        if (lastUserMessage) {
          lastUserMessage.parts.push({
            inlineData: {
              mimeType: options.image.mimeType,
              data: options.image.data,
            },
          });
        }

        const request = {
          contents,
          systemInstruction: options.systemPrompt
            ? { parts: [{ text: options.systemPrompt }] }
            : undefined,
          generationConfig: {
            temperature: options.temperature ?? 0.3,
            maxOutputTokens: options.maxOutputTokens ?? 8192,
            responseMimeType: 'application/json',
            responseSchema: options.jsonSchema,
          },
        };

        const response = await this.makeRequest<GeminiGenerateResponse>(url, request);
        const text = this.extractTextFromResponse(response);

        try {
          return JSON.parse(text) as T;
        } catch (error) {
          throw new GeminiJsonParseError(
            `Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`,
            text
          );
        }
      } catch (error) {
        lastError = error as Error;

        // Retry on specific errors
        if (
          error instanceof GeminiError &&
          (error.message.includes('No content parts') ||
            error.message.includes('No candidate') ||
            error.code === 500)
        ) {
          if (attempt < maxRetries) {
            console.warn(
              `   ⚠️ Gemini vision API error (attempt ${attempt}/${maxRetries}): ${error.message}. Retrying...`
            );
            await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
            continue;
          }
        }

        // Don't retry other errors
        break;
      }
    }

    throw lastError!;
  }

  // --------------------------------------------------------------------------
  // Embeddings
  // --------------------------------------------------------------------------

  /**
   * Generate embedding for a single text
   */
  async embedText(options: EmbedTextOptions): Promise<number[]> {
    const model = options.model ?? this.config.embeddingModel;
    const url = `${this.config.baseUrl}/models/${model}:embedContent?key=${this.config.apiKey}`;

    const request: GeminiEmbedRequest = {
      model: `models/${model}`,
      content: {
        parts: [{ text: options.input }],
      },
      taskType: options.taskType,
    };

    const response = await this.makeRequest<GeminiEmbedResponse>(url, request);
    return response.embedding.values;
  }

  /**
   * Generate embeddings for multiple texts in a single request
   */
  async embedBatch(options: EmbedBatchOptions): Promise<number[][]> {
    const model = options.model ?? this.config.embeddingModel;
    const url = `${this.config.baseUrl}/models/${model}:batchEmbedContents?key=${this.config.apiKey}`;

    const request: GeminiBatchEmbedRequest = {
      requests: options.inputs.map((input) => ({
        model: `models/${model}`,
        content: {
          parts: [{ text: input }],
        },
        taskType: options.taskType,
      })),
    };

    const response = await this.makeRequest<GeminiBatchEmbedResponse>(url, request);
    return response.embeddings.map((e) => e.values);
  }

  // --------------------------------------------------------------------------
  // Image Generation
  // --------------------------------------------------------------------------

  /**
   * Generate images using Gemini 2.5 Flash Image model
   * Uses the generateContent API with responseModalities including "image"
   */
  async generateImage(options: GenerateImageOptions): Promise<GenerateImageResult> {
    // Use gemini-2.5-flash-image for image generation (not the text model)
    const model = options.model ?? 'gemini-2.5-flash-image';
    const url = `${this.config.baseUrl}/models/${model}:generateContent?key=${this.config.apiKey}`;

    // Build the prompt with optional negative prompt
    let fullPrompt = options.prompt;
    if (options.negativePrompt) {
      fullPrompt += `\n\nAvoid including: ${options.negativePrompt}`;
    }

    const request: GeminiFlashImageRequest = {
      contents: [
        {
          parts: [{ text: fullPrompt }],
        },
      ],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
        image_config: {
          aspect_ratio: options.aspectRatio ?? '4:3',
        },
      },
    };

    const response = await this.makeRequest<GeminiFlashImageResponse>(url, request);

    if (!response.candidates || response.candidates.length === 0) {
      throw new GeminiError('No candidates returned in image generation response');
    }

    const candidate = response.candidates[0];
    if (!candidate?.content?.parts) {
      throw new GeminiError('No content parts in image generation response');
    }

    // Extract images from the response parts
    const images: GeneratedImage[] = [];
    for (const part of candidate.content.parts) {
      if (part.inlineData?.data && part.inlineData?.mimeType) {
        images.push({
          imageData: part.inlineData.data,
          mimeType: part.inlineData.mimeType,
        });
      }
    }

    if (images.length === 0) {
      // Check if there was a text response explaining why no image was generated
      const textParts = candidate.content.parts.filter(p => p.text);
      if (textParts.length > 0) {
        const explanation = textParts.map(p => p.text).join(' ');
        throw new GeminiError(`No images generated. Model response: ${explanation}`);
      }
      throw new GeminiError('No images generated - response contained no image data');
    }

    return { images };
  }

  // --------------------------------------------------------------------------
  // Private Methods
  // --------------------------------------------------------------------------

  private buildGenerateRequest(
    options: GenerateTextOptions,
    additionalConfig?: Partial<GeminiGenerateRequest['generationConfig']>
  ): GeminiGenerateRequest {
    const contents: GeminiContent[] = options.messages.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    const request: GeminiGenerateRequest = {
      contents,
      generationConfig: {
        temperature: options.temperature ?? 0.7,
        maxOutputTokens: options.maxOutputTokens ?? 8192,
        stopSequences: options.stopSequences,
        ...additionalConfig,
      },
    };

    if (options.systemPrompt) {
      request.systemInstruction = {
        parts: [{ text: options.systemPrompt }],
      };
    }

    return request;
  }

  private extractTextFromResponse(response: GeminiGenerateResponse): string {
    if (!response.candidates || response.candidates.length === 0) {
      throw new GeminiError('No candidates returned in response');
    }

    const candidate = response.candidates[0];
    
    if (!candidate) {
      throw new GeminiError('No candidate in response');
    }
    
    if (candidate.finishReason === 'SAFETY') {
      throw new GeminiError(
        'Response blocked due to safety filters',
        400,
        'SAFETY_BLOCKED'
      );
    }

    if (!candidate.content?.parts || candidate.content.parts.length === 0) {
      throw new GeminiError('No content parts in response');
    }

    return candidate.content.parts.map((p) => p.text).join('');
  }

  private async makeRequest<T>(url: string, body: unknown): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < this.config.maxRetries; attempt++) {
      try {
        return await this.doRequest<T>(url, body);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Don't retry on non-retryable errors
        if (error instanceof GeminiError && error.code !== 429 && error.code !== 503) {
          throw error;
        }

        // Calculate backoff
        const backoffMs = Math.min(1000 * Math.pow(2, attempt), 10000);
        
        if (error instanceof GeminiRateLimitError && error.retryAfterMs) {
          await this.sleep(error.retryAfterMs);
        } else {
          await this.sleep(backoffMs);
        }
      }
    }

    throw new GeminiError(
      `Request failed after ${this.config.maxRetries} attempts: ${lastError?.message}`,
      undefined,
      undefined,
      lastError
    );
  }

  private async doRequest<T>(url: string, body: unknown): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorBody = await response.json().catch(() => null) as GeminiErrorResponse | null;
        
        if (response.status === 429) {
          const retryAfter = response.headers.get('Retry-After');
          throw new GeminiRateLimitError(
            errorBody?.error?.message ?? 'Rate limit exceeded',
            retryAfter ? parseInt(retryAfter, 10) * 1000 : undefined
          );
        }

        throw new GeminiError(
          errorBody?.error?.message ?? `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          errorBody?.error?.status
        );
      }

      return await response.json() as T;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof GeminiError) {
        throw error;
      }

      if (error instanceof Error && error.name === 'AbortError') {
        throw new GeminiTimeoutError(`Request timed out after ${this.config.timeout}ms`);
      }

      throw new GeminiError(
        `Network error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        undefined,
        error instanceof Error ? error : undefined
      );
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let _client: GeminiClient | null = null;

/**
 * Get or create singleton GeminiClient instance
 */
export function getGeminiClient(config?: Partial<GeminiConfig>): GeminiClient {
  if (!_client || config) {
    _client = new GeminiClient(config);
  }
  return _client;
}

/**
 * Reset the singleton client (useful for testing)
 */
export function resetGeminiClient(): void {
  _client = null;
}
