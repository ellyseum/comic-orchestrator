#!/usr/bin/env npx tsx
/**
 * HTTP API Isolated Integration Test
 * 
 * Tests the full HTTP API workflow matching GCP Cloud Run deployment:
 * 1. Starts isolated test containers (PostgreSQL, Qdrant)
 * 2. Starts the HTTP server
 * 3. Tests all API endpoints via HTTP (same as GCP testing)
 * 4. Validates character creation, listing, issue generation, and issue retrieval
 * 
 * This test mirrors the GCP deployment testing workflow to ensure
 * local development matches production behavior.
 * 
 * Usage: 
 *   npx tsx tests/httpApiIsolated.ts
 *   # or via pnpm
 *   pnpm test:http
 */

import 'dotenv/config';
import { execSync, spawn, ChildProcess } from 'child_process';

// Test environment configuration (matches docker-compose.test.yml)
const TEST_CONFIG = {
  DATABASE_URL: 'postgresql://comic_test:comic_test_password@localhost:5434/comic_orchestrator_test',
  QDRANT_URL: 'http://localhost:6335',
  SERVER_PORT: 3001,
  SERVER_HOST: 'localhost',
};

const SERVER_URL = `http://${TEST_CONFIG.SERVER_HOST}:${TEST_CONFIG.SERVER_PORT}`;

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
// HTTP API Test Helpers
// ============================================================================

interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data: T;
}

async function apiRequest<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<ApiResponse<T>> {
  const response = await fetch(`${SERVER_URL}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  
  const data = await response.json() as T;
  return { ok: response.ok, status: response.status, data };
}

// ============================================================================
// Test Assertions
// ============================================================================

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

// ============================================================================
// Main Test
// ============================================================================

async function main() {
  console.log('🧪 HTTP API ISOLATED INTEGRATION TEST\n');
  console.log('This test mirrors the GCP Cloud Run deployment workflow.');
  console.log('='.repeat(70));

  // Validate Gemini API key
  if (!process.env.GEMINI_API_KEY) {
    console.error('❌ Missing GEMINI_API_KEY in .env file');
    process.exit(1);
  }
  console.log('✅ Gemini API key found\n');

  let cleanupNeeded = false;
  let serverProcess: ChildProcess | null = null;

  try {
    // Step 1: Spin up isolated test containers
    console.log('🐳 Starting isolated test containers...');
    runCommand('docker compose -f docker-compose.test.yml down -v 2>/dev/null', true);
    runCommand('docker compose -f docker-compose.test.yml up -d');
    cleanupNeeded = true;
    console.log('');

    // Step 2: Wait for infrastructure services
    console.log('⏳ Waiting for infrastructure services...');
    await waitForPostgres();
    await waitForService(`${TEST_CONFIG.QDRANT_URL}/readyz`, 'Qdrant');
    console.log('');

    // Step 3: Run Prisma migrations (using migrate deploy like GCP)
    console.log('🗃️  Running database migrations...');
    runCommand(`DATABASE_URL="${TEST_CONFIG.DATABASE_URL}" pnpm --filter @comic-orchestrator/doc-store db:push`, true);
    console.log('  ✓ Database schema pushed\n');

    // Step 4: Start the HTTP server as a subprocess
    console.log('🚀 Starting HTTP server...');
    serverProcess = spawn('node', ['services/orchestrator/dist/index.js'], {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: String(TEST_CONFIG.SERVER_PORT),
        HOST: TEST_CONFIG.SERVER_HOST,
        DATABASE_URL: TEST_CONFIG.DATABASE_URL,
        QDRANT_URL: TEST_CONFIG.QDRANT_URL,
        GEMINI_TIMEOUT_MS: '180000',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    // Capture server output for debugging
    serverProcess.stdout?.on('data', (data) => {
      const output = data.toString().trim();
      if (output) console.log(`  [server] ${output}`);
    });
    serverProcess.stderr?.on('data', (data) => {
      const output = data.toString().trim();
      if (output) console.error(`  [server:err] ${output}`);
    });

    // Wait for server to be ready
    await waitForService(`${SERVER_URL}/health`, 'HTTP Server', 30);
    console.log('');

    // ========================================================================
    // Run API Tests (matching GCP testing workflow)
    // ========================================================================
    
    console.log('='.repeat(70));
    console.log('🔬 RUNNING API TESTS\n');

    // Test 1: Health Check
    console.log('📋 Test 1: Health Check');
    const healthResponse = await apiRequest<{ status: string; service: string }>('GET', '/health');
    assertEqual(healthResponse.ok, true, 'Health check should return 200');
    assertEqual(healthResponse.data.status, 'ok', 'Health status should be ok');
    assertEqual(healthResponse.data.service, 'orchestrator', 'Service should be orchestrator');
    console.log('  ✅ Health check passed\n');

    // Test 2: List Characters (empty initially)
    console.log('📋 Test 2: List Characters (empty)');
    const listEmptyResponse = await apiRequest<{ characters: unknown[]; count: number }>('GET', '/characters');
    assertEqual(listEmptyResponse.ok, true, 'List characters should return 200');
    assertEqual(listEmptyResponse.data.count, 0, 'Should have 0 characters initially');
    console.log('  ✅ Empty character list returned\n');

    // Test 3: Create Character (validation error - missing fields)
    console.log('📋 Test 3: Create Character (validation error)');
    const invalidCharResponse = await apiRequest<{ error: string }>('POST', '/characters', {
      name: 'Test Character',
      // Missing required fields: appearance, personality
    });
    assertEqual(invalidCharResponse.ok, false, 'Should reject invalid character');
    assertEqual(invalidCharResponse.status, 400, 'Should return 400 for validation error');
    console.log('  ✅ Validation error returned correctly\n');

    // Test 4: Create Character (valid)
    console.log('📋 Test 4: Create Character (valid)');
    const characterData = {
      name: 'Steel Wolf',
      appearance: {
        physicalDescription: 'Tall, muscular man in his late 30s with silver-streaked black hair and glowing blue eyes',
        height: '6ft 2in',
        build: 'Athletic, military bearing',
        distinctiveFeatures: ['Glowing blue eyes', 'Silver-streaked hair', 'Scar on left cheek'],
        typicalAttire: 'Sleek black and silver armored suit',
      },
      personality: {
        coreTraits: ['brave', 'loyal', 'protective', 'haunted by past'],
        motivations: ['Protect the innocent', 'Redeem past failures'],
        fears: ['Losing control', 'Failing those who depend on him'],
        speechPatterns: 'Direct, military cadence with occasional dry humor',
        quirks: ['Always checks exits', 'Rarely sleeps more than 4 hours'],
      },
      visualTags: ['hero', 'military', 'cyborg', 'stoic'],
      backstory: 'A former soldier who gained superhuman abilities through an experimental program.',
      isProtagonist: true,
    };
    const createCharResponse = await apiRequest<{ id: string; name: string }>('POST', '/characters', characterData);
    assertEqual(createCharResponse.ok, true, 'Should create character successfully');
    assertEqual(createCharResponse.status, 201, 'Should return 201 for created');
    assert(createCharResponse.data.id !== undefined, 'Should return character ID');
    assertEqual(createCharResponse.data.name, 'Steel Wolf', 'Name should match');
    const characterId = createCharResponse.data.id;
    console.log(`  ✅ Character created: ${characterId}\n`);

    // Test 5: Get Character by ID
    console.log('📋 Test 5: Get Character by ID');
    const getCharResponse = await apiRequest<{ id: string; name: string }>('GET', `/characters/${characterId}`);
    assertEqual(getCharResponse.ok, true, 'Should get character successfully');
    assertEqual(getCharResponse.data.id, characterId, 'ID should match');
    assertEqual(getCharResponse.data.name, 'Steel Wolf', 'Name should match');
    console.log('  ✅ Character retrieved successfully\n');

    // Test 6: List Characters (now has 1)
    console.log('📋 Test 6: List Characters (has 1)');
    const listOneResponse = await apiRequest<{ characters: unknown[]; count: number }>('GET', '/characters');
    assertEqual(listOneResponse.ok, true, 'List characters should return 200');
    assertEqual(listOneResponse.data.count, 1, 'Should have 1 character');
    console.log('  ✅ Character list has 1 character\n');

    // Test 7: Create Second Character
    console.log('📋 Test 7: Create Second Character');
    const character2Data = {
      name: 'Shadow Weaver',
      appearance: {
        physicalDescription: 'Enigmatic woman with dark skin and shifting shadows',
        height: '5ft 8in',
        build: 'Lithe and graceful',
        distinctiveFeatures: ['Eyes that shift between gold and black'],
        typicalAttire: 'Flowing dark cloak',
      },
      personality: {
        coreTraits: ['mysterious', 'cunning', 'morally ambiguous'],
        motivations: ['Uncover the truth about her powers'],
        fears: ['Being consumed by the shadows'],
        speechPatterns: 'Cryptic, speaks in riddles',
        quirks: ['Never stands in direct sunlight'],
      },
      visualTags: ['anti-hero', 'mystical', 'shadow-user'],
      backstory: 'A scholar who accidentally bonded with a shadow dimension.',
      isProtagonist: false,
    };
    const createChar2Response = await apiRequest<{ id: string; name: string }>('POST', '/characters', character2Data);
    assertEqual(createChar2Response.ok, true, 'Should create second character');
    const character2Id = createChar2Response.data.id;
    console.log(`  ✅ Second character created: ${character2Id}\n`);

    // Test 8: Generate Issue (full pipeline via HTTP)
    console.log('📋 Test 8: Generate Issue (full pipeline)');
    console.log('  ⏳ This may take 60-120 seconds...');
    const startTime = Date.now();
    
    const issueData = {
      premise: 'Steel Wolf discovers Shadow Weaver protecting the city from shadow creatures. Their methods clash, but they must work together against a common threat.',
      characterIds: [characterId, character2Id],
      constraints: {
        page_count: 2, // Small for testing
        tone: 'dark action',
        act_structure: 3,
      },
    };
    
    const createIssueResponse = await apiRequest<{ 
      issueId: string; 
      title: string; 
      pageCount: number;
    }>('POST', '/issues', issueData);
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    
    assertEqual(createIssueResponse.ok, true, 'Should create issue successfully');
    assert(createIssueResponse.data.issueId !== undefined, 'Should return issue ID');
    assert(createIssueResponse.data.title !== undefined, 'Should return issue title');
    assertEqual(createIssueResponse.data.pageCount, 2, 'Should have 2 pages');
    
    console.log(`  ✅ Issue generated in ${duration}s`);
    console.log(`     Title: ${createIssueResponse.data.title}`);
    console.log(`     ID: ${createIssueResponse.data.issueId}`);
    console.log(`     Pages: ${createIssueResponse.data.pageCount}\n`);

    const issueId = createIssueResponse.data.issueId;

    // Test 9: List Issues
    console.log('📋 Test 9: List Issues');
    const listIssuesResponse = await apiRequest<Array<{ id: string; title: string }>>('GET', '/issues');
    assertEqual(listIssuesResponse.ok, true, 'Should list issues successfully');
    assert(Array.isArray(listIssuesResponse.data), 'Should return an array');
    assertEqual(listIssuesResponse.data.length, 1, 'Should have 1 issue');
    assertEqual(listIssuesResponse.data[0].id, issueId, 'Issue ID should match');
    console.log('  ✅ Issues list returned successfully\n');

    // Test 10: Get Issue by ID (with full details)
    console.log('📋 Test 10: Get Issue by ID');
    const getIssueResponse = await apiRequest<{ 
      id: string; 
      title: string;
      pages: Array<{
        id: string;
        pageNumber: number;
        panels: Array<{
          id: string;
          panelNumber: number;
          dialogueLines: Array<{ id: string; text: string }>;
        }>;
      }>;
    }>('GET', `/issues/${issueId}`);
    assertEqual(getIssueResponse.ok, true, 'Should get issue successfully');
    assertEqual(getIssueResponse.data.id, issueId, 'Issue ID should match');
    assert(getIssueResponse.data.pages !== undefined, 'Should include pages');
    assertEqual(getIssueResponse.data.pages.length, 2, 'Should have 2 pages');
    assert(getIssueResponse.data.pages[0].panels !== undefined, 'Pages should include panels');
    console.log(`  ✅ Issue retrieved with ${getIssueResponse.data.pages.length} pages`);
    console.log(`     Page 1 has ${getIssueResponse.data.pages[0].panels.length} panels\n`);

    // Test 11: Get Non-existent Issue
    console.log('📋 Test 11: Get Non-existent Issue');
    const issueNotFoundResponse = await apiRequest<{ error: string }>('GET', '/issues/non-existent-id');
    assertEqual(issueNotFoundResponse.ok, false, 'Should return not found');
    assertEqual(issueNotFoundResponse.status, 404, 'Should return 404');
    console.log('  ✅ 404 returned for non-existent issue\n');

    // Test 12: Get Non-existent Character
    console.log('📋 Test 12: Get Non-existent Character');
    const notFoundResponse = await apiRequest<{ error: string }>('GET', '/characters/non-existent-id');
    assertEqual(notFoundResponse.ok, false, 'Should return not found');
    assertEqual(notFoundResponse.status, 404, 'Should return 404');
    console.log('  ✅ 404 returned for non-existent character\n');

    // ========================================================================
    // Test Summary
    // ========================================================================
    
    console.log('='.repeat(70));
    console.log('🎉 ALL HTTP API TESTS PASSED!\n');
    console.log('This test validates the same API workflow used in GCP Cloud Run.');
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Test failed:');
    console.error(error);
    process.exitCode = 1;
  } finally {
    // Cleanup
    if (serverProcess) {
      console.log('\n🔌 Stopping HTTP server...');
      serverProcess.kill('SIGTERM');
      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log('  ✓ Server stopped');
    }

    if (cleanupNeeded) {
      console.log('\n🧹 Cleaning up test containers...');
      runCommand('docker compose -f docker-compose.test.yml down -v', true);
      console.log('  ✓ Test containers removed\n');
    }
  }
}

main().catch(console.error);
