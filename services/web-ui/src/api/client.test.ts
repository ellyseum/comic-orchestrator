import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { apiClient, ApiError } from './client';

describe('apiClient', () => {
  const mockFetch = vi.fn();
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = mockFetch;
    mockFetch.mockReset();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe('health', () => {
    it('should return health status on success', async () => {
      const mockResponse = { status: 'ok', version: '1.0.0' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiClient.health();

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/health'),
        expect.objectContaining({ method: 'GET' })
      );
    });

    it('should throw ApiError on failed response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve({ error: 'Internal Server Error' }),
      });

      await expect(apiClient.health()).rejects.toThrow(ApiError);
    });
  });

  describe('getCharacters', () => {
    it('should return array of characters', async () => {
      const mockCharacters = [
        { id: '1', name: 'Character 1' },
        { id: '2', name: 'Character 2' },
      ];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockCharacters),
      });

      const result = await apiClient.getCharacters();

      expect(result).toEqual(mockCharacters);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/characters'),
        expect.objectContaining({ method: 'GET' })
      );
    });
  });

  describe('getCharacter', () => {
    it('should return a single character', async () => {
      const mockCharacter = { id: '1', name: 'Character 1' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockCharacter),
      });

      const result = await apiClient.getCharacter('1');

      expect(result).toEqual(mockCharacter);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/characters/1'),
        expect.objectContaining({ method: 'GET' })
      );
    });
  });

  describe('createCharacter', () => {
    it('should create and return a new character', async () => {
      const inputData = {
        name: 'New Character',
        appearance: { physicalDescription: 'Test' },
        personality: { coreTraits: ['brave'] },
      };
      const mockResponse = { id: 'new-id', ...inputData };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiClient.createCharacter(inputData);

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/characters'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(inputData),
        })
      );
    });
  });

  describe('getIssues', () => {
    it('should return array of issues', async () => {
      const mockIssues = [
        { id: '1', title: 'Issue 1' },
        { id: '2', title: 'Issue 2' },
      ];
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockIssues),
      });

      const result = await apiClient.getIssues();

      expect(result).toEqual(mockIssues);
    });
  });

  describe('getIssue', () => {
    it('should return a single issue with details', async () => {
      const mockIssue = {
        id: '1',
        title: 'Issue 1',
        pages: [],
        issueCharacters: [],
      };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockIssue),
      });

      const result = await apiClient.getIssue('1');

      expect(result).toEqual(mockIssue);
    });
  });

  describe('createIssue', () => {
    it('should create and return a new issue', async () => {
      const inputData = {
        premise: 'Test premise',
        characterIds: ['char-1', 'char-2'],
        constraints: { page_count: 5 },
      };
      const mockResponse = { id: 'new-issue-id', title: 'Generated Title' };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await apiClient.createIssue(inputData);

      expect(result).toEqual(mockResponse);
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/issues'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(inputData),
        })
      );
    });
  });

  describe('error handling', () => {
    it('should include status code in ApiError', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ error: 'Not found' }),
      });

      try {
        await apiClient.getCharacter('non-existent');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(ApiError);
        expect((error as ApiError).status).toBe(404);
      }
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(apiClient.health()).rejects.toThrow('Network error');
    });
  });
});
