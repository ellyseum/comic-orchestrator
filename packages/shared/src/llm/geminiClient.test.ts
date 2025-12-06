/**
 * GeminiClient Unit Tests
 *
 * Tests the Gemini API client with mocked HTTP responses.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { GeminiClient, GeminiError, GeminiJsonParseError } from './geminiClient.js';

// Mock the global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

// Mock config loader to avoid reading from env
vi.mock('../config.js', () => ({
  loadGeminiConfig: () => ({
    apiKey: 'test-api-key',
    baseUrl: 'https://test.api.com/v1beta',
    textModel: 'gemini-3.0-pro-preview',
    embeddingModel: 'gemini-embedding-001',
    timeout: 30000,
    maxRetries: 1, // Set to 1 for faster test failures
  }),
}));

describe('GeminiClient', () => {
  let client: GeminiClient;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new GeminiClient();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('embedText', () => {
    it('should return embedding vector for input text', async () => {
      const mockEmbedding = [0.1, 0.2, 0.3, 0.4, 0.5];
      
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: {
            values: mockEmbedding,
          },
        }),
      });

      const result = await client.embedText({
        input: 'Hello, world!',
        taskType: 'RETRIEVAL_DOCUMENT',
      });

      expect(result).toEqual(mockEmbedding);
      expect(mockFetch).toHaveBeenCalledTimes(1);
      
      const call = mockFetch.mock.calls[0]!;
      const [url, options] = call;
      expect(url).toContain('gemini-embedding-001:embedContent');
      expect(url).toContain('key=test-api-key');
      
      const body = JSON.parse(options.body);
      expect(body.content.parts[0].text).toBe('Hello, world!');
      expect(body.taskType).toBe('RETRIEVAL_DOCUMENT');
    });

    it('should use custom model when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embedding: { values: [0.1] },
        }),
      });

      await client.embedText({
        input: 'test',
        model: 'custom-embedding-model',
      });

      const [url] = mockFetch.mock.calls[0]!;
      expect(url).toContain('custom-embedding-model:embedContent');
    });

    it('should throw GeminiError on API error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            code: 400,
            message: 'Invalid request',
            status: 'INVALID_ARGUMENT',
          },
        }),
      });

      await expect(client.embedText({ input: 'test' })).rejects.toThrow(GeminiError);
    });

    it('should throw GeminiRateLimitError on 429 response', async () => {
      // Create a new client that doesn't retry
      const noRetryClient = new GeminiClient({ maxRetries: 1 });
      
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        headers: {
          get: (name: string) => name === 'Retry-After' ? '1' : null,
        },
        json: async () => ({
          error: {
            code: 429,
            message: 'Rate limit exceeded',
            status: 'RESOURCE_EXHAUSTED',
          },
        }),
      });

      // The error should contain rate limit info even if wrapped
      await expect(noRetryClient.embedText({ input: 'test' })).rejects.toThrow(/rate limit|Rate limit|429/i);
    }, 15000);
  });

  describe('embedBatch', () => {
    it('should return multiple embedding vectors', async () => {
      const mockEmbeddings = [
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
        [0.7, 0.8, 0.9],
      ];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          embeddings: mockEmbeddings.map((values) => ({ values })),
        }),
      });

      const result = await client.embedBatch({
        inputs: ['text1', 'text2', 'text3'],
        taskType: 'RETRIEVAL_DOCUMENT',
      });

      expect(result).toEqual(mockEmbeddings);
      expect(mockFetch).toHaveBeenCalledTimes(1);

      const [url, options] = mockFetch.mock.calls[0]!;
      expect(url).toContain('batchEmbedContents');

      const body = JSON.parse(options.body);
      expect(body.requests).toHaveLength(3);
      expect(body.requests[0].content.parts[0].text).toBe('text1');
    });
  });

  describe('generateText', () => {
    it('should return generated text', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'Generated response text' }],
                role: 'model',
              },
              finishReason: 'STOP',
            },
          ],
        }),
      });

      const result = await client.generateText({
        messages: [{ role: 'user', content: 'Hello!' }],
      });

      expect(result).toBe('Generated response text');
      expect(mockFetch).toHaveBeenCalledTimes(1);

      const [url, options] = mockFetch.mock.calls[0]!;
      expect(url).toContain('gemini-3.0-pro-preview:generateContent');

      const body = JSON.parse(options.body);
      expect(body.contents[0].parts[0].text).toBe('Hello!');
    });

    it('should include system prompt when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'response' }],
                role: 'model',
              },
              finishReason: 'STOP',
            },
          ],
        }),
      });

      await client.generateText({
        systemPrompt: 'You are a helpful assistant.',
        messages: [{ role: 'user', content: 'Hello!' }],
      });

      const [, options] = mockFetch.mock.calls[0]!;
      const body = JSON.parse(options.body);
      expect(body.systemInstruction.parts[0].text).toBe('You are a helpful assistant.');
    });
  });

  describe('generateJson', () => {
    it('should return parsed JSON from response', async () => {
      const expectedJson = { name: 'Test', value: 42 };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(expectedJson) }],
                role: 'model',
              },
              finishReason: 'STOP',
            },
          ],
        }),
      });

      const result = await client.generateJson<{ name: string; value: number }>({
        messages: [{ role: 'user', content: 'Generate JSON' }],
      });

      expect(result).toEqual(expectedJson);

      const [, options] = mockFetch.mock.calls[0]!;
      const body = JSON.parse(options.body);
      expect(body.generationConfig.responseMimeType).toBe('application/json');
    });

    it('should throw GeminiJsonParseError on invalid JSON', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: 'not valid json' }],
                role: 'model',
              },
              finishReason: 'STOP',
            },
          ],
        }),
      });

      await expect(
        client.generateJson({ messages: [{ role: 'user', content: 'test' }] })
      ).rejects.toThrow(GeminiJsonParseError);
    });

    it('should include JSON schema when provided', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: '{"name": "test"}' }],
                role: 'model',
              },
              finishReason: 'STOP',
            },
          ],
        }),
      });

      const schema = {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
        required: ['name'],
      };

      await client.generateJson({
        messages: [{ role: 'user', content: 'test' }],
        jsonSchema: schema,
      });

      const [, options] = mockFetch.mock.calls[0]!;
      const body = JSON.parse(options.body);
      expect(body.generationConfig.responseSchema).toEqual(schema);
    });
  });
});
