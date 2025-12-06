#!/usr/bin/env npx tsx
/**
 * Full Pipeline Test Script
 * 
 * Tests the complete orchestration pipeline with real Gemini API calls.
 * Requires: Docker services running (postgres, qdrant), valid GEMINI_API_KEY
 * 
 * Usage: 
 *   source .env && npx tsx scripts/testFullPipeline.ts
 */

import 'dotenv/config';

import { createCharacter, getIssueById, getPagesForIssue, getPanelsForPage } from '../services/doc-store/dist/index.js';
import { OrchestratorService } from '../services/orchestrator/dist/orchestratorService.js';

async function main() {
  console.log('🚀 Starting Full Pipeline Test\n');
  console.log('='.repeat(60));

  // Validate environment
  const requiredEnv = ['GEMINI_API_KEY', 'DATABASE_URL', 'QDRANT_URL'];
  for (const key of requiredEnv) {
    if (!process.env[key]) {
      console.error(`❌ Missing required environment variable: ${key}`);
      process.exit(1);
    }
  }
  console.log('✅ Environment variables validated\n');

  // Increase timeout for slower API calls
  process.env.GEMINI_TIMEOUT_MS = '180000';

  // Initialize orchestrator (it handles its own dependencies)
  console.log('📦 Initializing orchestrator...');
  const orchestrator = new OrchestratorService();
  await orchestrator.initialize();
  console.log('  ✓ Orchestrator ready\n');

  // Create test character
  console.log('👤 Creating test character...');
  const character = await createCharacter({
    name: 'Nova Sterling',
    appearance: {
      physicalDescription: 'Athletic build, short silver hair, glowing blue eyes',
      distinctiveFeatures: ['glowing blue eyes', 'silver hair'],
      clothing: 'Sleek black and silver suit',
    },
    personality: {
      traits: ['courageous', 'determined', 'struggles with self-doubt'],
      mannerisms: ['crosses arms when thinking', 'speaks with conviction'],
      speechPatterns: ['uses scientific terminology', 'occasionally sardonic'],
      motivations: ['protect Metro City', 'find cure for unstable abilities'],
      fears: ['losing control', 'hurting those she loves'],
    },
    backstory: 'A former scientist who gained powers from an experimental energy source. Now protects Metro City while searching for a cure for her unstable abilities.',
    relationships: {
      'Dr. Marcus Webb': 'Former mentor, now missing',
      'The Syndicate': 'Criminal organization she fights against',
    },
    isProtagonist: true,
  });
  console.log(`  ✓ Created character: ${character.name} (${character.id})\n`);

  // Test premise
  const premise = `Nova Sterling discovers that her missing mentor, Dr. Marcus Webb, 
    has been secretly working with The Syndicate all along. She must confront him 
    at their underground base while dealing with the betrayal and her own unstable powers.`;

  console.log('📖 Test Premise:');
  console.log(`  "${premise.trim()}"\n`);
  console.log('='.repeat(60));
  console.log('🎬 Starting Issue Generation...\n');

  const startTime = Date.now();

  try {
    const result = await orchestrator.generateIssueFromPremise({
      premise,
      characterIds: [character.id],
      constraints: {
        page_count: 5, // Small for testing
        tone: 'dramatic',
        act_structure: 3,
        genre: 'superhero',
      },
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ PIPELINE COMPLETE!\n');
    console.log(`📚 Issue: ${result.title}`);
    console.log(`   ID: ${result.issueId}`);
    console.log(`   Pages: ${result.pageCount}`);
    console.log(`   Duration: ${duration}s\n`);

    // Fetch and display summary
    const issue = await getIssueById(result.issueId);
    if (issue) {
      console.log('📄 Issue Title:');
      console.log(`   ${issue.title}\n`);
      
      const pages = await getPagesForIssue(result.issueId);
      console.log(`📑 Generated ${pages.length} pages:`);
      for (const page of pages) {
        const panels = await getPanelsForPage(page.id);
        console.log(`   Page ${page.pageNumber}: ${panels.length} panels`);
      }
    }

    console.log('\n🎉 Full pipeline test completed successfully!');

  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.error(`\n❌ Pipeline failed after ${duration}s:`);
    console.error(error);
    process.exit(1);
  } finally {
    // Cleanup
    console.log('\n🧹 Cleaning up...');
    await orchestrator.shutdown();
  }
}

main().catch(console.error);
