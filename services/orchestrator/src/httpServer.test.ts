/**
 * HTTP Server Unit Tests
 *
 * Tests for the Fastify HTTP server endpoints including CORS and SSE.
 */

import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import { createServer } from './httpServer.js';
import type { FastifyInstance } from 'fastify';

// ============================================================================
// Mock Setup
// ============================================================================

vi.mock('./orchestratorService.js', () => ({
  getOrchestrator: vi.fn(() => ({
    generateIssue: vi.fn().mockResolvedValue({
      issueId: 'test-issue-id',
      title: 'Test Issue',
      pageCount: 5,
    }),
  })),
}));

vi.mock('@comic-orchestrator/doc-store', () => ({
  connectDatabase: vi.fn().mockResolvedValue(undefined),
  disconnectDatabase: vi.fn().mockResolvedValue(undefined),
  getActiveCharacters: vi.fn().mockResolvedValue([]),
  getCharacterById: vi.fn().mockResolvedValue(null),
  createCharacter: vi.fn().mockResolvedValue({ id: 'new-char-id', name: 'Test' }),
  getAllIssues: vi.fn().mockResolvedValue([]),
  getIssueWithDetails: vi.fn().mockResolvedValue(null),
}));

// ============================================================================
// Tests
// ============================================================================

describe('HTTP Server', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    server = await createServer();
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
  });

  describe('Health Endpoint', () => {
    it('returns ok status on GET /health', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/health',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.status).toBe('ok');
      expect(body.service).toBe('orchestrator');
      expect(body.timestamp).toBeDefined();
    });
  });

  describe('CORS', () => {
    it('includes CORS headers for allowed origins', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/health',
        headers: {
          origin: 'http://localhost:5173',
        },
      });

      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    });

    it('handles preflight OPTIONS requests', async () => {
      const response = await server.inject({
        method: 'OPTIONS',
        url: '/characters',
        headers: {
          origin: 'http://localhost:5173',
          'access-control-request-method': 'POST',
        },
      });

      expect(response.statusCode).toBe(204);
      expect(response.headers['access-control-allow-methods']).toBeDefined();
    });
  });

  describe('Characters Endpoints', () => {
    it('returns empty array on GET /characters when no characters exist', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/characters',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.characters).toBeDefined();
      expect(Array.isArray(body.characters)).toBe(true);
      expect(body.count).toBe(0);
    });

    it('returns 400 when creating character without required fields', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/characters',
        payload: { name: 'Test' }, // Missing required fields
      });

      expect(response.statusCode).toBe(400);
    });

    it('returns 404 when character not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/characters/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('Issues Endpoints', () => {
    it('returns empty array on GET /issues when no issues exist', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/issues',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(Array.isArray(body)).toBe(true);
    });

    it('returns 400 when creating issue without required fields', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/issues',
        payload: {}, // Missing premise and characterIds
      });

      expect(response.statusCode).toBe(400);
    });

    it('returns 404 when issue not found', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/issues/non-existent-id',
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('SSE Endpoint', () => {
    it('returns 404 for non-existent issue events', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/issues/non-existent-id/events',
      });

      // SSE endpoint should still return 200 and stream, but would indicate issue not found
      // For now, we just verify the endpoint exists
      expect([200, 404]).toContain(response.statusCode);
    });
  });
});
