/**
 * Orchestrator Service Entry Point
 *
 * Starts the HTTP server for the comic generation orchestrator.
 */

import { startServer } from './httpServer.js';

// Start the server
startServer().catch((error) => {
  console.error('❌ Failed to start orchestrator server:', error);
  process.exit(1);
});
