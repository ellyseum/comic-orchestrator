/**
 * Character Repository
 * 
 * CRUD operations for Character entities in PostgreSQL.
 */

import { prisma } from '../prismaClient.js';
import type { Character, Prisma } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

export interface CharacterAppearance {
  physicalDescription: string;
  age?: string;
  height?: string;
  build?: string;
  distinctiveFeatures: string[];
  clothing: string;
  accessories?: string[];
}

export interface CharacterPersonality {
  traits: string[];
  mannerisms: string[];
  speechPatterns: string[];
  motivations: string[];
  fears?: string[];
  quirks?: string[];
}

export interface CreateCharacterInput {
  name: string;
  aliases?: string[];
  appearance: CharacterAppearance;
  personality: CharacterPersonality;
  visualTags?: string[];
  backstory?: string;
  relationships?: Record<string, string>;
  isProtagonist?: boolean;
}

export interface UpdateCharacterInput {
  name?: string;
  aliases?: string[];
  appearance?: CharacterAppearance;
  personality?: CharacterPersonality;
  visualTags?: string[];
  backstory?: string;
  relationships?: Record<string, string>;
  isProtagonist?: boolean;
  isActive?: boolean;
  // Visual profile fields
  visualProfile?: Record<string, unknown>;
  referenceImageUrl?: string;
  referenceImagePath?: string;
  canonicalPromptPrefix?: string;
}

export interface CharacterWithMemories extends Character {
  memories: Array<{
    id: string;
    content: string;
    summary: string | null;
    memoryType: string;
    importance: number;
    createdAt: Date;
  }>;
}

// ============================================================================
// Repository Functions
// ============================================================================

/**
 * Create a new character
 */
export async function createCharacter(input: CreateCharacterInput): Promise<Character> {
  return prisma.character.create({
    data: {
      name: input.name,
      aliases: input.aliases ?? [],
      appearance: input.appearance as unknown as Prisma.JsonObject,
      personality: input.personality as unknown as Prisma.JsonObject,
      visualTags: input.visualTags ?? [],
      backstory: input.backstory,
      relationships: input.relationships as unknown as Prisma.JsonObject | undefined,
      isProtagonist: input.isProtagonist ?? false,
    },
  });
}

/**
 * Get a character by ID
 */
export async function getCharacterById(id: string): Promise<Character | null> {
  return prisma.character.findUnique({
    where: { id },
  });
}

/**
 * Get a character by ID with their recent memories
 */
export async function getCharacterWithMemories(
  id: string,
  memoryLimit = 10
): Promise<CharacterWithMemories | null> {
  return prisma.character.findUnique({
    where: { id },
    include: {
      memories: {
        take: memoryLimit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          content: true,
          summary: true,
          memoryType: true,
          importance: true,
          createdAt: true,
        },
      },
    },
  });
}

/**
 * Get a character by name
 */
export async function getCharacterByName(name: string): Promise<Character | null> {
  return prisma.character.findFirst({
    where: { 
      name: {
        equals: name,
        mode: 'insensitive',
      },
    },
  });
}

/**
 * Get all active characters
 */
export async function getActiveCharacters(): Promise<Character[]> {
  return prisma.character.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
  });
}

/**
 * Get all protagonist characters
 */
export async function getProtagonists(): Promise<Character[]> {
  return prisma.character.findMany({
    where: { 
      isActive: true,
      isProtagonist: true,
    },
    orderBy: { name: 'asc' },
  });
}

/**
 * Update a character
 */
export async function updateCharacter(
  id: string,
  input: UpdateCharacterInput
): Promise<Character> {
  return prisma.character.update({
    where: { id },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.aliases !== undefined && { aliases: input.aliases }),
      ...(input.appearance !== undefined && { appearance: input.appearance as unknown as Prisma.JsonObject }),
      ...(input.personality !== undefined && { personality: input.personality as unknown as Prisma.JsonObject }),
      ...(input.visualTags !== undefined && { visualTags: input.visualTags }),
      ...(input.backstory !== undefined && { backstory: input.backstory }),
      ...(input.relationships !== undefined && { relationships: input.relationships as unknown as Prisma.JsonObject }),
      ...(input.isProtagonist !== undefined && { isProtagonist: input.isProtagonist }),
      ...(input.isActive !== undefined && { isActive: input.isActive }),
      // Visual profile fields
      ...(input.visualProfile !== undefined && { visualProfile: input.visualProfile as unknown as Prisma.JsonObject }),
      ...(input.referenceImageUrl !== undefined && { referenceImageUrl: input.referenceImageUrl }),
      ...(input.referenceImagePath !== undefined && { referenceImagePath: input.referenceImagePath }),
      ...(input.canonicalPromptPrefix !== undefined && { canonicalPromptPrefix: input.canonicalPromptPrefix }),
    },
  });
}

/**
 * Soft delete a character (set isActive to false)
 */
export async function deactivateCharacter(id: string): Promise<Character> {
  return prisma.character.update({
    where: { id },
    data: { isActive: false },
  });
}

/**
 * Hard delete a character (removes from database)
 */
export async function deleteCharacter(id: string): Promise<Character> {
  return prisma.character.delete({
    where: { id },
  });
}

/**
 * Search characters by name or alias
 */
export async function searchCharacters(query: string): Promise<Character[]> {
  return prisma.character.findMany({
    where: {
      isActive: true,
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { aliases: { has: query } },
      ],
    },
    orderBy: { name: 'asc' },
  });
}

/**
 * Get characters by IDs
 */
export async function getCharactersByIds(ids: string[]): Promise<Character[]> {
  return prisma.character.findMany({
    where: { id: { in: ids } },
  });
}

/**
 * Count all characters
 */
export async function countCharacters(activeOnly = true): Promise<number> {
  return prisma.character.count({
    where: activeOnly ? { isActive: true } : undefined,
  });
}
