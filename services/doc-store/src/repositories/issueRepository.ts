/**
 * Issue Repository
 * 
 * CRUD operations for Issue entities in PostgreSQL.
 */

import { prisma } from '../prismaClient.js';
import type { Issue, IssueStatus, Prisma } from '@prisma/client';

// ============================================================================
// Types
// ============================================================================

export interface CreateIssueInput {
  issueNumber: number;
  title: string;
  premise: string;
  synopsis?: string;
  outline?: Prisma.JsonObject;
  themes?: string[];
}

export interface UpdateIssueInput {
  title?: string;
  premise?: string;
  synopsis?: string;
  outline?: Prisma.JsonObject;
  themes?: string[];
  status?: IssueStatus;
  generatedAt?: Date;
}

export interface IssueWithPages extends Issue {
  pages: Array<{
    id: string;
    pageNumber: number;
    status: string;
  }>;
}

// Prisma query configuration for fetching issue with all details
const issueWithDetailsInclude = {
  pages: {
    orderBy: { pageNumber: 'asc' as const },
    include: {
      panels: {
        orderBy: { panelNumber: 'asc' as const },
        include: {
          characters: {
            select: {
              characterId: true,
              expression: true,
              pose: true,
              position: true,
            },
          },
          dialogueLines: {
            orderBy: { lineOrder: 'asc' as const },
            select: {
              id: true,
              lineOrder: true,
              text: true,
              characterId: true,
              speakerType: true,
              emotion: true,
              deliveryStyle: true,
            },
          },
        },
      },
    },
  },
} satisfies Prisma.IssueInclude;

export type IssueWithDetails = Prisma.IssueGetPayload<{
  include: typeof issueWithDetailsInclude;
}>;

// ============================================================================
// Repository Functions
// ============================================================================

/**
 * Create a new issue
 */
export async function createIssue(input: CreateIssueInput): Promise<Issue> {
  return prisma.issue.create({
    data: {
      issueNumber: input.issueNumber,
      title: input.title,
      premise: input.premise,
      synopsis: input.synopsis,
      outline: input.outline,
      themes: input.themes ?? [],
    },
  });
}

/**
 * Get an issue by ID
 */
export async function getIssueById(id: string): Promise<Issue | null> {
  return prisma.issue.findUnique({
    where: { id },
  });
}

/**
 * Get an issue by number
 */
export async function getIssueByNumber(issueNumber: number): Promise<Issue | null> {
  return prisma.issue.findUnique({
    where: { issueNumber },
  });
}

/**
 * Get an issue with its pages
 */
export async function getIssueWithPages(id: string): Promise<IssueWithPages | null> {
  return prisma.issue.findUnique({
    where: { id },
    include: {
      pages: {
        orderBy: { pageNumber: 'asc' },
        select: {
          id: true,
          pageNumber: true,
          status: true,
        },
      },
    },
  });
}

/**
 * Get an issue with all details including pages, panels, characters, and dialogue
 */
export async function getIssueWithDetails(id: string): Promise<IssueWithDetails | null> {
  return prisma.issue.findUnique({
    where: { id },
    include: issueWithDetailsInclude,
  });
}

/**
 * Get all issues
 */
export async function getAllIssues(): Promise<Issue[]> {
  return prisma.issue.findMany({
    orderBy: { issueNumber: 'asc' },
  });
}

/**
 * Get issues by status
 */
export async function getIssuesByStatus(status: IssueStatus): Promise<Issue[]> {
  return prisma.issue.findMany({
    where: { status },
    orderBy: { issueNumber: 'asc' },
  });
}

/**
 * Update an issue
 */
export async function updateIssue(id: string, input: UpdateIssueInput): Promise<Issue> {
  return prisma.issue.update({
    where: { id },
    data: input,
  });
}

/**
 * Update issue status
 */
export async function updateIssueStatus(id: string, status: IssueStatus): Promise<Issue> {
  return prisma.issue.update({
    where: { id },
    data: { 
      status,
      ...(status === 'COMPLETE' && { generatedAt: new Date() }),
    },
  });
}

/**
 * Delete an issue
 */
export async function deleteIssue(id: string): Promise<Issue> {
  return prisma.issue.delete({
    where: { id },
  });
}

/**
 * Get the next issue number
 */
export async function getNextIssueNumber(): Promise<number> {
  const lastIssue = await prisma.issue.findFirst({
    orderBy: { issueNumber: 'desc' },
    select: { issueNumber: true },
  });
  return (lastIssue?.issueNumber ?? 0) + 1;
}

/**
 * Count issues
 */
export async function countIssues(): Promise<number> {
  return prisma.issue.count();
}
