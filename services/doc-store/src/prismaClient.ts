/**
 * Prisma Client Singleton
 * 
 * Provides a single instance of PrismaClient for the entire application.
 * Handles connection management and graceful shutdown.
 */

import { PrismaClient } from '@prisma/client';
import { loadServiceConfig } from '@comic-orchestrator/shared';

// Extend PrismaClient with logging in development
const createPrismaClient = (): PrismaClient => {
  const config = loadServiceConfig();
  
  const client = new PrismaClient({
    log: config.nodeEnv === 'development' 
      ? ['query', 'info', 'warn', 'error']
      : ['error'],
  });

  return client;
};

// Global singleton pattern to prevent multiple instances in development
// (especially important with hot reloading)
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Singleton Prisma client instance
 */
export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env['NODE_ENV'] !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Connect to the database
 */
export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
  console.log('📦 Connected to PostgreSQL database');
}

/**
 * Disconnect from the database
 */
export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  console.log('📦 Disconnected from PostgreSQL database');
}

/**
 * Health check for the database connection
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

// Handle graceful shutdown
process.on('beforeExit', async () => {
  await disconnectDatabase();
});

export default prisma;
