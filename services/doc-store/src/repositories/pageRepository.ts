/**
 * Page Repository
 * 
 * CRUD operations for Page entities in PostgreSQL.
 */

import { prisma } from '../prismaClient.js';
import type { Page, PageStatus, Prisma } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

export interface CreatePageInput {
  issueId: string;
  pageNumber: number;
  layoutId?: string;
  layoutData?: Prisma.JsonObject;
  sceneDescription?: string;
  mood?: string;
  timeOfDay?: string;
  location?: string;
}

export interface UpdatePageInput {
  layoutId?: string;
  layoutData?: Prisma.JsonObject;
  sceneDescription?: string;
  mood?: string;
  timeOfDay?: string;
  location?: string;
  status?: PageStatus;
}

export interface PageWithPanels extends Page {
  panels: Array<{
    id: string;
    panelNumber: number;
    sceneDescription: string;
    status: string;
  }>;
}

// ============================================================================
// Repository Functions
// ============================================================================

/**
 * Create a new page
 */
export async function createPage(input: CreatePageInput): Promise<Page> {
  return prisma.page.create({
    data: {
      issueId: input.issueId,
      pageNumber: input.pageNumber,
      layoutId: input.layoutId,
      layoutData: input.layoutData,
      sceneDescription: input.sceneDescription,
      mood: input.mood,
      timeOfDay: input.timeOfDay,
      location: input.location,
    },
  });
}

/**
 * Create multiple pages for an issue
 */
export async function createManyPages(
  issueId: string,
  pages: Omit<CreatePageInput, 'issueId'>[]
): Promise<Page[]> {
  return prisma.$transaction(
    pages.map((page) =>
      prisma.page.create({
        data: {
          issueId,
          ...page,
        },
      })
    )
  );
}

/**
 * Get a page by ID
 */
export async function getPageById(id: string): Promise<Page | null> {
  return prisma.page.findUnique({
    where: { id },
  });
}

/**
 * Get a page by issue and page number
 */
export async function getPageByNumber(
  issueId: string,
  pageNumber: number
): Promise<Page | null> {
  return prisma.page.findUnique({
    where: {
      issueId_pageNumber: { issueId, pageNumber },
    },
  });
}

/**
 * Get a page with its panels
 */
export async function getPageWithPanels(id: string): Promise<PageWithPanels | null> {
  return prisma.page.findUnique({
    where: { id },
    include: {
      panels: {
        orderBy: { panelNumber: 'asc' },
        select: {
          id: true,
          panelNumber: true,
          sceneDescription: true,
          status: true,
        },
      },
    },
  });
}

/**
 * Get all pages for an issue
 */
export async function getPagesForIssue(issueId: string): Promise<Page[]> {
  return prisma.page.findMany({
    where: { issueId },
    orderBy: { pageNumber: 'asc' },
  });
}

/**
 * Update a page
 */
export async function updatePage(id: string, input: UpdatePageInput): Promise<Page> {
  return prisma.page.update({
    where: { id },
    data: input,
  });
}

/**
 * Update page status
 */
export async function updatePageStatus(id: string, status: PageStatus): Promise<Page> {
  return prisma.page.update({
    where: { id },
    data: { status },
  });
}

/**
 * Delete a page
 */
export async function deletePage(id: string): Promise<Page> {
  return prisma.page.delete({
    where: { id },
  });
}

/**
 * Count pages for an issue
 */
export async function countPagesForIssue(issueId: string): Promise<number> {
  return prisma.page.count({
    where: { issueId },
  });
}
