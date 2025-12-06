#!/usr/bin/env npx tsx
/**
 * Isolated Full Pipeline Test Script
 * 
 * Spins up fresh test containers, runs the full pipeline, and tears down.
 * 
 * Usage: 
 *   npx tsx scripts/testFullPipelineIsolated.ts
 */

import 'dotenv/config';
import { execSync } from 'child_process';

// Test environment configuration
const TEST_CONFIG = {
  DATABASE_URL: 'postgresql://comic_test:comic_test_password@localhost:5434/comic_orchestrator_test',
  QDRANT_URL: 'http://localhost:6335',
};

function runCommand(cmd: string, silent = false): string {
  try {
    return execSync(cmd, { 
      encoding: 'utf-8',
      stdio: silent ? 'pipe' : 'inherit',
      cwd: process.cwd(),
    });
  } catch (error) {
    if (!silent) throw error;
    return '';
  }
}

async function waitForService(url: string, name: string, maxAttempts = 30): Promise<void> {
  console.log(`  Waiting for ${name}...`);
  for (let i = 0; i < maxAttempts; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        console.log(`  ✓ ${name} ready`);
        return;
      }
    } catch {
      // Service not ready yet
    }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error(`${name} failed to start after ${maxAttempts} seconds`);
}

async function waitForPostgres(maxAttempts = 30): Promise<void> {
  console.log('  Waiting for PostgreSQL...');
  
  for (let i = 0; i < maxAttempts; i++) {
    try {
      // Use pg_isready via docker
      execSync('docker exec comic-postgres-test pg_isready -U comic_test', { stdio: 'pipe' });
      console.log('  ✓ PostgreSQL ready');
      return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`PostgreSQL failed to start after ${maxAttempts} seconds`);
}

async function main() {
  console.log('🧪 ISOLATED FULL PIPELINE TEST\n');
  console.log('='.repeat(70));

  // Validate Gemini API key
  if (!process.env.GEMINI_API_KEY) {
    console.error('❌ Missing GEMINI_API_KEY in .env file');
    process.exit(1);
  }
  console.log('✅ Gemini API key found\n');

  let cleanupNeeded = false;

  try {
    // Step 1: Spin up isolated test containers
    console.log('🐳 Starting isolated test containers...');
    runCommand('docker compose -f docker-compose.test.yml down -v 2>/dev/null', true);
    runCommand('docker compose -f docker-compose.test.yml up -d');
    cleanupNeeded = true;
    console.log('');

    // Step 2: Wait for services
    console.log('⏳ Waiting for services to be ready...');
    await waitForPostgres();
    await waitForService(`${TEST_CONFIG.QDRANT_URL}/readyz`, 'Qdrant');
    console.log('');

    // Step 3: Run Prisma migrations
    console.log('🗃️  Running database migrations...');
    runCommand(`DATABASE_URL="${TEST_CONFIG.DATABASE_URL}" pnpm db:push`, true);
    console.log('  ✓ Database schema pushed\n');

    // Step 4: Set test environment and run the actual pipeline
    console.log('🚀 Running full pipeline test...\n');
    console.log('='.repeat(70));
    
    // Override environment for the test
    process.env.DATABASE_URL = TEST_CONFIG.DATABASE_URL;
    process.env.QDRANT_URL = TEST_CONFIG.QDRANT_URL;
    process.env.GEMINI_TIMEOUT_MS = '180000';

    // Dynamic imports after env is set
    const { createCharacter, getIssueById, getPagesForIssue, getPanelWithDetails, getPanelsForPage } = await import('../services/doc-store/dist/index.js');
    const { OrchestratorService } = await import('../services/orchestrator/dist/orchestratorService.js');

    // Initialize orchestrator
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
    console.log(`  "${premise.trim().replace(/\s+/g, ' ')}"\n`);
    console.log('='.repeat(70));
    console.log('🎬 Starting Issue Generation...\n');

    const startTime = Date.now();

    const result = await orchestrator.generateIssueFromPremise({
      premise,
      characterIds: [character.id],
      constraints: {
        page_count: 3, // Small for testing
        tone: 'dramatic',
        act_structure: 3,
        genre: 'superhero',
      },
    });

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    console.log('\n' + '='.repeat(70));
    console.log('✅ PIPELINE COMPLETE!\n');
    console.log(`📚 Issue: ${result.title}`);
    console.log(`   ID: ${result.issueId}`);
    console.log(`   Pages: ${result.pageCount}`);
    console.log(`   Duration: ${duration}s\n`);

    // Fetch and display full generation details
    console.log('='.repeat(70));
    console.log('📄 FULL GENERATION OUTPUT\n');

    const issue = await getIssueById(result.issueId);
    if (issue) {
      console.log(`ISSUE: ${issue.title}`);
      console.log('-'.repeat(70));
      
      const pages = await getPagesForIssue(result.issueId);
      
      for (const page of pages) {
        console.log(`\n📑 PAGE ${page.pageNumber}`);
        console.log('-'.repeat(40));
        
        const panels = await getPanelsForPage(page.id);
        
        for (const panel of panels) {
          // Get panel with full details including dialogue
          const panelDetails = await getPanelWithDetails(panel.id);
          
          console.log(`\n  🖼️  PANEL ${panel.panelNumber}`);
          console.log(`     Scene: ${panel.sceneDescription || 'N/A'}`);
          console.log(`     Camera: ${panel.cameraAngle || 'N/A'}`);
          
          if (panel.artPrompt) {
            const truncated = panel.artPrompt.length > 100 
              ? panel.artPrompt.substring(0, 100) + '...' 
              : panel.artPrompt;
            console.log(`     Art Prompt: ${truncated}`);
          }
          
          // Get dialogue from panel details
          if (panelDetails?.dialogueLines && panelDetails.dialogueLines.length > 0) {
            console.log(`     💬 Dialogue:`);
            for (const line of panelDetails.dialogueLines) {
              const speaker = line.characterId ? 'Character' : 'Narrator';
              console.log(`        ${speaker}: "${line.text}"`);
            }
          }
        }
      }
    }

    console.log('\n' + '='.repeat(70));
    console.log('🎉 Full pipeline test completed successfully!');
    console.log('='.repeat(70));

    await orchestrator.shutdown();

  } catch (error) {
    console.error('\n❌ Pipeline failed:');
    console.error(error);
    process.exitCode = 1;
  } finally {
    // Step 5: Cleanup - always tear down test containers
    if (cleanupNeeded) {
      console.log('\n🧹 Cleaning up test containers...');
      runCommand('docker compose -f docker-compose.test.yml down -v', true);
      console.log('  ✓ Test containers removed\n');
    }
  }
}

main().catch(console.error);
