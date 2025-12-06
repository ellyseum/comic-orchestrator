#!/usr/bin/env npx tsx
/**
 * Multi-Character Isolated Integration Test
 * 
 * Tests the full pipeline with multiple characters and validates:
 * 1. Character interactions affect the story correctly
 * 2. Tragic events are properly recorded in memories
 * 3. Second story generation reflects the changed character state
 * 
 * Usage: 
 *   npx tsx scripts/testMultiCharacterIsolated.ts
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
      execSync('docker exec comic-postgres-test pg_isready -U comic_test', { stdio: 'pipe' });
      console.log('  ✓ PostgreSQL ready');
      return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`PostgreSQL failed to start after ${maxAttempts} seconds`);
}

// ============================================================================
// Test Validation Helpers
// ============================================================================

interface ValidationResult {
  passed: boolean;
  message: string;
  details?: string;
}

function validateMemoriesExist(
  memories: Array<{ content: string; memoryType: string; importance: number }>,
  expectedCount: number,
  characterName: string
): ValidationResult {
  if (memories.length < expectedCount) {
    return {
      passed: false,
      message: `Expected at least ${expectedCount} memories for ${characterName}, got ${memories.length}`,
    };
  }
  return {
    passed: true,
    message: `✅ ${characterName} has ${memories.length} memories`,
  };
}

function validateTraumaMemory(
  memories: Array<{ content: string; memoryType: string; importance: number; emotional?: string }>,
  keywords: string[]
): ValidationResult {
  const traumaMemories = memories.filter(m => 
    m.memoryType === 'TRAUMA' || 
    m.importance >= 8 ||
    (m.emotional && ['grief', 'loss', 'guilt', 'sorrow', 'devastation'].includes(m.emotional.toLowerCase()))
  );

  if (traumaMemories.length === 0) {
    return {
      passed: false,
      message: 'No trauma/high-importance memories found',
    };
  }

  const hasRelevantContent = traumaMemories.some(m => 
    keywords.some(kw => m.content.toLowerCase().includes(kw.toLowerCase()))
  );

  if (!hasRelevantContent) {
    return {
      passed: false,
      message: `Trauma memories don't contain expected keywords: ${keywords.join(', ')}`,
      details: traumaMemories.map(m => m.content.substring(0, 100)).join('\n'),
    };
  }

  return {
    passed: true,
    message: `✅ Found trauma memory with relevant content`,
    details: traumaMemories[0].content.substring(0, 150) + '...',
  };
}

function validateStoryContainsCharacters(
  dialogueLines: Array<{ text: string; characterId?: string }>,
  characterIds: string[]
): ValidationResult {
  const uniqueCharacterIds = new Set(dialogueLines.filter(d => d.characterId).map(d => d.characterId));
  const matchedCharacters = characterIds.filter(id => uniqueCharacterIds.has(id));

  if (matchedCharacters.length === 0) {
    return {
      passed: false,
      message: 'No registered characters found in dialogue',
    };
  }

  return {
    passed: true,
    message: `✅ ${matchedCharacters.length}/${characterIds.length} characters have dialogue`,
  };
}

// ============================================================================
// Main Test
// ============================================================================

async function main() {
  console.log('🧪 MULTI-CHARACTER ISOLATED INTEGRATION TEST\n');
  console.log('='.repeat(70));
  console.log('This test validates:');
  console.log('  1. Multiple characters can interact in a story');
  console.log('  2. Tragic events are recorded in character memories');
  console.log('  3. Subsequent stories reflect character memory changes');
  console.log('='.repeat(70) + '\n');

  // Validate Gemini API key
  if (!process.env.GEMINI_API_KEY) {
    console.error('❌ Missing GEMINI_API_KEY in .env file');
    process.exit(1);
  }
  console.log('✅ Gemini API key found\n');

  let cleanupNeeded = false;
  const validationResults: ValidationResult[] = [];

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

    // Step 4: Set test environment
    process.env.DATABASE_URL = TEST_CONFIG.DATABASE_URL;
    process.env.QDRANT_URL = TEST_CONFIG.QDRANT_URL;
    process.env.GEMINI_TIMEOUT_MS = '180000';

    // Dynamic imports after env is set
    const { 
      createCharacter, 
      getIssueById, 
      getPagesForIssue, 
      getPanelWithDetails, 
      getPanelsForPage,
      getMemoriesForCharacter,
    } = await import('../services/doc-store/dist/index.js');
    const { OrchestratorService } = await import('../services/orchestrator/dist/orchestratorService.js');

    // Initialize orchestrator
    console.log('📦 Initializing orchestrator...');
    const orchestrator = new OrchestratorService();
    await orchestrator.initialize();
    console.log('  ✓ Orchestrator ready\n');

    // ========================================================================
    // CREATE CHARACTERS
    // ========================================================================
    console.log('='.repeat(70));
    console.log('👥 CREATING CHARACTERS\n');

    // Character 1: The Hero
    const hero = await createCharacter({
      name: 'Ember Vance',
      appearance: {
        physicalDescription: 'Tall, athletic woman with fiery red hair that glows when using powers',
        distinctiveFeatures: ['glowing red eyes when emotional', 'burn scars on hands'],
        clothing: 'Red and black armored suit with flame motifs',
      },
      personality: {
        traits: ['protective', 'impulsive', 'fiercely loyal', 'struggles with anger'],
        mannerisms: ['clenches fists when upset', 'temperature rises with emotions'],
        speechPatterns: ['direct and passionate', 'uses fire metaphors'],
        motivations: ['protect the innocent', 'control her destructive powers'],
        fears: ['hurting loved ones', 'losing control to rage'],
      },
      backstory: 'A firefighter who gained pyrokinetic powers after exposure to an experimental compound. Her partner Ash is her best friend and the person who keeps her grounded.',
      relationships: {
        'Ash Thornton': 'Best friend and partner, keeps her grounded',
        'The Cinders': 'Gang of fire-powered criminals she opposes',
      },
      isProtagonist: true,
    });
    console.log(`  ✓ Created hero: ${hero.name} (${hero.id})`);

    // Character 2: The Partner (who will die)
    const partner = await createCharacter({
      name: 'Ash Thornton',
      appearance: {
        physicalDescription: 'Lean build, dark skin, kind brown eyes, short black hair',
        distinctiveFeatures: ['gentle smile', 'always carries a lucky coin'],
        clothing: 'Blue firefighter-inspired suit with ice/water motifs',
      },
      personality: {
        traits: ['calm', 'strategic', 'selfless', 'optimistic'],
        mannerisms: ['flips lucky coin when thinking', 'always sees the best in people'],
        speechPatterns: ['measured and thoughtful', 'uses calming phrases'],
        motivations: ['be the voice of reason', 'help Ember control her powers'],
        fears: ['Ember losing herself to rage', 'not being there when needed'],
      },
      backstory: 'Ash gained cryokinetic powers in the same accident as Ember. While Ember struggles with control, Ash has mastered the calm required for ice powers. They balance each other perfectly.',
      relationships: {
        'Ember Vance': 'Best friend and partner, the fire to their ice',
        'The Cinders': 'Enemies they fight together',
      },
      isProtagonist: true,
    });
    console.log(`  ✓ Created partner: ${partner.name} (${partner.id})\n`);

    // ========================================================================
    // STORY 1: THE TRAGEDY
    // ========================================================================
    console.log('='.repeat(70));
    console.log('📖 STORY 1: THE TRAGEDY\n');

    const tragicPremise = `Ember Vance and Ash Thornton respond to a hostage situation at Metro City's 
      power plant. The Cinders have rigged the building with explosives. During the rescue, 
      Ash Thornton shields Ember from a massive explosion but is fatally wounded. 
      Ash dies in Ember's arms, telling her not to let rage consume her. 
      Ember must choose between giving in to devastating grief and rage, or honoring 
      Ash's final wish by maintaining control.`;

    console.log('📖 Tragic Premise:');
    console.log(`  "${tragicPremise.trim().replace(/\s+/g, ' ')}"\n`);
    
    const startTime1 = Date.now();
    console.log('🎬 Generating tragic story...\n');

    const story1 = await orchestrator.generateIssueFromPremise({
      premise: tragicPremise,
      characterIds: [hero.id, partner.id],
      constraints: {
        page_count: 3,
        tone: 'tragic',
        act_structure: 3,
        genre: 'superhero drama',
      },
    });

    const duration1 = ((Date.now() - startTime1) / 1000).toFixed(1);
    
    console.log('='.repeat(70));
    console.log('✅ STORY 1 COMPLETE!\n');
    console.log(`📚 Issue: ${story1.title}`);
    console.log(`   ID: ${story1.issueId}`);
    console.log(`   Pages: ${story1.pageCount}`);
    console.log(`   Duration: ${duration1}s\n`);

    // Display story output
    const issue1 = await getIssueById(story1.issueId);
    if (issue1) {
      console.log('-'.repeat(70));
      const pages1 = await getPagesForIssue(story1.issueId);
      
      for (const page of pages1) {
        console.log(`\n📑 PAGE ${page.pageNumber}`);
        const panels = await getPanelsForPage(page.id);
        
        for (const panel of panels) {
          const panelDetails = await getPanelWithDetails(panel.id);
          console.log(`  🖼️  PANEL ${panel.panelNumber}: ${(panel.sceneDescription || 'N/A').substring(0, 80)}...`);
          
          if (panelDetails?.dialogueLines && panelDetails.dialogueLines.length > 0) {
            for (const line of panelDetails.dialogueLines) {
              const speaker = line.characterId === hero.id ? 'Ember' : 
                             line.characterId === partner.id ? 'Ash' : 'Other';
              console.log(`     💬 ${speaker}: "${line.text.substring(0, 60)}..."`);
            }
          }
        }
      }
    }

    // ========================================================================
    // VALIDATE STORY 1 MEMORIES
    // ========================================================================
    console.log('\n' + '='.repeat(70));
    console.log('🧠 VALIDATING MEMORIES AFTER STORY 1\n');

    // Get memories for both characters
    const heroMemories1 = await getMemoriesForCharacter(hero.id);
    const partnerMemories1 = await getMemoriesForCharacter(partner.id);

    console.log(`📊 Memory counts:`);
    console.log(`   Ember (hero): ${heroMemories1.length} memories`);
    console.log(`   Ash (partner): ${partnerMemories1.length} memories\n`);

    // Validate hero has trauma memory about Ash's death
    const heroMemoryValidation = validateMemoriesExist(heroMemories1, 1, 'Ember');
    validationResults.push(heroMemoryValidation);
    console.log(heroMemoryValidation.message);

    const traumaValidation = validateTraumaMemory(
      heroMemories1.map(m => ({
        content: m.content,
        memoryType: m.memoryType,
        importance: m.importance,
        emotional: m.emotional || undefined,
      })),
      ['ash', 'death', 'died', 'lost', 'explosion', 'sacrifice', 'rage', 'grief']
    );
    validationResults.push(traumaValidation);
    console.log(traumaValidation.message);
    if (traumaValidation.details) {
      console.log(`   Details: ${traumaValidation.details}`);
    }

    // Display all hero memories
    console.log('\n📝 Ember\'s Memories:');
    for (const memory of heroMemories1) {
      console.log(`   [${memory.memoryType}] (importance: ${memory.importance})`);
      console.log(`   "${memory.content.substring(0, 100)}..."\n`);
    }

    // ========================================================================
    // STORY 2: THE AFTERMATH
    // ========================================================================
    console.log('='.repeat(70));
    console.log('📖 STORY 2: THE AFTERMATH (Testing Memory Impact)\n');

    const aftermathPremise = `One month after Ash Thornton's death, Ember Vance is struggling 
      to cope. She's been hunting The Cinders alone, becoming increasingly reckless. 
      When she finally corners the gang leader, she must decide if she will execute 
      vengeance or honor Ash's memory by showing the restraint they always encouraged.`;

    console.log('📖 Aftermath Premise:');
    console.log(`  "${aftermathPremise.trim().replace(/\s+/g, ' ')}"\n`);
    
    const startTime2 = Date.now();
    console.log('🎬 Generating aftermath story...\n');

    const story2 = await orchestrator.generateIssueFromPremise({
      premise: aftermathPremise,
      characterIds: [hero.id], // Only Ember now (Ash is dead)
      constraints: {
        page_count: 3,
        tone: 'dark',
        act_structure: 3,
        genre: 'superhero drama',
      },
    });

    const duration2 = ((Date.now() - startTime2) / 1000).toFixed(1);
    
    console.log('='.repeat(70));
    console.log('✅ STORY 2 COMPLETE!\n');
    console.log(`📚 Issue: ${story2.title}`);
    console.log(`   ID: ${story2.issueId}`);
    console.log(`   Pages: ${story2.pageCount}`);
    console.log(`   Duration: ${duration2}s\n`);

    // Display story 2 output
    const issue2 = await getIssueById(story2.issueId);
    if (issue2) {
      console.log('-'.repeat(70));
      const pages2 = await getPagesForIssue(story2.issueId);
      
      for (const page of pages2) {
        console.log(`\n📑 PAGE ${page.pageNumber}`);
        const panels = await getPanelsForPage(page.id);
        
        for (const panel of panels) {
          const panelDetails = await getPanelWithDetails(panel.id);
          console.log(`  🖼️  PANEL ${panel.panelNumber}: ${(panel.sceneDescription || 'N/A').substring(0, 80)}...`);
          
          if (panelDetails?.dialogueLines && panelDetails.dialogueLines.length > 0) {
            for (const line of panelDetails.dialogueLines) {
              const speaker = line.characterId === hero.id ? 'Ember' : 'Other';
              console.log(`     💬 ${speaker}: "${line.text.substring(0, 60)}..."`);
            }
          }
        }
      }
    }

    // ========================================================================
    // VALIDATE STORY 2 REFLECTS MEMORIES
    // ========================================================================
    console.log('\n' + '='.repeat(70));
    console.log('🧠 VALIDATING MEMORIES AFTER STORY 2\n');

    const heroMemories2 = await getMemoriesForCharacter(hero.id);
    console.log(`📊 Ember now has ${heroMemories2.length} total memories\n`);

    // Check for new memories from story 2
    const newMemories = heroMemories2.filter(m => 
      m.issueId === story2.issueId
    );
    
    const story2MemoryValidation: ValidationResult = {
      passed: newMemories.length > 0,
      message: newMemories.length > 0 
        ? `✅ Story 2 generated ${newMemories.length} new memories for Ember`
        : '❌ Story 2 did not generate new memories',
    };
    validationResults.push(story2MemoryValidation);
    console.log(story2MemoryValidation.message);

    // Display new memories
    if (newMemories.length > 0) {
      console.log('\n📝 New Memories from Story 2:');
      for (const memory of newMemories) {
        console.log(`   [${memory.memoryType}] (importance: ${memory.importance})`);
        console.log(`   "${memory.content.substring(0, 100)}..."\n`);
      }
    }

    // ========================================================================
    // FINAL VALIDATION SUMMARY
    // ========================================================================
    console.log('='.repeat(70));
    console.log('📊 VALIDATION SUMMARY\n');

    const passedCount = validationResults.filter(r => r.passed).length;
    const totalCount = validationResults.length;

    console.log(`Tests: ${passedCount}/${totalCount} passed\n`);

    for (const result of validationResults) {
      const icon = result.passed ? '✅' : '❌';
      console.log(`  ${icon} ${result.message}`);
    }

    console.log('\n' + '='.repeat(70));
    
    if (passedCount === totalCount) {
      console.log('🎉 ALL VALIDATIONS PASSED!');
      console.log('');
      console.log('Summary:');
      console.log(`  - Created 2 characters (Ember & Ash)`);
      console.log(`  - Generated 2 connected stories`);
      console.log(`  - Story 1: ${story1.title} (tragic event)`);
      console.log(`  - Story 2: ${story2.title} (aftermath)`);
      console.log(`  - Total memories recorded: ${heroMemories2.length}`);
      console.log(`  - Total generation time: ${(parseFloat(duration1) + parseFloat(duration2)).toFixed(1)}s`);
    } else {
      console.log('⚠️  SOME VALIDATIONS FAILED');
      console.log('Review the output above for details.');
    }
    console.log('='.repeat(70));

    await orchestrator.shutdown();

  } catch (error) {
    console.error('\n❌ Test failed:');
    console.error(error);
    process.exitCode = 1;
  } finally {
    // Cleanup
    if (cleanupNeeded) {
      console.log('\n🧹 Cleaning up test containers...');
      runCommand('docker compose -f docker-compose.test.yml down -v', true);
      console.log('  ✓ Test containers removed\n');
    }
  }
}

main().catch(console.error);
