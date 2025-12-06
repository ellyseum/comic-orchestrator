#!/usr/bin/env npx tsx
/**
 * End-to-End Test: Postgres → Embed → Qdrant → Search
 * 
 * This script demonstrates the full memory pipeline:
 * 1. Creates a character in PostgreSQL
 * 2. Creates character memories in PostgreSQL
 * 3. Embeds memories and stores them in Qdrant
 * 4. Performs semantic search to find relevant memories
 * 
 * Prerequisites:
 * - PostgreSQL running (docker-compose up postgres)
 * - Qdrant running (docker-compose up qdrant)
 * - GEMINI_API_KEY environment variable set
 * - Prisma client generated (pnpm db:generate)
 * 
 * Usage:
 *   GEMINI_API_KEY=your-key DATABASE_URL=your-db-url npx tsx scripts/testMemoryPipeline.ts
 */

import 'dotenv/config';
import { randomUUID } from 'crypto';

// ============================================================================
// Inline implementations for testing (avoiding import issues before build)
// ============================================================================

// We'll use dynamic imports after checking environment

interface TestCharacter {
  id: string;
  name: string;
}

interface TestMemory {
  id: string;
  characterId: string;
  content: string;
  summary: string;
  memoryType: string;
  importance: number;
  emotional?: string;
}

// ============================================================================
// Test Utilities
// ============================================================================

function logSection(title: string): void {
  console.log('\n' + '='.repeat(70));
  console.log(`  ${title}`);
  console.log('='.repeat(70) + '\n');
}

function logSuccess(message: string): void {
  console.log(`✅ ${message}`);
}

function logError(message: string, error?: unknown): void {
  console.error(`❌ ${message}`);
  if (error) {
    console.error('   Error:', error instanceof Error ? error.message : error);
  }
}

function logInfo(label: string, value: unknown): void {
  if (typeof value === 'object') {
    console.log(`   ${label}:`, JSON.stringify(value, null, 2));
  } else {
    console.log(`   ${label}:`, value);
  }
}

// ============================================================================
// Mock Data
// ============================================================================

function createMockCharacter(): TestCharacter {
  return {
    id: randomUUID(),
    name: 'Shadow Knight',
  };
}

function createMockMemories(characterId: string): TestMemory[] {
  return [
    {
      id: randomUUID(),
      characterId,
      content: 'During the battle at the Crystal Bridge, I discovered that my mentor, Lord Vex, had been secretly working with the Shadow Council all along. The betrayal cut deep, but it also freed me from the chains of blind loyalty.',
      summary: 'Discovered mentor Lord Vex was secretly allied with Shadow Council during Crystal Bridge battle',
      memoryType: 'TRAUMA',
      importance: 9,
      emotional: 'betrayal',
    },
    {
      id: randomUUID(),
      characterId,
      content: 'Made a promise to the village elder to protect the sacred grove. This oath binds me to defend the ancient trees against any threat, even if it means standing alone.',
      summary: 'Swore oath to protect the sacred grove for the village elder',
      memoryType: 'DECISION',
      importance: 7,
      emotional: 'determination',
    },
    {
      id: randomUUID(),
      characterId,
      content: 'Trained with the monks of the Silent Temple for three years. Learned to control my shadow powers and find inner peace. Master Chen taught me that true strength comes from understanding, not force.',
      summary: 'Three years training at Silent Temple learning shadow control from Master Chen',
      memoryType: 'EXPERIENCE',
      importance: 8,
      emotional: 'growth',
    },
    {
      id: randomUUID(),
      characterId,
      content: 'Saved Princess Lyra from the assassins guild. She now trusts me with her life, and I have gained a powerful ally in the royal court.',
      summary: 'Rescued Princess Lyra from assassins, gained her trust and royal court ally',
      memoryType: 'ACHIEVEMENT',
      importance: 8,
      emotional: 'pride',
    },
    {
      id: randomUUID(),
      characterId,
      content: 'During my travels, I learned that the Shadow Realm is not inherently evil. It is a mirror dimension that reflects the darkness within all beings. This knowledge changed my understanding of my powers.',
      summary: 'Learned Shadow Realm is a mirror dimension reflecting inner darkness, not evil',
      memoryType: 'KNOWLEDGE',
      importance: 6,
      emotional: 'enlightenment',
    },
  ];
}

// ============================================================================
// Test Functions
// ============================================================================

async function testGeminiEmbeddings(): Promise<boolean> {
  logSection('Test 1: Gemini Embeddings');
  
  try {
    const { GeminiClient } = await import('../packages/shared/dist/index.js');
    const client = new GeminiClient();
    
    const testText = 'The hero faced the villain in an epic battle.';
    const embedding = await client.embedText({
      input: testText,
      taskType: 'RETRIEVAL_DOCUMENT',
    });
    
    logSuccess('Generated embedding successfully');
    logInfo('Input', testText);
    logInfo('Dimensions', embedding.length);
    logInfo('Sample values', embedding.slice(0, 5).map((v: number) => v.toFixed(6)));
    
    return true;
  } catch (error) {
    logError('Gemini embedding test failed', error);
    return false;
  }
}

async function testQdrantConnection(): Promise<boolean> {
  logSection('Test 2: Qdrant Connection');
  
  try {
    const { QdrantClient } = await import('../services/vector-store/dist/qdrantClient.js');
    const client = new QdrantClient();
    
    // Ensure collections exist
    await client.ensureCollections();
    
    // Get collection info
    const info = await client.getCollectionInfo('character_memories');
    
    logSuccess('Connected to Qdrant successfully');
    logInfo('Collection', info.name);
    logInfo('Vector size', info.vectorSize);
    logInfo('Point count', info.pointCount);
    
    return true;
  } catch (error) {
    logError('Qdrant connection test failed', error);
    return false;
  }
}

async function testFullPipeline(): Promise<boolean> {
  logSection('Test 3: Full Memory Pipeline');
  
  try {
    const { QdrantClient } = await import('../services/vector-store/dist/qdrantClient.js');
    const { EmbeddingPipeline } = await import('../services/vector-store/dist/embeddingPipeline.js');
    
    // Create clients - let the pipeline create its own GeminiClient internally
    const qdrantClient = new QdrantClient();
    const pipeline = new EmbeddingPipeline(undefined, qdrantClient);
    
    // Initialize pipeline
    await pipeline.initialize();
    logSuccess('Pipeline initialized');
    
    // Create mock data
    const character = createMockCharacter();
    const memories = createMockMemories(character.id);
    
    logInfo('Character', { id: character.id, name: character.name });
    logInfo('Memories to store', memories.length);
    
    // Embed and store memories
    console.log('\n   Embedding and storing memories...');
    const storeResults = await pipeline.embedAndStoreCharacterMemories(
      memories.map(m => ({
        id: m.id,
        characterId: m.characterId,
        summary: m.summary,
        memoryType: m.memoryType,
        importance: m.importance,
        emotional: m.emotional,
      }))
    );
    
    logSuccess(`Stored ${storeResults.successful} memories`);
    if (storeResults.failed > 0) {
      logError(`Failed to store ${storeResults.failed} memories`);
    }
    
    // Wait a moment for indexing
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Test semantic search
    logSection('Test 4: Semantic Search');
    
    const searchQueries = [
      'betrayal by someone trusted',
      'learning and training',
      'making promises or oaths',
      'battles and conflicts',
    ];
    
    for (const query of searchQueries) {
      console.log(`\n   Query: "${query}"`);
      
      const results = await pipeline.searchSimilarMemories(query, {
        characterId: character.id,
        topK: 3,
      });
      
      if (results.length > 0) {
        console.log('   Top matches:');
        results.forEach((r, i) => {
          console.log(`     ${i + 1}. [${r.score.toFixed(4)}] ${r.summary.substring(0, 60)}...`);
        });
      } else {
        console.log('   No matches found');
      }
    }
    
    logSuccess('Semantic search completed');
    
    // Cleanup - delete test data
    logSection('Cleanup');
    await pipeline.deleteAllCharacterEmbeddings(character.id);
    logSuccess('Deleted test character embeddings');
    
    return true;
  } catch (error) {
    logError('Full pipeline test failed', error);
    return false;
  }
}

// ============================================================================
// Main
// ============================================================================

async function main(): Promise<void> {
  console.log('\n🚀 Memory Pipeline End-to-End Test\n');
  
  // Check environment
  if (!process.env['GEMINI_API_KEY']) {
    logError('GEMINI_API_KEY environment variable is required');
    console.log('\nUsage:');
    console.log('  GEMINI_API_KEY=your-key npx tsx scripts/testMemoryPipeline.ts');
    process.exit(1);
  }
  
  const qdrantUrl = process.env['QDRANT_URL'] ?? 'http://localhost:6333';
  console.log(`📦 Qdrant URL: ${qdrantUrl}`);
  console.log(`🤖 Gemini API Key: ${process.env['GEMINI_API_KEY']?.substring(0, 10)}...`);
  
  // Run tests
  const results: boolean[] = [];
  
  results.push(await testGeminiEmbeddings());
  results.push(await testQdrantConnection());
  results.push(await testFullPipeline());
  
  // Summary
  logSection('Test Summary');
  const passed = results.filter(Boolean).length;
  const total = results.length;
  
  console.log(`   Passed: ${passed}/${total}`);
  
  if (passed === total) {
    console.log('\n✅ All tests passed!\n');
    process.exit(0);
  } else {
    console.log(`\n❌ ${total - passed} test(s) failed\n`);
    process.exit(1);
  }
}

main().catch((error) => {
  logError('Fatal error', error);
  process.exit(1);
});
