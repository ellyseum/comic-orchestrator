#!/usr/bin/env npx tsx
/**
 * Test script for the Gemini Client
 * 
 * Usage:
 *   GEMINI_API_KEY=your-key npx tsx scripts/testGeminiClient.ts
 * 
 * Or with environment file:
 *   source .env && npx tsx scripts/testGeminiClient.ts
 */

import 'dotenv/config';
import { GeminiClient, GeminiError, type JsonSchema } from '../packages/shared/src/index.js';

// ============================================================================
// Test Utilities
// ============================================================================

function logSection(title: string): void {
  console.log('\n' + '='.repeat(60));
  console.log(`  ${title}`);
  console.log('='.repeat(60) + '\n');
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
  console.log(`   ${label}:`, value);
}

// ============================================================================
// Test Cases
// ============================================================================

async function testGenerateText(client: GeminiClient): Promise<boolean> {
  logSection('Test 1: Generate Text');

  try {
    const response = await client.generateText({
      systemPrompt: 'You are a helpful assistant that gives concise answers.',
      messages: [
        { role: 'user', content: 'What is the capital of France? Answer in one word.' },
      ],
      temperature: 0.3,
      maxOutputTokens: 100,
    });

    logSuccess('Text generation successful');
    logInfo('Response', response.trim());
    
    return true;
  } catch (error) {
    logError('Text generation failed', error);
    return false;
  }
}

async function testGenerateTextConversation(client: GeminiClient): Promise<boolean> {
  logSection('Test 2: Multi-turn Conversation');

  try {
    const response = await client.generateText({
      systemPrompt: 'You are a comic book expert. Be concise.',
      messages: [
        { role: 'user', content: 'Who created Spider-Man?' },
        { role: 'model', content: 'Spider-Man was created by Stan Lee and Steve Ditko.' },
        { role: 'user', content: 'What year did he first appear?' },
      ],
      temperature: 0.3,
    });

    logSuccess('Conversation successful');
    logInfo('Response', response.trim());
    
    return true;
  } catch (error) {
    logError('Conversation failed', error);
    return false;
  }
}

async function testGenerateJson(client: GeminiClient): Promise<boolean> {
  logSection('Test 3: Generate JSON (Structured Output)');

  interface CharacterDescription {
    name: string;
    superpower: string;
    weakness: string;
    catchphrase: string;
  }

  const schema: JsonSchema = {
    type: 'object',
    properties: {
      name: { type: 'string', description: 'The superhero name' },
      superpower: { type: 'string', description: 'Their main superpower' },
      weakness: { type: 'string', description: 'Their weakness' },
      catchphrase: { type: 'string', description: 'Their signature catchphrase' },
    },
    required: ['name', 'superpower', 'weakness', 'catchphrase'],
  };

  try {
    const response = await client.generateJson<CharacterDescription>({
      systemPrompt: 'You are a creative comic book character designer.',
      messages: [
        { 
          role: 'user', 
          content: 'Create a new superhero character for a comic book. Make them unique and interesting.' 
        },
      ],
      jsonSchema: schema,
      temperature: 0.8,
    });

    logSuccess('JSON generation successful');
    logInfo('Character Name', response.name);
    logInfo('Superpower', response.superpower);
    logInfo('Weakness', response.weakness);
    logInfo('Catchphrase', response.catchphrase);
    
    return true;
  } catch (error) {
    logError('JSON generation failed', error);
    return false;
  }
}

async function testEmbedText(client: GeminiClient): Promise<boolean> {
  logSection('Test 4: Text Embedding');

  const testText = 'The hero stood tall against the villain, ready for the final battle.';

  try {
    const embedding = await client.embedText({
      input: testText,
      taskType: 'SEMANTIC_SIMILARITY',
    });

    logSuccess('Embedding generation successful');
    logInfo('Input text', testText);
    logInfo('Embedding dimensions', embedding.length);
    logInfo('First 5 values', embedding.slice(0, 5).map(v => v.toFixed(6)));
    logInfo('Embedding norm', Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0)).toFixed(6));
    
    return true;
  } catch (error) {
    logError('Embedding generation failed', error);
    return false;
  }
}

async function testEmbedBatch(client: GeminiClient): Promise<boolean> {
  logSection('Test 5: Batch Embeddings');

  const texts = [
    'The hero saved the city from destruction.',
    'The villain plotted their evil scheme.',
    'A peaceful day in the quiet village.',
  ];

  try {
    const embeddings = await client.embedBatch({
      inputs: texts,
      taskType: 'RETRIEVAL_DOCUMENT',
    });

    logSuccess('Batch embedding successful');
    logInfo('Number of texts', texts.length);
    logInfo('Number of embeddings', embeddings.length);
    
    // Calculate cosine similarity between first two
    const dotProduct = embeddings[0]!.reduce((sum, v, i) => sum + v * embeddings[1]![i]!, 0);
    const norm0 = Math.sqrt(embeddings[0]!.reduce((sum, v) => sum + v * v, 0));
    const norm1 = Math.sqrt(embeddings[1]!.reduce((sum, v) => sum + v * v, 0));
    const similarity = dotProduct / (norm0 * norm1);
    
    logInfo('Similarity (hero vs villain)', similarity.toFixed(4));
    
    return true;
  } catch (error) {
    logError('Batch embedding failed', error);
    return false;
  }
}

async function testSemanticSimilarity(client: GeminiClient): Promise<boolean> {
  logSection('Test 6: Semantic Similarity Comparison');

  const query = 'A character remembers a past battle';
  const memories = [
    'The warrior recalled the fierce fight against the dragon.',
    'She enjoyed a peaceful afternoon reading books.',
    'The soldier reminisced about the war that changed everything.',
    'He made a delicious sandwich for lunch.',
  ];

  try {
    // Embed query and memories
    const [queryEmbedding, memoryEmbeddings] = await Promise.all([
      client.embedText({ input: query, taskType: 'RETRIEVAL_QUERY' }),
      client.embedBatch({ inputs: memories, taskType: 'RETRIEVAL_DOCUMENT' }),
    ]);

    // Calculate similarities
    const similarities = memoryEmbeddings.map((memEmb, i) => {
      const dotProduct = queryEmbedding.reduce((sum, v, j) => sum + v * memEmb[j]!, 0);
      const normQ = Math.sqrt(queryEmbedding.reduce((sum, v) => sum + v * v, 0));
      const normM = Math.sqrt(memEmb.reduce((sum, v) => sum + v * v, 0));
      return {
        text: memories[i]!,
        similarity: dotProduct / (normQ * normM),
      };
    });

    // Sort by similarity
    similarities.sort((a, b) => b.similarity - a.similarity);

    logSuccess('Semantic similarity computed');
    logInfo('Query', query);
    console.log('\n   Ranked memories:');
    similarities.forEach((s, i) => {
      console.log(`   ${i + 1}. [${s.similarity.toFixed(4)}] ${s.text}`);
    });
    
    return true;
  } catch (error) {
    logError('Semantic similarity failed', error);
    return false;
  }
}

// ============================================================================
// Main
// ============================================================================

async function main(): Promise<void> {
  console.log('\n🚀 Gemini Client Test Suite\n');

  // Check for API key
  if (!process.env['GEMINI_API_KEY']) {
    console.error('❌ GEMINI_API_KEY environment variable is required');
    console.error('   Usage: GEMINI_API_KEY=your-key npx tsx scripts/testGeminiClient.ts');
    process.exit(1);
  }

  // Create client
  const client = new GeminiClient();
  console.log('📦 Created GeminiClient');
  console.log(`   Text model: ${process.env['GEMINI_MODEL_TEXT'] ?? 'gemini-3.0-pro-preview'}`);
  console.log(`   Embedding model: ${process.env['GEMINI_MODEL_EMBEDDING'] ?? 'gemini-embedding-001'}`);

  // Run tests
  const results: boolean[] = [];

  results.push(await testGenerateText(client));
  results.push(await testGenerateTextConversation(client));
  results.push(await testGenerateJson(client));
  results.push(await testEmbedText(client));
  results.push(await testEmbedBatch(client));
  results.push(await testSemanticSimilarity(client));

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
  console.error('Fatal error:', error);
  process.exit(1);
});
