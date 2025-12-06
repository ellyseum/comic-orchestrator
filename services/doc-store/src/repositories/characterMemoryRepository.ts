/**
 * Character Memory Repository
 * 
 * CRUD operations for CharacterMemory entities in PostgreSQL.
 */

import { prisma } from '../prismaClient.js';
import type { CharacterMemory, MemoryType, Prisma } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

export interface CreateMemoryInput {
  content: string;
  summary?: string;
  memoryType: MemoryType;
  importance?: number;
  emotional?: string;
  issueId?: string;
  pageNumber?: number;
}

export interface UpdateMemoryInput {
  content?: string;
  summary?: string;
  memoryType?: MemoryType;
  importance?: number;
  emotional?: string;
  vectorId?: string;
}

export interface MemorySearchFilters {
  memoryTypes?: MemoryType[];
  minImportance?: number;
  maxImportance?: number;
  issueId?: string;
  hasVectorId?: boolean;
}

export interface MemoryWithCharacter extends CharacterMemory {
  character: {
    id: string;
    name: string;
  };
}

// ============================================================================
// Repository Functions
// ============================================================================

/**
 * Create a new memory for a character
 */
export async function createMemory(
  characterId: string,
  input: CreateMemoryInput
): Promise<CharacterMemory> {
  return prisma.characterMemory.create({
    data: {
      characterId,
      content: input.content,
      summary: input.summary,
      memoryType: input.memoryType,
      importance: input.importance ?? 5,
      emotional: input.emotional,
      issueId: input.issueId,
      pageNumber: input.pageNumber,
    },
  });
}

/**
 * Create multiple memories in a transaction
 */
export async function createManyMemories(
  memories: Array<{ characterId: string; input: CreateMemoryInput }>
): Promise<CharacterMemory[]> {
  return prisma.$transaction(
    memories.map(({ characterId, input }) =>
      prisma.characterMemory.create({
        data: {
          characterId,
          content: input.content,
          summary: input.summary,
          memoryType: input.memoryType,
          importance: input.importance ?? 5,
          emotional: input.emotional,
          issueId: input.issueId,
          pageNumber: input.pageNumber,
        },
      })
    )
  );
}

/**
 * Get a memory by ID
 */
export async function getMemoryById(id: string): Promise<CharacterMemory | null> {
  return prisma.characterMemory.findUnique({
    where: { id },
  });
}

/**
 * Get a memory by ID with character info
 */
export async function getMemoryWithCharacter(id: string): Promise<MemoryWithCharacter | null> {
  return prisma.characterMemory.findUnique({
    where: { id },
    include: {
      character: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

/**
 * Get memories for a character with optional limit
 */
export async function getMemoriesForCharacter(
  characterId: string,
  limit?: number
): Promise<CharacterMemory[]> {
  return prisma.characterMemory.findMany({
    where: { characterId },
    orderBy: [
      { importance: 'desc' },
      { createdAt: 'desc' },
    ],
    take: limit,
  });
}

/**
 * Get memories for a character with filters
 */
export async function getMemoriesWithFilters(
  characterId: string,
  filters: MemorySearchFilters,
  limit?: number
): Promise<CharacterMemory[]> {
  const where: Prisma.CharacterMemoryWhereInput = {
    characterId,
    ...(filters.memoryTypes && { memoryType: { in: filters.memoryTypes } }),
    ...(filters.minImportance && { importance: { gte: filters.minImportance } }),
    ...(filters.maxImportance && { importance: { lte: filters.maxImportance } }),
    ...(filters.issueId && { issueId: filters.issueId }),
    ...(filters.hasVectorId !== undefined && {
      vectorId: filters.hasVectorId ? { not: null } : null,
    }),
  };

  return prisma.characterMemory.findMany({
    where,
    orderBy: [
      { importance: 'desc' },
      { createdAt: 'desc' },
    ],
    take: limit,
  });
}

/**
 * Get the most important memories for a character
 */
export async function getImportantMemories(
  characterId: string,
  minImportance = 7,
  limit = 10
): Promise<CharacterMemory[]> {
  return prisma.characterMemory.findMany({
    where: {
      characterId,
      importance: { gte: minImportance },
    },
    orderBy: { importance: 'desc' },
    take: limit,
  });
}

/**
 * Get recent memories for a character
 */
export async function getRecentMemories(
  characterId: string,
  limit = 10
): Promise<CharacterMemory[]> {
  return prisma.characterMemory.findMany({
    where: { characterId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

/**
 * Get memories by type
 */
export async function getMemoriesByType(
  characterId: string,
  memoryType: MemoryType,
  limit?: number
): Promise<CharacterMemory[]> {
  return prisma.characterMemory.findMany({
    where: {
      characterId,
      memoryType,
    },
    orderBy: [
      { importance: 'desc' },
      { createdAt: 'desc' },
    ],
    take: limit,
  });
}

/**
 * Get memories from a specific issue
 */
export async function getMemoriesFromIssue(
  characterId: string,
  issueId: string
): Promise<CharacterMemory[]> {
  return prisma.characterMemory.findMany({
    where: {
      characterId,
      issueId,
    },
    orderBy: { pageNumber: 'asc' },
  });
}

/**
 * Update a memory
 */
export async function updateMemory(
  id: string,
  input: UpdateMemoryInput
): Promise<CharacterMemory> {
  return prisma.characterMemory.update({
    where: { id },
    data: {
      ...(input.content !== undefined && { content: input.content }),
      ...(input.summary !== undefined && { summary: input.summary }),
      ...(input.memoryType !== undefined && { memoryType: input.memoryType }),
      ...(input.importance !== undefined && { importance: input.importance }),
      ...(input.emotional !== undefined && { emotional: input.emotional }),
      ...(input.vectorId !== undefined && { vectorId: input.vectorId }),
    },
  });
}

/**
 * Set the vector ID for a memory (after embedding)
 */
export async function setMemoryVectorId(
  memoryId: string,
  vectorId: string
): Promise<CharacterMemory> {
  return prisma.characterMemory.update({
    where: { id: memoryId },
    data: { vectorId },
  });
}

/**
 * Get memories that don't have embeddings yet
 */
export async function getMemoriesWithoutEmbeddings(
  limit = 100
): Promise<CharacterMemory[]> {
  return prisma.characterMemory.findMany({
    where: { vectorId: null },
    orderBy: { createdAt: 'asc' },
    take: limit,
  });
}

/**
 * Delete a memory
 */
export async function deleteMemory(id: string): Promise<CharacterMemory> {
  return prisma.characterMemory.delete({
    where: { id },
  });
}

/**
 * Delete all memories for a character
 */
export async function deleteAllMemoriesForCharacter(
  characterId: string
): Promise<{ count: number }> {
  return prisma.characterMemory.deleteMany({
    where: { characterId },
  });
}

/**
 * Count memories for a character
 */
export async function countMemoriesForCharacter(characterId: string): Promise<number> {
  return prisma.characterMemory.count({
    where: { characterId },
  });
}

/**
 * Get memory IDs by vector IDs (for syncing with vector store)
 */
export async function getMemoryIdsByVectorIds(
  vectorIds: string[]
): Promise<Map<string, string>> {
  const memories = await prisma.characterMemory.findMany({
    where: { vectorId: { in: vectorIds } },
    select: { id: true, vectorId: true },
  });

  type MemoryRow = { id: string; vectorId: string | null };
  type MemoryWithVectorId = { id: string; vectorId: string };
  
  const filtered: MemoryWithVectorId[] = memories.filter(
    (m: MemoryRow): m is MemoryWithVectorId => m.vectorId !== null
  );
  
  return new Map(
    filtered.map((m) => [m.vectorId, m.id] as [string, string])
  );
}
