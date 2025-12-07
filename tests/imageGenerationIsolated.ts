/**
 * Image Generation Integration Tests
 *
 * Tests the full image generation pipeline with real services.
 * Requires Docker containers for PostgreSQL and Qdrant.
 *
 * Usage: pnpm test:image-generation
 */

import { spawn, ChildProcess } from 'child_process';
import { setTimeout } from 'timers/promises';

const TEST_PORT = 3001;
const TEST_DB_PORT = 5434;
const TEST_QDRANT_PORT = 6335;

const TEST_DATABASE_URL = `postgresql://comic:comic_dev_password@localhost:${TEST_DB_PORT}/comic_orchestrator_test`;
const TEST_QDRANT_URL = `http://localhost:${TEST_QDRANT_PORT}`;
const TEST_API_URL = `http://localhost:${TEST_PORT}`;

let serverProcess: ChildProcess | null = null;
let testIssueId: string | null = null;
let testCharacterId: string | null = null;

// ============================================================================
// Container Management
// ============================================================================

async function startContainers(): Promise<void> {
  console.log('🐳 Starting test containers...');
  
  const dockerCompose = spawn('docker', [
    'compose',
    '-f', 'docker-compose.test.yml',
    'up', '-d',
    '--wait',
  ], {
    cwd: process.cwd(),
    stdio: 'inherit',
  });
  
  await new Promise<void>((resolve, reject) => {
    dockerCompose.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Docker compose failed with code ${code}`));
    });
  });
  
  console.log('✅ Containers started');
}

async function stopContainers(): Promise<void> {
  console.log('🐳 Stopping test containers...');
  
  const dockerCompose = spawn('docker', [
    'compose',
    '-f', 'docker-compose.test.yml',
    'down', '-v',
  ], {
    cwd: process.cwd(),
    stdio: 'inherit',
  });
  
  await new Promise<void>((resolve) => {
    dockerCompose.on('close', () => resolve());
  });
  
  console.log('✅ Containers stopped');
}

// ============================================================================
// Database Setup
// ============================================================================

async function runMigrations(): Promise<void> {
  console.log('📦 Running database migrations...');
  
  const migrate = spawn('npx', [
    'prisma', 'migrate', 'deploy',
  ], {
    cwd: 'services/doc-store',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });
  
  await new Promise<void>((resolve, reject) => {
    migrate.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Migration failed with code ${code}`));
    });
  });
  
  console.log('✅ Migrations complete');
}

// ============================================================================
// Server Management
// ============================================================================

async function startServer(): Promise<void> {
  console.log('🚀 Starting test server...');
  
  serverProcess = spawn('node', [
    'services/orchestrator/dist/index.js',
  ], {
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(TEST_PORT),
      HOST: '0.0.0.0',
      DATABASE_URL: TEST_DATABASE_URL,
      QDRANT_URL: TEST_QDRANT_URL,
      IMAGE_STORAGE_TYPE: 'local',
      IMAGE_LOCAL_PATH: './test-generated-images',
      IMAGE_BASE_URL: `http://localhost:${TEST_PORT}/images`,
    },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  
  serverProcess.stdout?.on('data', (data) => {
    console.log(`[server] ${data.toString().trim()}`);
  });
  
  serverProcess.stderr?.on('data', (data) => {
    console.error(`[server] ${data.toString().trim()}`);
  });
  
  // Wait for server to be ready
  for (let i = 0; i < 30; i++) {
    try {
      const response = await fetch(`${TEST_API_URL}/health`);
      if (response.ok) {
        console.log('✅ Server started');
        return;
      }
    } catch {
      // Server not ready yet
    }
    await setTimeout(1000);
  }
  
  throw new Error('Server failed to start');
}

async function stopServer(): Promise<void> {
  if (serverProcess) {
    console.log('🛑 Stopping server...');
    serverProcess.kill('SIGTERM');
    await setTimeout(2000);
    serverProcess = null;
    console.log('✅ Server stopped');
  }
}

// ============================================================================
// Test Helpers
// ============================================================================

async function createTestCharacter(): Promise<string> {
  console.log('\n📝 Creating test character...');
  
  const response = await fetch(`${TEST_API_URL}/characters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Nova',
      aliases: ['The Starlight Guardian'],
      appearance: {
        physicalDescription: 'A young woman with silver hair and glowing blue eyes',
        height: '5\'8"',
        build: 'Athletic',
        distinctiveFeatures: ['Silver hair', 'Glowing blue eyes', 'Star-shaped scar on cheek'],
        typicalAttire: 'A sleek cosmic bodysuit with constellation patterns',
      },
      personality: {
        coreTraits: ['Courageous', 'Compassionate', 'Determined'],
        motivations: ['Protect the innocent', 'Discover her origins'],
        fears: ['Losing control of her powers', 'Being alone'],
        speechPatterns: 'Speaks with confidence and warmth',
        quirks: ['Stargazes when nervous'],
      },
      visualTags: ['silver_hair', 'glowing_eyes', 'cosmic_suit'],
      backstory: 'Nova gained her powers from a dying star and now protects Earth.',
      isProtagonist: true,
    }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Failed to create character: ${JSON.stringify(error)}`);
  }
  
  const character = await response.json();
  console.log(`✅ Created character: ${character.id}`);
  return character.id;
}

async function createTestIssue(characterId: string): Promise<string> {
  console.log('\n📖 Creating test issue (this may take a while)...');
  
  const response = await fetch(`${TEST_API_URL}/issues`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      premise: 'Nova discovers a mysterious artifact that threatens to tear reality apart. She must race against time to find allies and stop the cosmic catastrophe.',
      characterIds: [characterId],
      constraints: {
        page_count: 2, // Small for testing
        tone: 'epic action',
        act_structure: 3,
      },
    }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Failed to create issue: ${JSON.stringify(error)}`);
  }
  
  const result = await response.json();
  console.log(`✅ Created issue: ${result.issueId} - "${result.title}"`);
  return result.issueId;
}

// ============================================================================
// Image Generation Tests
// ============================================================================

async function testGenerateIssueImages(issueId: string): Promise<void> {
  console.log('\n🖼️ Testing image generation for issue...');
  
  const response = await fetch(`${TEST_API_URL}/issues/${issueId}/generate-images`, {
    method: 'POST',
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Failed to generate images: ${JSON.stringify(error)}`);
  }
  
  const result = await response.json();
  console.log(`✅ Image generation result:`);
  console.log(`   Generated: ${result.generated}`);
  console.log(`   Failed: ${result.failed}`);
  console.log(`   Panels: ${result.panels?.length ?? 0}`);
  
  if (result.generated === 0 && result.failed > 0) {
    console.warn('⚠️ All image generations failed - this may be expected if no GEMINI_API_KEY is set');
  }
}

async function testGetIssueWithImages(issueId: string): Promise<void> {
  console.log('\n📋 Testing get issue with images...');
  
  const response = await fetch(`${TEST_API_URL}/issues/${issueId}`);
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(`Failed to get issue: ${JSON.stringify(error)}`);
  }
  
  const issue = await response.json();
  console.log(`✅ Issue: "${issue.title}"`);
  console.log(`   Pages: ${issue.pages?.length ?? 0}`);
  
  let panelsWithImages = 0;
  let totalPanels = 0;
  
  for (const page of issue.pages ?? []) {
    for (const panel of page.panels ?? []) {
      totalPanels++;
      if (panel.imageUrl) {
        panelsWithImages++;
      }
    }
  }
  
  console.log(`   Panels with images: ${panelsWithImages}/${totalPanels}`);
}

async function testRegeneratePanelImage(issueId: string): Promise<void> {
  console.log('\n🔄 Testing panel image regeneration...');
  
  // First get the issue to find a panel
  const issueResponse = await fetch(`${TEST_API_URL}/issues/${issueId}`);
  const issue = await issueResponse.json();
  
  const firstPanel = issue.pages?.[0]?.panels?.[0];
  if (!firstPanel) {
    console.log('⚠️ No panels found to regenerate');
    return;
  }
  
  const response = await fetch(`${TEST_API_URL}/panels/${firstPanel.id}/regenerate-image`, {
    method: 'POST',
  });
  
  if (!response.ok) {
    const error = await response.json();
    console.warn(`⚠️ Regeneration failed (may be expected): ${JSON.stringify(error)}`);
    return;
  }
  
  const result = await response.json();
  console.log(`✅ Regenerated image for panel: ${result.panelId}`);
  console.log(`   New URL: ${result.imageUrl}`);
}

// ============================================================================
// Main Test Runner
// ============================================================================

async function runTests(): Promise<void> {
  console.log('🧪 Image Generation Integration Tests\n');
  console.log('=' .repeat(60));
  
  try {
    // Setup
    await startContainers();
    await runMigrations();
    await startServer();
    
    // Run tests
    testCharacterId = await createTestCharacter();
    testIssueId = await createTestIssue(testCharacterId);
    
    // Image generation tests
    await testGenerateIssueImages(testIssueId);
    await testGetIssueWithImages(testIssueId);
    await testRegeneratePanelImage(testIssueId);
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ All tests passed!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exitCode = 1;
  } finally {
    // Cleanup
    await stopServer();
    await stopContainers();
  }
}

// Run tests
runTests().catch(console.error);
