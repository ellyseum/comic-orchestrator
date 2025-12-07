/**
 * Panel Repository
 * 
 * CRUD operations for Panel entities in PostgreSQL.
 */

import { prisma } from '../prismaClient.js';
import type { Panel, PanelStatus, Prisma } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

export interface CreatePanelInput {
  pageId: string;
  panelNumber: number;
  slotId?: string;
  sceneDescription: string;
  cameraAngle?: string;
  shotType?: string;
  artPrompt?: string;
  artPromptMeta?: Prisma.JsonObject;
}

export interface UpdatePanelInput {
  slotId?: string;
  sceneDescription?: string;
  cameraAngle?: string;
  shotType?: string;
  artPrompt?: string;
  artPromptMeta?: Prisma.JsonObject;
  status?: PanelStatus;
}

export interface PanelWithDetails extends Panel {
  characters: Array<{
    id: string;
    characterId: string;
    expression: string | null;
    pose: string | null;
    position: string | null;
  }>;
  dialogueLines: Array<{
    id: string;
    lineOrder: number;
    text: string;
    characterId: string | null;
  }>;
}

// ============================================================================
// Repository Functions
// ============================================================================

/**
 * Create a new panel
 */
export async function createPanel(input: CreatePanelInput): Promise<Panel> {
  return prisma.panel.create({
    data: {
      pageId: input.pageId,
      panelNumber: input.panelNumber,
      slotId: input.slotId,
      sceneDescription: input.sceneDescription,
      cameraAngle: input.cameraAngle,
      shotType: input.shotType,
      artPrompt: input.artPrompt,
      artPromptMeta: input.artPromptMeta,
      // Set status to ART_PROMPT_GENERATED if artPrompt is provided
      status: input.artPrompt ? 'ART_PROMPT_GENERATED' : 'PENDING',
    },
  });
}

/**
 * Create multiple panels for a page
 */
export async function createManyPanels(
  pageId: string,
  panels: Omit<CreatePanelInput, 'pageId'>[]
): Promise<Panel[]> {
  return prisma.$transaction(
    panels.map((panel) =>
      prisma.panel.create({
        data: {
          pageId,
          ...panel,
        },
      })
    )
  );
}

/**
 * Get a panel by ID
 */
export async function getPanelById(id: string): Promise<Panel | null> {
  return prisma.panel.findUnique({
    where: { id },
  });
}

/**
 * Get a panel by page and panel number
 */
export async function getPanelByNumber(
  pageId: string,
  panelNumber: number
): Promise<Panel | null> {
  return prisma.panel.findUnique({
    where: {
      pageId_panelNumber: { pageId, panelNumber },
    },
  });
}

/**
 * Get a panel with full details
 */
export async function getPanelWithDetails(id: string): Promise<PanelWithDetails | null> {
  return prisma.panel.findUnique({
    where: { id },
    include: {
      characters: {
        select: {
          id: true,
          characterId: true,
          expression: true,
          pose: true,
          position: true,
        },
      },
      dialogueLines: {
        orderBy: { lineOrder: 'asc' },
        select: {
          id: true,
          lineOrder: true,
          text: true,
          characterId: true,
        },
      },
    },
  });
}

/**
 * Get all panels for a page
 */
export async function getPanelsForPage(pageId: string): Promise<Panel[]> {
  return prisma.panel.findMany({
    where: { pageId },
    orderBy: { panelNumber: 'asc' },
  });
}

/**
 * Update a panel
 */
export async function updatePanel(id: string, input: UpdatePanelInput): Promise<Panel> {
  return prisma.panel.update({
    where: { id },
    data: input,
  });
}

/**
 * Update panel status
 */
export async function updatePanelStatus(id: string, status: PanelStatus): Promise<Panel> {
  return prisma.panel.update({
    where: { id },
    data: { status },
  });
}

/**
 * Set the art prompt for a panel
 */
export async function setArtPrompt(
  id: string,
  artPrompt: string,
  artPromptMeta?: Prisma.JsonObject
): Promise<Panel> {
  return prisma.panel.update({
    where: { id },
    data: {
      artPrompt,
      artPromptMeta,
      status: 'ART_PROMPT_GENERATED',
    },
  });
}

/**
 * Delete a panel
 */
export async function deletePanel(id: string): Promise<Panel> {
  return prisma.panel.delete({
    where: { id },
  });
}

/**
 * Count panels for a page
 */
export async function countPanelsForPage(pageId: string): Promise<number> {
  return prisma.panel.count({
    where: { pageId },
  });
}

/**
 * Add a character to a panel
 */
export async function addCharacterToPanel(
  panelId: string,
  characterId: string,
  details: {
    expression?: string;
    pose?: string;
    position?: string;
    action?: string;
  }
): Promise<void> {
  await prisma.panelCharacter.create({
    data: {
      panelId,
      characterId,
      expression: details.expression,
      pose: details.pose,
      position: details.position,
      action: details.action,
    },
  });
}

/**
 * Remove a character from a panel
 */
export async function removeCharacterFromPanel(
  panelId: string,
  characterId: string
): Promise<void> {
  await prisma.panelCharacter.delete({
    where: {
      panelId_characterId: { panelId, characterId },
    },
  });
}

// ============================================================================
// Image Generation Functions
// ============================================================================

export interface UpdatePanelImageInput {
  imageUrl: string;
  imageStoragePath: string;
  imageMimeType: string;
  imageGeneratedAt: Date;
  imageVariant?: number;
}

/**
 * Update panel with generated image data
 */
export async function updatePanelImage(
  panelId: string,
  input: UpdatePanelImageInput
): Promise<Panel> {
  return prisma.panel.update({
    where: { id: panelId },
    data: {
      imageUrl: input.imageUrl,
      imageStoragePath: input.imageStoragePath,
      imageMimeType: input.imageMimeType,
      imageGeneratedAt: input.imageGeneratedAt,
      imageVariant: input.imageVariant ?? 0,
      status: 'IMAGE_GENERATED',
    },
  });
}

/**
 * Mark panel as image generation in progress
 */
export async function markPanelImageGenerating(panelId: string): Promise<Panel> {
  return prisma.panel.update({
    where: { id: panelId },
    data: { status: 'IMAGE_GENERATING' },
  });
}

/**
 * Mark panel as image generation failed
 */
export async function markPanelImageFailed(panelId: string): Promise<Panel> {
  return prisma.panel.update({
    where: { id: panelId },
    data: { status: 'IMAGE_FAILED' },
  });
}

/**
 * Get panels ready for image generation (have art prompts but no image)
 * Includes panels with ART_PROMPT_GENERATED status and IMAGE_FAILED (for retry)
 */
export async function getPanelsAwaitingImage(issueId: string): Promise<Panel[]> {
  return prisma.panel.findMany({
    where: {
      page: { issueId },
      status: { in: ['ART_PROMPT_GENERATED', 'IMAGE_FAILED'] },
      artPrompt: { not: null },
    },
    orderBy: [
      { page: { pageNumber: 'asc' } },
      { panelNumber: 'asc' },
    ],
  });
}

/**
 * Get panels with generated images for an issue
 */
export async function getPanelsWithImages(issueId: string): Promise<Panel[]> {
  return prisma.panel.findMany({
    where: {
      page: { issueId },
      status: 'IMAGE_GENERATED',
      imageUrl: { not: null },
    },
    orderBy: [
      { page: { pageNumber: 'asc' } },
      { panelNumber: 'asc' },
    ],
  });
}

/**
 * Get failed image generation panels for an issue
 */
export async function getFailedImagePanels(issueId: string): Promise<Panel[]> {
  return prisma.panel.findMany({
    where: {
      page: { issueId },
      status: 'IMAGE_FAILED',
    },
    orderBy: [
      { page: { pageNumber: 'asc' } },
      { panelNumber: 'asc' },
    ],
  });
}
