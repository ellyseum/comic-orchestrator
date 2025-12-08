/**
 * HTTP Server for Orchestrator Service
 *
 * Fastify server exposing the comic generation API.
 */

import Fastify, { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import cors from '@fastify/cors';
import { getOrchestrator, type GenerateIssueInput, type CreateCharacterWithVisualsInput } from './orchestratorService.js';
import { 
  createCharacter, 
  getCharacterById, 
  getActiveCharacters,
  getIssueWithDetails,
  getAllIssues,
  type CreateCharacterInput 
} from '@comic-orchestrator/doc-store';
import type { CharacterVisualTags } from '@comic-orchestrator/shared';

// ============================================================================
// Types
// ============================================================================

interface CreateIssueBody {
  premise: string;
  characterIds: string[];
  constraints?: {
    page_count?: number;
    tone?: string;
    act_structure?: number;
    genre?: string;
    themes?: string[];
  };
}

interface CreateIssueResponse {
  issueId: string;
  title: string;
  pageCount: number;
}

interface ErrorResponse {
  error: string;
  message: string;
}

interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: string;
  service: string;
}

// ============================================================================
// Server Factory
// ============================================================================

export async function createServer(): Promise<FastifyInstance> {
  const fastify = Fastify({
    logger: {
      level: process.env['LOG_LEVEL'] ?? 'info',
      transport:
        process.env['NODE_ENV'] === 'development'
          ? {
              target: 'pino-pretty',
              options: { colorize: true },
            }
          : undefined,
    },
  });

  // --------------------------------------------------------------------------
  // CORS Configuration
  // --------------------------------------------------------------------------
  await fastify.register(cors, {
    origin: process.env['CORS_ORIGIN'] 
      ? process.env['CORS_ORIGIN'].split(',') 
      : ['http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true,
  });

  // --------------------------------------------------------------------------
  // Health Check
  // --------------------------------------------------------------------------

  fastify.get('/health', async (_request: FastifyRequest, reply: FastifyReply) => {
    const response: HealthResponse = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'orchestrator',
    };
    return reply.send(response);
  });

  // --------------------------------------------------------------------------
  // Character Endpoints
  // --------------------------------------------------------------------------

  // Create a new character
  fastify.post<{ Body: CreateCharacterInput }>(
    '/characters',
    {
      schema: {
        body: {
          type: 'object',
          required: ['name', 'appearance', 'personality'],
          properties: {
            name: { type: 'string', minLength: 1 },
            aliases: { type: 'array', items: { type: 'string' } },
            appearance: {
              type: 'object',
              required: ['physicalDescription'],
              properties: {
                physicalDescription: { type: 'string' },
                height: { type: 'string' },
                build: { type: 'string' },
                distinctiveFeatures: { type: 'array', items: { type: 'string' } },
                typicalAttire: { type: 'string' },
              },
            },
            personality: {
              type: 'object',
              required: ['coreTraits'],
              properties: {
                coreTraits: { type: 'array', items: { type: 'string' } },
                motivations: { type: 'array', items: { type: 'string' } },
                fears: { type: 'array', items: { type: 'string' } },
                speechPatterns: { type: 'string' },
                quirks: { type: 'array', items: { type: 'string' } },
              },
            },
            visualTags: { type: 'array', items: { type: 'string' } },
            backstory: { type: 'string' },
            relationships: { type: 'object', additionalProperties: { type: 'string' } },
            isProtagonist: { type: 'boolean' },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const character = await createCharacter(request.body);
        request.log.info({ characterId: character.id }, 'Character created');
        return reply.status(201).send(character);
      } catch (error) {
        request.log.error({ error }, 'Character creation failed');
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return reply.status(500).send({
          error: 'CHARACTER_CREATION_FAILED',
          message: errorMessage,
        });
      }
    }
  );

  // Get all active characters
  fastify.get('/characters', async (request, reply) => {
    try {
      const characters = await getActiveCharacters();
      return reply.send({ characters, count: characters.length });
    } catch (error) {
      request.log.error({ error }, 'Failed to get characters');
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return reply.status(500).send({
        error: 'GET_CHARACTERS_FAILED',
        message: errorMessage,
      });
    }
  });

  // Get character by ID
  fastify.get<{ Params: { characterId: string } }>(
    '/characters/:characterId',
    async (request, reply) => {
      try {
        const { characterId } = request.params;
        const character = await getCharacterById(characterId);
        if (!character) {
          return reply.status(404).send({
            error: 'NOT_FOUND',
            message: `Character with ID ${characterId} not found`,
          });
        }
        return reply.send(character);
      } catch (error) {
        request.log.error({ error }, 'Failed to get character');
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return reply.status(500).send({
          error: 'GET_CHARACTER_FAILED',
          message: errorMessage,
        });
      }
    }
  );

  // --------------------------------------------------------------------------
  // Create Character with Visual Tags (Enhanced Endpoint)
  // --------------------------------------------------------------------------

  interface CreateCharacterWithVisualsBody {
    name: string;
    aliases?: string[];
    visualTags: CharacterVisualTags;
    personality: {
      coreTraits: string[];
      motivations?: string[];
      fears?: string[];
      speechPatterns?: string;
      quirks?: string[];
    };
    backstory?: string;
    relationships?: Record<string, string>;
    isProtagonist?: boolean;
    generateReference?: boolean;
  }

  fastify.post<{ Body: CreateCharacterWithVisualsBody }>(
    '/characters/with-visuals',
    {
      schema: {
        body: {
          type: 'object',
          required: ['name', 'visualTags', 'personality'],
          properties: {
            name: { type: 'string', minLength: 1 },
            aliases: { type: 'array', items: { type: 'string' } },
            visualTags: {
              type: 'object',
              required: [
                'gender',
                'ageRange',
                'build',
                'height',
                'skinTone',
                'eyeColor',
                'hairColor',
                'hairStyle',
                'costumeStyle',
                'primaryColor',
                'artStyle',
                'facialFeatures',
              ],
              properties: {
                gender: { type: 'string' },
                ageRange: { type: 'string' },
                build: { type: 'string' },
                height: { type: 'string' },
                skinTone: { type: 'string' },
                eyeColor: { type: 'string' },
                facialFeatures: { type: 'array', items: { type: 'string' } },
                facialHair: { type: 'string' },
                hairColor: { type: 'string' },
                hairStyle: { type: 'string' },
                distinctiveMarks: { type: 'array', items: { type: 'string' } },
                distinctiveMarkDetails: { type: 'string' },
                costumeStyle: { type: 'string' },
                primaryColor: { type: 'string' },
                secondaryColor: { type: 'string' },
                accentColor: { type: 'string' },
                artStyle: { type: 'string' },
                customDetails: { type: 'string' },
              },
            },
            personality: {
              type: 'object',
              required: ['coreTraits'],
              properties: {
                coreTraits: { type: 'array', items: { type: 'string' } },
                motivations: { type: 'array', items: { type: 'string' } },
                fears: { type: 'array', items: { type: 'string' } },
                speechPatterns: { type: 'string' },
                quirks: { type: 'array', items: { type: 'string' } },
              },
            },
            backstory: { type: 'string' },
            relationships: { type: 'object', additionalProperties: { type: 'string' } },
            isProtagonist: { type: 'boolean' },
            generateReference: { type: 'boolean', default: true },
          },
        },
      },
    },
    async (request, reply) => {
      try {
        const orchestrator = getOrchestrator();
        const input: CreateCharacterWithVisualsInput = request.body;

        request.log.info({ name: input.name }, 'Creating character with visual tags');

        const result = await orchestrator.createCharacterWithVisuals(input);

        request.log.info(
          {
            characterId: result.id,
            hasReferenceImage: !!result.referenceImageUrl,
          },
          'Character created with visuals'
        );

        return reply.status(201).send(result);
      } catch (error) {
        request.log.error({ error }, 'Character creation with visuals failed');
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return reply.status(500).send({
          error: 'CHARACTER_CREATION_FAILED',
          message: errorMessage,
        });
      }
    }
  );

  // --------------------------------------------------------------------------
  // Create Issue Endpoint
  // --------------------------------------------------------------------------

  fastify.post<{ Body: CreateIssueBody; Reply: CreateIssueResponse | ErrorResponse }>(
    '/issues',
    {
      schema: {
        body: {
          type: 'object',
          required: ['premise', 'characterIds'],
          properties: {
            premise: { type: 'string', minLength: 10 },
            characterIds: {
              type: 'array',
              items: { type: 'string' },
              minItems: 1,
            },
            constraints: {
              type: 'object',
              properties: {
                page_count: { type: 'number', minimum: 1, maximum: 100 },
                tone: { type: 'string' },
                act_structure: { type: 'number', minimum: 1, maximum: 5 },
                genre: { type: 'string' },
                themes: { type: 'array', items: { type: 'string' } },
              },
            },
          },
        },
        response: {
          200: {
            type: 'object',
            properties: {
              issueId: { type: 'string' },
              title: { type: 'string' },
              pageCount: { type: 'number' },
            },
          },
          400: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' },
            },
          },
          500: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request: FastifyRequest<{ Body: CreateIssueBody }>, reply: FastifyReply) => {
      const { premise, characterIds, constraints } = request.body;

      try {
        const orchestrator = getOrchestrator();
        
        const input: GenerateIssueInput = {
          premise,
          characterIds,
          constraints,
        };

        request.log.info({ input }, 'Starting issue generation');
        const result = await orchestrator.generateIssueFromPremise(input);
        request.log.info({ result }, 'Issue generation complete');

        return reply.send(result);
      } catch (error) {
        request.log.error({ error }, 'Issue generation failed');

        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        
        return reply.status(500).send({
          error: 'GENERATION_FAILED',
          message: errorMessage,
        });
      }
    }
  );

  // --------------------------------------------------------------------------
  // Get Issue by ID
  // --------------------------------------------------------------------------

  fastify.get<{ Params: { issueId: string } }>(
    '/issues/:issueId',
    async (request: FastifyRequest<{ Params: { issueId: string } }>, reply: FastifyReply) => {
      const { issueId } = request.params;
      
      const issue = await getIssueWithDetails(issueId);
      
      if (!issue) {
        return reply.status(404).send({
          error: 'NOT_FOUND',
          message: `Issue with id ${issueId} not found`,
        });
      }
      
      return reply.send(issue);
    }
  );

  // --------------------------------------------------------------------------
  // List All Issues
  // --------------------------------------------------------------------------

  fastify.get(
    '/issues',
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const issues = await getAllIssues();
      return reply.send(issues);
    }
  );

  // --------------------------------------------------------------------------
  // Server-Sent Events for Real-Time Updates
  // --------------------------------------------------------------------------

  /**
   * GET /issues/:issueId/events
   * Server-Sent Events endpoint for real-time generation progress
   */
  fastify.get<{ Params: { issueId: string } }>(
    '/issues/:issueId/events',
    async (request, reply) => {
      const { issueId } = request.params;

      // Set SSE headers
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });

      // Send initial status
      const sendUpdate = async () => {
        try {
          const issue = await getIssueWithDetails(issueId);
          if (issue) {
            reply.raw.write(`data: ${JSON.stringify({ type: 'status', data: issue })}\n\n`);
            return issue.status;
          }
          return null;
        } catch (error) {
          request.log.error({ error }, 'SSE update failed');
          reply.raw.write(`data: ${JSON.stringify({ type: 'error', data: { message: 'Failed to fetch status' } })}\n\n`);
          return null;
        }
      };

      // Send initial update
      const initialStatus = await sendUpdate();

      // If already complete/error, close connection
      if (initialStatus === 'COMPLETE' || initialStatus === 'ERROR') {
        reply.raw.end();
        return;
      }

      // Poll for updates every 2 seconds
      const interval = setInterval(async () => {
        const status = await sendUpdate();

        if (status === 'COMPLETE' || status === 'ERROR' || status === null) {
          clearInterval(interval);
          reply.raw.end();
        }
      }, 2000);

      // Clean up on client disconnect
      request.raw.on('close', () => {
        clearInterval(interval);
      });

      // Don't end the reply - we manage it manually
      return reply;
    }
  );

  // --------------------------------------------------------------------------
  // Image Generation Endpoints
  // --------------------------------------------------------------------------

  /**
   * POST /issues/:issueId/generate-images
   * Trigger image generation for all panels in an issue
   */
  fastify.post<{ Params: { issueId: string } }>(
    '/issues/:issueId/generate-images',
    async (request, reply) => {
      const { issueId } = request.params;

      try {
        const orchestrator = getOrchestrator();
        const result = await orchestrator.generateIssueImages(issueId);

        return reply.send({
          issueId,
          generated: result.generated,
          failed: result.failed,
          panels: result.panelResults,
        });
      } catch (error) {
        request.log.error({ error }, 'Image generation failed');
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return reply.status(500).send({
          error: 'IMAGE_GENERATION_FAILED',
          message: errorMessage,
        });
      }
    }
  );

  /**
   * POST /panels/:panelId/regenerate-image
   * Regenerate image for a single panel
   */
  fastify.post<{ Params: { panelId: string } }>(
    '/panels/:panelId/regenerate-image',
    async (request, reply) => {
      const { panelId } = request.params;

      try {
        const orchestrator = getOrchestrator();
        const result = await orchestrator.regeneratePanelImage(panelId);

        if (result.success) {
          return reply.send({ panelId, imageUrl: result.imageUrl });
        } else {
          return reply.status(500).send({
            error: 'REGENERATION_FAILED',
            message: result.error,
          });
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        return reply.status(500).send({
          error: 'REGENERATION_FAILED',
          message: errorMessage,
        });
      }
    }
  );

  /**
   * GET /images/:filename
   * Serve generated images (for local storage)
   */
  fastify.get<{ Params: { filename: string } }>(
    '/images/:filename',
    async (request, reply) => {
      const { filename } = request.params;
      const imagePath = `./generated-images/${filename}`;

      try {
        const fs = await import('fs/promises');
        const buffer = await fs.readFile(imagePath);
        const mimeType = filename.endsWith('.png') ? 'image/png' : 'image/jpeg';

        return reply
          .header('Content-Type', mimeType)
          .header('Cache-Control', 'public, max-age=31536000')
          .send(buffer);
      } catch {
        return reply.status(404).send({ error: 'NOT_FOUND', message: 'Image not found' });
      }
    }
  );

  // --------------------------------------------------------------------------
  // Error Handler
  // --------------------------------------------------------------------------

  fastify.setErrorHandler((error: Error & { validation?: unknown }, request: FastifyRequest, reply: FastifyReply) => {
    request.log.error({ error }, 'Unhandled error');

    if (error.validation) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: error.message,
      });
    }

    return reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    });
  });

  return fastify;
}

// ============================================================================
// Server Lifecycle
// ============================================================================

export async function startServer(port?: number, host?: string): Promise<FastifyInstance> {
  const server = await createServer();
  const orchestrator = getOrchestrator();

  // Initialize orchestrator (connect to databases)
  await orchestrator.initialize();

  const serverPort = port ?? parseInt(process.env['PORT'] ?? '3000', 10);
  const serverHost = host ?? process.env['HOST'] ?? '0.0.0.0';

  await server.listen({ port: serverPort, host: serverHost });

  console.log(`🚀 Orchestrator server running at http://${serverHost}:${serverPort}`);

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received, shutting down...`);
    await server.close();
    await orchestrator.shutdown();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return server;
}
